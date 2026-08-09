#!/usr/bin/env python3
"""Validate a Selldone storefront Layout build directory or ZIP archive."""

from __future__ import annotations

import argparse
from collections import Counter
import json
from pathlib import Path, PurePosixPath
import re
import stat
import sys
from typing import Iterable, List, Optional, Sequence
import zipfile


MAX_ARCHIVE_BYTES = 50 * 1024 * 1024
PACKAGE_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
VERSION_RE = re.compile(r"^[a-z0-9]+(?:[.-][a-z0-9]+)*$")
DRIVE_RE = re.compile(r"^[A-Za-z]:")


class ValidationReport:
    def __init__(self) -> None:
        self.errors: List[str] = []
        self.warnings: List[str] = []
        self.notes: List[str] = []

    @property
    def ok(self) -> bool:
        return not self.errors

    def merge(self, other: "ValidationReport") -> None:
        self.errors.extend(other.errors)
        self.warnings.extend(other.warnings)
        self.notes.extend(other.notes)


def validate_manifest(path: Path) -> ValidationReport:
    report = ValidationReport()
    if not path.is_file():
        report.errors.append(f"Deployment manifest does not exist: {path}")
        return report

    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        report.errors.append(f"Cannot read valid JSON from {path}: {exc}")
        return report

    if not isinstance(data, dict):
        report.errors.append("Deployment manifest must be a JSON object.")
        return report

    package = data.get("package")
    if not isinstance(package, str):
        report.errors.append("manifest.package must be a string.")
    else:
        if not 12 <= len(package) <= 64:
            report.errors.append("manifest.package must contain 12-64 characters.")
        if not PACKAGE_RE.fullmatch(package):
            report.errors.append(
                "manifest.package must be a lowercase slug using letters, digits, and single hyphens."
            )

    version = data.get("version")
    if not isinstance(version, str):
        report.errors.append("manifest.version must be a string.")
    else:
        if not 1 <= len(version) <= 64:
            report.errors.append("manifest.version must contain 1-64 characters.")
        if not VERSION_RE.fullmatch(version):
            report.errors.append(
                "manifest.version must use lowercase letters, digits, dots, and hyphens in canonical form."
            )

    name = data.get("name")
    if not isinstance(name, str) or not 8 <= len(name) <= 255:
        report.errors.append("manifest.name must be a string containing 8-255 characters.")

    if "description" not in data:
        report.errors.append("manifest.description must be present; use null when empty.")
    elif data["description"] is not None and not isinstance(data["description"], str):
        report.errors.append("manifest.description must be a string or null.")

    if data.get("storefront") is not True:
        report.errors.append("manifest.storefront must be true for a storefront Layout.")
    if not isinstance(data.get("backoffice"), bool):
        report.errors.append("manifest.backoffice must be a boolean.")

    if isinstance(package, str) and isinstance(version, str):
        report.notes.append(f"Manifest target: {package}@{version}")
    report.warnings.append("Version uniqueness cannot be verified offline.")
    return report


def _find_wrapper_candidates(names: Iterable[str]) -> List[str]:
    return sorted(
        name
        for name in names
        if name != "app/shop.js" and name.lower().endswith("/app/shop.js")
    )


def validate_directory(root: Path) -> ValidationReport:
    report = ValidationReport()
    if not root.is_dir():
        report.errors.append(f"Build directory does not exist: {root}")
        return report

    app_dir = root / "app"
    shop_js = app_dir / "shop.js"
    shop_css = app_dir / "shop.css"

    if not app_dir.is_dir():
        report.errors.append("Missing exact build directory: app/")
    if not shop_js.is_file():
        report.errors.append("Missing exact main entry: app/shop.js")
    elif shop_js.stat().st_size == 0:
        report.errors.append("Main entry app/shop.js is empty.")
    if not shop_css.is_file():
        report.errors.append("Missing runtime stylesheet: app/shop.css")

    relative_names: List[str] = []
    file_count = 0
    try:
        for item in root.rglob("*"):
            relative = item.relative_to(root).as_posix()
            relative_names.append(relative + ("/" if item.is_dir() else ""))
            if item.is_symlink():
                report.errors.append(f"Symlinks are not allowed in the build artifact: {relative}")
            elif item.is_file():
                file_count += 1
            elif not item.is_dir():
                report.errors.append(f"Unsupported filesystem entry in build artifact: {relative}")
    except OSError as exc:
        report.errors.append(f"Cannot inspect build directory {root}: {exc}")

    if any(name == "dist/" or name.startswith("dist/") for name in relative_names):
        report.errors.append("Build root contains a nested dist/ wrapper; validate the contents of dist/ instead.")

    if not shop_js.is_file():
        candidates = _find_wrapper_candidates(relative_names)
        if candidates:
            report.errors.append(
                "Main entry is wrapped too deeply; expected app/shop.js, found: "
                + ", ".join(candidates[:5])
            )

    report.notes.append(f"Build directory: {root.resolve()} ({file_count} files)")
    return report


def _unsafe_zip_name(name: str) -> Optional[str]:
    if not name:
        return "empty member name"
    if "\x00" in name:
        return "NUL byte in member name"
    if "\\" in name:
        return "backslash path separator"
    if name.startswith("/") or DRIVE_RE.match(name):
        return "absolute or drive-prefixed path"
    if ".." in PurePosixPath(name).parts:
        return "parent traversal component"
    return None


def validate_zip(path: Path) -> ValidationReport:
    report = ValidationReport()
    if not path.is_file():
        report.errors.append(f"ZIP archive does not exist: {path}")
        return report

    archive_size = path.stat().st_size
    if archive_size > MAX_ARCHIVE_BYTES:
        report.errors.append(
            f"ZIP is {archive_size} bytes; maximum upload size is {MAX_ARCHIVE_BYTES} bytes (50 MiB)."
        )

    try:
        with zipfile.ZipFile(path, "r") as archive:
            infos = archive.infolist()
            names = [info.filename for info in infos]
            duplicates = sorted(name for name, count in Counter(names).items() if count > 1)
            for name in duplicates:
                report.errors.append(f"Duplicate ZIP member: {name}")

            for info in infos:
                problem = _unsafe_zip_name(info.filename)
                if problem:
                    report.errors.append(f"Unsafe ZIP member {info.filename!r}: {problem}")
                if info.flag_bits & 0x1:
                    report.errors.append(f"Encrypted ZIP member is not allowed: {info.filename}")
                mode = (info.external_attr >> 16) & 0xFFFF
                if mode and stat.S_ISLNK(mode):
                    report.errors.append(f"Symlink ZIP member is not allowed: {info.filename}")

            if any(name == "dist/" or name.startswith("dist/") for name in names):
                report.errors.append("ZIP contains a forbidden dist/ wrapper at the archive root.")

            if "app/" not in names:
                report.errors.append("Missing explicit ZIP directory member: app/")
            if "app/shop.js" not in names:
                report.errors.append("Missing exact ZIP main entry: app/shop.js")
                candidates = _find_wrapper_candidates(names)
                if candidates:
                    report.errors.append(
                        "Main entry is wrapped too deeply; expected app/shop.js, found: "
                        + ", ".join(candidates[:5])
                    )
            else:
                info = archive.getinfo("app/shop.js")
                if info.is_dir() or info.file_size == 0:
                    report.errors.append("ZIP main entry app/shop.js must be a nonempty file.")

            if "app/shop.css" not in names:
                report.errors.append("Missing runtime stylesheet ZIP member: app/shop.css")
            elif archive.getinfo("app/shop.css").is_dir():
                report.errors.append("ZIP member app/shop.css must be a file.")

            try:
                bad_member = archive.testzip()
                if bad_member:
                    report.errors.append(f"ZIP CRC check failed for member: {bad_member}")
            except (OSError, RuntimeError, zipfile.BadZipFile) as exc:
                report.errors.append(f"ZIP integrity check failed: {exc}")

            if "manifest.json" in names:
                report.warnings.append(
                    "Root manifest.json inside the ZIP is not the deployment manifest; the CLI uploads that separately."
                )
            report.notes.append(
                f"ZIP archive: {path.resolve()} ({len(infos)} members, {archive_size} bytes)"
            )
    except (OSError, zipfile.BadZipFile, zipfile.LargeZipFile) as exc:
        report.errors.append(f"Cannot open a valid ZIP archive at {path}: {exc}")

    return report


def validate_target(target: Path, manifest: Optional[Path] = None) -> ValidationReport:
    report = validate_directory(target) if target.is_dir() else validate_zip(target)
    if manifest is None:
        report.warnings.append("Deployment manifest was not checked; pass --manifest manifest.json.")
    else:
        report.merge(validate_manifest(manifest))
    return report


def print_report(report: ValidationReport) -> None:
    for note in report.notes:
        print(f"INFO: {note}")
    for warning in report.warnings:
        print(f"WARNING: {warning}")
    for error in report.errors:
        print(f"ERROR: {error}", file=sys.stderr)
    print("PASS: Selldone storefront Layout artifact is valid." if report.ok else "FAIL: Artifact is not deployable.")


def parse_args(argv: Optional[Sequence[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Validate a Selldone storefront Layout build directory or ZIP archive."
    )
    parser.add_argument("target", type=Path, help="Build directory (normally dist/) or ZIP archive")
    parser.add_argument(
        "--manifest",
        type=Path,
        help="Separate project-root deployment manifest.json",
    )
    return parser.parse_args(argv)


def main(argv: Optional[Sequence[str]] = None) -> int:
    args = parse_args(argv)
    report = validate_target(args.target, args.manifest)
    print_report(report)
    return 0 if report.ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
