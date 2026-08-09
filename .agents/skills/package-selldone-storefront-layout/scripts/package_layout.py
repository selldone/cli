#!/usr/bin/env python3
"""Create and validate a Selldone storefront Layout ZIP from a build directory."""

from __future__ import annotations

import argparse
import os
from pathlib import Path
import sys
import tempfile
from typing import Optional, Sequence
import zipfile

from validate_layout_package import print_report, validate_directory, validate_manifest, validate_zip


def _is_within(path: Path, parent: Path) -> bool:
    try:
        path.relative_to(parent)
        return True
    except ValueError:
        return False


def _write_directory_entry(archive: zipfile.ZipFile, relative: Path) -> None:
    name = relative.as_posix().rstrip("/") + "/"
    info = zipfile.ZipInfo(name)
    info.create_system = 3
    info.external_attr = 0o40755 << 16
    info.compress_type = zipfile.ZIP_STORED
    archive.writestr(info, b"")


def create_archive(build_root: Path, output: Path, force: bool) -> int:
    build_root = build_root.resolve()
    output = output.resolve()

    if output.exists() and not force:
        print(f"ERROR: Output already exists: {output}. Pass --force to replace it.", file=sys.stderr)
        return 1
    if _is_within(output, build_root):
        print("ERROR: Output ZIP must be outside the build directory.", file=sys.stderr)
        return 1

    output.parent.mkdir(parents=True, exist_ok=True)
    temp_handle = tempfile.NamedTemporaryFile(
        prefix=output.name + ".",
        suffix=".tmp",
        dir=str(output.parent),
        delete=False,
    )
    temp_path = Path(temp_handle.name)
    temp_handle.close()

    try:
        with zipfile.ZipFile(
            temp_path,
            mode="w",
            compression=zipfile.ZIP_DEFLATED,
            compresslevel=9,
            allowZip64=True,
        ) as archive:
            for current, directories, files in os.walk(build_root):
                directories.sort()
                files.sort()
                current_path = Path(current)
                relative_current = current_path.relative_to(build_root)
                for directory in directories:
                    _write_directory_entry(archive, relative_current / directory)
                for filename in files:
                    source = current_path / filename
                    archive.write(source, (relative_current / filename).as_posix())

        zip_report = validate_zip(temp_path)
        print_report(zip_report)
        if not zip_report.ok:
            return 1

        os.replace(temp_path, output)
        print(f"CREATED: {output} ({output.stat().st_size} bytes)")
        return 0
    except (OSError, zipfile.BadZipFile, zipfile.LargeZipFile) as exc:
        print(f"ERROR: Cannot create ZIP archive: {exc}", file=sys.stderr)
        return 1
    finally:
        if temp_path.exists():
            temp_path.unlink()


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Package dist/ contents as a Selldone storefront Layout ZIP."
    )
    parser.add_argument("build_root", type=Path, help="Build directory, normally dist/")
    parser.add_argument("output", type=Path, help="Output ZIP path, normally dist.zip")
    parser.add_argument(
        "--manifest",
        type=Path,
        help="Separate project-root deployment manifest.json",
    )
    parser.add_argument("--force", action="store_true", help="Replace an existing output ZIP")
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)

    build_report = validate_directory(args.build_root)
    if args.manifest is None:
        build_report.warnings.append("Deployment manifest was not checked; pass --manifest manifest.json.")
    else:
        build_report.merge(validate_manifest(args.manifest))
    print_report(build_report)
    if not build_report.ok:
        return 1

    return create_archive(args.build_root, args.output, args.force)


if __name__ == "__main__":
    raise SystemExit(main())
