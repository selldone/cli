# Selldone storefront Layout artifact contract

## Contents

1. Source and strength of the contract
2. Project, build, and ZIP trees
3. Extraction and runtime mapping
4. Entry and asset behavior
5. Deployment manifest
6. Archive safety and common failures

## Source and strength of the contract

Treat the following rules as the effective platform contract:

- The Selldone extractor compares ZIP member names exactly and case-sensitively.
- It requires both `app/` and `app/shop.js` as separate ZIP members.
- It extracts the archive without removing a leading directory and stores the extracted root beneath the selected Layout package and version.
- The storefront runtime loads `app/shop.js` as `type="module"` and requests `app/shop.css`.
- The CLI archives the contents of `dist/`, not the `dist/` directory itself.

The extractor enforces only `app/` and `app/shop.js`. This skill also requires `app/shop.css` because the live storefront requests it unconditionally. A ZIP can therefore pass extraction while still producing a CSS 404; do not call that artifact runtime-ready.

The current CLI does not inspect these paths before upload. Validate locally instead of treating a successful upload response as proof that asynchronous extraction succeeded.

## Project, build, and ZIP trees

Keep deployment metadata outside the build artifact:

```text
project-root/
├── manifest.json                 # uploaded as a separate multipart field
├── package.json                  # contains build-production
├── src/                          # source only; do not package
└── dist/                         # build root consumed by the CLI
    ├── app/
    │   ├── shop.js               # required exact main entry
    │   ├── shop.css              # exact runtime stylesheet
    │   ├── js/                   # optional hashed chunks
    │   ├── css/                  # optional secondary CSS
    │   └── assets/               # optional images/fonts/media
    ├── fonts/                    # optional alternative asset layout
    ├── img/                      # optional alternative asset layout
    ├── media/                    # optional alternative asset layout
    └── index.html                # optional build by-product; not the live shell
```

Package `dist/` contents so the central directory begins like this:

```text
app/
app/shop.js
app/shop.css
app/js/catalog.a1b2c3.js
app/assets/logo.d4e5f6.svg
```

Do not produce any of these shapes:

```text
dist/app/shop.js                    # dist wrapper included
my-project/app/shop.js              # project wrapper included
my-custom-storefront/1.0.0/app/...  # package/version wrappers included
1.0.0/shop.js                       # version used instead of app
shop.js                             # entry at ZIP root
assets/shop.js                      # wrong entry directory
app/shop.a1b2c3.js                  # hashed main entry
App/shop.js                         # wrong case
app\shop.js                         # wrong ZIP separator/name
```

A ZIP containing `app/shop.js` but no explicit `app/` directory member is also invalid. Some custom ZIP writers omit directory members; list the archive after creation and check both names.

## Extraction and runtime mapping

Selldone supplies package and version directories after upload. Given:

```json
{
  "package": "my-custom-storefront",
  "version": "1.0.0"
}
```

the mapping is:

```text
ZIP member:       app/shop.js
stored path:      my-custom-storefront/1.0.0/app/shop.js
runtime URL:      https://layouts.selldone.com/my-custom-storefront/1.0.0/app/shop.js
```

This is why neither the package nor version belongs inside `dist/` or the ZIP.

## Entry and asset behavior

- Emit `shop.js` as a browser-compatible ES module. Selldone loads it with `<script type="module" crossorigin>`.
- Mount the application into the existing `<div id="app"></div>`.
- Treat generated `index.html` as optional diagnostics only. The production storefront never uses it as its document shell.
- Emit `shop.css` at the exact path. It may be empty when the application genuinely has no CSS.
- Hash secondary chunks and assets freely; never hash or rename the two fixed runtime entry filenames.
- Keep dynamic imports relative to the module or set the bundler public base to the final Layout root, including a trailing slash.
- Prefer relative asset references. A leading `/assets/...` resolves against the merchant storefront origin, not necessarily the Layout asset host.
- Include every local file referenced by JavaScript or CSS. Verify imports, workers, WASM, maps needed at runtime, images, fonts, and media after the production build.
- Produce a static client application. A server-only SSR bundle or Node runtime is not a deployable Selldone Layout artifact by itself.

## Deployment manifest

Keep `manifest.json` at the project root. The CLI sends its JSON text separately from `dist.zip`; placing a deployment manifest inside the ZIP does not replace it.

Use this safe storefront shape:

```json
{
  "package": "my-custom-storefront",
  "version": "1.0.0",
  "name": "My Custom Storefront",
  "description": null,
  "storefront": true,
  "backoffice": false
}
```

Apply these effective rules:

| Field | Rule |
| --- | --- |
| `package` | 12–64 characters; use a globally unique lowercase slug containing letters, digits, and single hyphens |
| `version` | 1–64 characters; use lowercase letters, digits, dots, and hyphens; choose a version not uploaded before |
| `name` | 8–255 characters |
| `description` | Include the key; use a string or `null` |
| `storefront` | Require literal `true` for this artifact |
| `backoffice` | Require a boolean |

Use the conservative slug form for `package` even if an earlier API validation layer appears to accept dots or underscores; later canonicalization can reject them. Keep package identity stable across versions.

The uploaded ZIP must be a valid ZIP file, at most `50 * 1024 * 1024` bytes, and able to pass malware scanning.

## Archive safety and common failures

Reject archive entries that are absolute, contain `..`, use backslashes, contain drive prefixes, are encrypted, are symlinks, or duplicate another member. These checks prevent extraction ambiguity and unsafe paths even where the current extractor does not report each case clearly.

Check failures in this order:

1. List ZIP members and compare exact names.
2. Remove any wrapper above `app/`.
3. Rename the main bundle to `app/shop.js` and keep it unhashed.
4. Ensure `app/` exists as a literal directory member.
5. Add `app/shop.css` or fix CSS output naming.
6. Inspect generated imports and URLs for missing assets or a wrong public base.
7. Rebuild, repackage, and rerun the validator before uploading a new unique version.

Do not use a `<manifest.version>/shop.js` output pattern. That pattern conflicts with the extractor even if it appears in an example or older build configuration.
