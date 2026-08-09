---
name: package-selldone-storefront-layout
description: Build, reconfigure, package, and validate Selldone storefront Layout artifacts and ZIP archives. Use when an agent needs to prepare dist/ or dist.zip for selldone deploy, choose fixed entry names such as app/shop.js and app/shop.css, configure frontend bundler output paths, diagnose invalid ZIP extraction or missing Layout assets, or verify a storefront bundle before upload.
---

# Package a Selldone Storefront Layout

Produce a static browser bundle that matches Selldone's extractor and storefront runtime exactly.

## Apply the platform contract

Read [references/artifact-contract.md](references/artifact-contract.md) before changing a build configuration or creating an archive. Treat its `app/` paths as fixed platform API, not naming suggestions.

Keep this minimum build tree:

```text
dist/
└── app/
    ├── shop.js
    └── shop.css
```

Keep this minimum ZIP tree:

```text
app/
app/shop.js
app/shop.css
```

Require the ZIP to contain the literal directory record `app/` as well as `app/shop.js`. Preserve lowercase names and `/` separators. Never add a `dist/`, project, package, or version wrapper inside the ZIP.

## Follow the packaging workflow

1. Work from the frontend project root.
2. Inspect `manifest.json`, `package.json`, the entry module, and the active production bundler configuration.
3. Require a package script named `build-production` that creates `dist/`.
4. Configure the main ES-module entry as the unhashed file `dist/app/shop.js` and the primary stylesheet as `dist/app/shop.css`. Hash only secondary chunks and assets.
5. Make the entry mount into Selldone's existing `#app`. Do not depend on a generated `index.html`; Selldone supplies the production HTML shell.
6. Keep asset and dynamic-import URLs valid after extraction beneath `<layouts-host>/<package>/<version>/`. Prefer relative URLs from `app/shop.js` and `app/shop.css`; do not emit localhost URLs or root-relative `/assets/...` URLs accidentally.
7. Run the production build.
8. Validate `dist/` before packaging:

   ```bash
   python "<skill-dir>/scripts/validate_layout_package.py" dist --manifest manifest.json
   ```

9. When using `selldone deploy`, let the CLI archive the contents of `dist/`; do not pre-wrap them. Run the directory validator first because the CLI does not validate artifact paths.
10. When only an archive is requested, create it with the bundled packager so `app/` is recorded explicitly:

    ```bash
    python "<skill-dir>/scripts/package_layout.py" dist dist.zip --manifest manifest.json
    ```

    Add `--force` only when replacing the named archive is intended.
11. Validate any final ZIP, including ZIPs made by another tool:

    ```bash
    python "<skill-dir>/scripts/validate_layout_package.py" dist.zip --manifest manifest.json
    ```

12. Stop on validation errors. Deploy only when the user has explicitly requested deployment.

Resolve `<skill-dir>` to the directory containing this `SKILL.md`.
The bundled scripts use only the Python 3.8+ standard library. If Python is unavailable, use equivalent local tooling but enforce every invariant and safety check from the contract.

## Configure the bundler

Read [references/bundler-recipes.md](references/bundler-recipes.md) when creating or modifying Vite, Rollup, Webpack, or another frontend build. Preserve the output invariants even when framework defaults disagree.

Do not copy a configuration that emits `<version>/shop.js`; the version belongs to Selldone's extraction destination, not inside the uploaded ZIP. Do not accept a hash on the main entry. Allow hashed lazy chunks, images, fonts, media, and secondary CSS when their generated references resolve correctly.

## Verify runtime readiness

Confirm all of the following before handoff:

- `app/shop.js` exists, is nonempty, and runs as an ES module.
- `app/shop.css` exists, even when it intentionally contains no rules.
- The archive has an explicit `app/` member.
- The ZIP is at most 50 MiB.
- `manifest.json` remains a separate project-root upload field and declares `storefront: true`.
- Every emitted import, worker, image, font, media, and CSS reference resolves to a file in the artifact or an intentional external URL.
- No source files, secrets, tokens, local paths, or server-only runtime are required by the deployed bundle.

Report the final entry paths, ZIP path and size, manifest package/version, validation commands, and any warnings.

## Bundled resources

- [references/artifact-contract.md](references/artifact-contract.md): Read for every build, package, validation, or extraction task.
- [references/bundler-recipes.md](references/bundler-recipes.md): Read when build output configuration must be created or repaired.
- `scripts/validate_layout_package.py`: Validate a build directory or ZIP plus its separate deployment manifest.
- `scripts/package_layout.py`: Create a safe ZIP from a valid build directory and validate the result.
