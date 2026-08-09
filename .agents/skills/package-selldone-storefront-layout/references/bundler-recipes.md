# Bundler recipes for Selldone Layout output

## Contents

1. Bundler-independent invariants
2. Vite recipe
3. Rollup and other bundlers
4. Post-build checks

## Bundler-independent invariants

Configure every production bundler to satisfy this mapping:

| Output kind | Required pattern |
| --- | --- |
| Build root | `dist/` |
| Main JavaScript entry | `app/shop.js` |
| Primary CSS | `app/shop.css` |
| Lazy JavaScript chunks | For example `app/js/[name].[hash].js` |
| Secondary CSS | For example `app/css/[name].[hash].css` |
| Other assets | For example `app/assets/[name].[hash][extname]` |

Name the logical entry `shop`. Disable hashing only for that entry. Keep code splitting enabled when desired; fixed naming of the main entry does not require a single-file application.

Prefer a relative public base such as `./` when all emitted references remain self-contained. If the tool requires an absolute base, construct this exact root with a trailing slash:

```text
https://layouts.selldone.com/<package>/<version>/
```

Do not append `app/` to the base when output names already start with `app/`. Do not run a slash-collapsing regular expression over a full URL because it can corrupt `https://`.

## Vite recipe

Adapt this output block to the project's existing plugins and aliases:

```ts
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      input: {
        shop: resolve(__dirname, "index.html"),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === "shop"
            ? "app/shop.js"
            : "app/js/[name].[hash].js",
        chunkFileNames: "app/js/[name].[hash].js",
        assetFileNames: (asset) => {
          const sourceName = asset.names?.[0] ?? asset.name ?? "";
          return sourceName.endsWith(".css")
            ? "app/shop.css"
            : "app/assets/[name].[hash][extname]";
        },
      },
    },
  },
});
```

Keep `cssCodeSplit: false` when routing every CSS output to the single fixed `shop.css` name; otherwise multiple CSS assets can collide. If the application intentionally emits no CSS, add a deterministic build step or bundler hook that still creates `dist/app/shop.css`.
On an older Vite/Rollup type definition that does not expose `asset.names`, use `asset.name ?? ""` for `sourceName`.

Define the exact script expected by Selldone CLI:

```json
{
  "scripts": {
    "build-production": "vite build"
  }
}
```

Vite may also emit `dist/index.html`. Keep or remove it based on project needs; it is not the storefront runtime entry and must not replace `app/shop.js`.

## Rollup and other bundlers

For direct Rollup builds, use an input named `shop`, ES-module output, `dir: "dist"`, `entryFileNames: "app/shop.js"`, and hashed `chunkFileNames`. Configure the active CSS plugin separately to emit `app/shop.css`.

For Webpack, esbuild, Parcel, or framework wrappers, find the equivalent controls for:

- output directory;
- entry filename;
- chunk filename;
- CSS extraction filename;
- public/base path;
- ES-module-compatible browser output.

Do not rename an arbitrary hashed file after the build unless all import and asset references are rewritten consistently. Prefer configuring the bundler to emit the correct name.

Reject server-only output from SSR frameworks. Select or add a static client build whose entry can mount into Selldone's existing `#app` without owning the HTML response.

## Post-build checks

After every configuration change:

1. Delete or let the bundler empty stale `dist/` output.
2. Run `npm run build-production` or `yarn run build-production`.
3. Confirm exact case-sensitive paths `dist/app/shop.js` and `dist/app/shop.css`.
4. Search the generated files for `localhost`, source-machine paths, and unintended `/assets/` references.
5. Resolve every relative import and asset URL from its emitted file location.
6. Run the bundled directory validator before ZIP creation.
7. List the final ZIP and rerun validation after packaging.
