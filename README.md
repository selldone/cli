<p align="center">
  <img src="_docs/images/banner-cli.jpg" alt="Selldone CLI — build, package and deploy custom storefront Layouts" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/selldone-cli"><img src="https://img.shields.io/npm/v/selldone-cli?style=flat-square&color=8566e3&label=npm" alt="npm"></a>
  <a href="https://www.npmjs.com/package/selldone-cli"><img src="https://img.shields.io/npm/dm/selldone-cli?style=flat-square&color=88b337" alt="downloads"></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/github/license/selldone/cli?style=flat-square" alt="License"></a>
  <a href="https://github.com/selldone/cli/wiki"><img src="https://img.shields.io/badge/docs-wiki-1fc8a9?style=flat-square" alt="Docs"></a>
  <a href="https://selldone.com"><img src="https://img.shields.io/badge/selldone.com-Business%20OS-f39f37?style=flat-square" alt="Selldone"></a>
</p>

<p align="center">
  <b>The command-line tool that logs you in, builds, packages and deploys your custom storefront Layout to Selldone.</b><br>
  <a href="https://github.com/selldone/cli/wiki">Documentation</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="https://github.com/selldone">Ecosystem</a> ·
  <a href="https://selldone.com">Selldone.com</a> ·
  <a href="https://github.com/selldone/cli/issues">Report an issue</a>
</p>

<p align="center">
  <a href="https://github.com/selldone/storefront">Storefront</a> ·
  <a href="https://github.com/selldone/pagebuilder">Page Builder</a> ·
  <a href="https://github.com/selldone/components">Components</a> ·
  <a href="https://github.com/selldone/storefront-sdk">Storefront SDK</a> ·
  <a href="https://github.com/selldone/backoffice-sdk">Backoffice SDK</a> ·
  <a href="https://github.com/selldone/vendor-sdk">Vendor SDK</a> ·
  <a href="https://github.com/selldone/community-sdk">Community SDK</a> ·
  <a href="https://github.com/selldone/core">Core</a> ·
  <b><a href="https://github.com/selldone/cli">CLI</a></b> ·
  <a href="https://github.com/selldone/translate">Translate</a>
</p>

## Overview

**Selldone CLI** (`selldone-cli` on npm, `selldone` on your command line) is the deployment tool for custom storefronts
on **Selldone® Business OS**. Run it in the root of your storefront project and it signs you in with your Selldone
account, checks your `manifest.json`, builds the project, packages the build output as a ZIP file and uploads it to
Selldone as a new Layout version.

A **Layout** is a custom storefront web app that runs on Selldone. It lets you change the look and behavior of an
online shop while Selldone keeps running the backend: products, baskets, payments, customers and more. The fastest way
to start a Layout is the open-source [Storefront](https://github.com/selldone/storefront) project, and the CLI can clone
and prepare it for you.

Use Selldone CLI if you are a front-end developer, agency or theme designer who builds storefronts for Selldone shops
and wants a repeatable, one-command release process. After a deployment, you manage your Layouts in the
[Selldone Layouts dashboard](https://selldone.com/developer/layouts).

> [!TIP]
> The CLI is updated often. Update it each time you start working with it:
>
> ```shell
> npm update -g selldone-cli
> ```

![Selldone Business OS Dev Kit](_docs/images/dev-kit.jpg)

## Key features

- **Interactive menu** — run `selldone` and choose New, Deploy, Layouts, Login, Logout or Exit.
- **One-step deploy** — `selldone deploy` builds and uploads a new Layout version in one command.
- **Secure sign-in** — OAuth2 login in your browser with a local callback on `http://localhost:3777/callback`.
- **Two-factor authentication** — asks for your six-digit 2FA code when your account requires it.
- **Manifest checks** — validates the `package`, `version`, `name`, `storefront` and `backoffice` fields before building.
- **Version control** — asks Selldone to confirm the version is new before uploading, so every release is unique.
- **Build and ZIP** — runs your `build-production` script with npm or yarn and packages `dist/app/`.
- **Upload with progress** — uploads `dist.zip` with a progress bar and prints a link to the Layout dashboard.
- **Project scaffolding** — the **New** action clones the Storefront project and writes a fresh `manifest.json`.
- **Packaging skill for coding agents** — a bundled skill with the Layout artifact contract, bundler recipes and validators.

## Screenshots

[![Watch the Selldone CLI tutorial](_docs/images/selldone-cli-video-cover.png)](https://youtu.be/UBwjxznQz0U)

| Run `selldone` | Successful deployment |
|---|---|
| ![Run selldone cli screenshot](_docs/images/run-selldone-cli.png) | ![Success deploy message](_docs/images/success-deploy-message.png) |

## Quick start

**Requirements**

- Node.js 14 or later (see `engines` in `package.json`) and npm or yarn.
- A Selldone account. Your [first private Layout is free](#free-layout-and-account-limits).
- A front-end project with a `manifest.json` in its root and a `build-production` script that writes `dist/app/shop.js`.
  The [Storefront](https://github.com/selldone/storefront) project already has both.

**Install and deploy**

```shell
# 1. Install the CLI globally
npm install -g selldone-cli

# 2. Go to your storefront project (the folder that contains manifest.json)
cd my-storefront

# 3. Open the interactive menu and choose "Deploy" ...
selldone

# ... or deploy directly
selldone deploy
```

If you are not signed in yet, the CLI opens your browser to sign in. It then asks you to confirm the Layout name and
version, builds, uploads and finally prints a link such as `https://selldone.com/developer/layouts/<layout_id>`.

## Usage

### Installation options

| Method | Command |
|---|---|
| Global (recommended) | `npm install -g selldone-cli` |
| Local dev dependency (npm) | `npm install selldone-cli --save-dev` |
| Local dev dependency (yarn) | `yarn add selldone-cli --dev` |
| Update | `npm update -g selldone-cli` |

### Commands

| Command | Description |
|---|---|
| `selldone` | Opens the interactive menu. |
| `selldone deploy` | Builds and deploys the project in the current folder (same as **Deploy** in the menu). |
| `selldone --debug` | Opens the menu in debug mode. This mode is for Selldone platform development against a local backend; see [Debug mode](https://github.com/selldone/cli/wiki/Commands#debug-mode). |

Actions in the interactive menu:

| Action | Shown when | What it does |
|---|---|---|
| **New** | Always | Creates a new Layout project from [selldone/storefront](https://github.com/selldone/storefront) in a `storefront` folder. |
| **Deploy** | Always (default) | Builds and uploads the Vue storefront Layout in the current folder. |
| **Layouts** | Signed in | Lists the Layouts in your account (package, name, verified, penalty, stable and beta versions, created date). |
| **Logout** | Signed in | Removes the saved access token from your computer. |
| **Login** | Signed out | Signs in to your Selldone account. |
| **Exit** | Always | Closes the CLI. |

### What happens during a deployment

1. **Authentication.** If a saved token exists, the CLI checks the 2FA status with it. Otherwise it starts the browser
   login (see [Authentication flow](#authentication-flow)).
2. **Manifest and version.** The CLI validates `manifest.json` and checks whether this package and version are available.
3. **Confirmation.** Review the name, package and version, then type `yes`.
4. **Build.** The CLI runs `npm run build-production` or `yarn run build-production`. If needed, it asks which to use.
5. **Package.** Only `dist/app/` goes into `dist.zip`. Other output, including `dist/index.html`, stays local.
6. **Upload.** Selldone checks ownership and available capacity. A rejected upload exits with a nonzero status.
7. **Activate.** Open the printed Layout link and wait for **Ready**. Preview the version, then select it in each
   shop where you want it to run. Uploading alone does not switch your shop to that version.

### manifest.json

The CLI reads the project’s `manifest.json` and sends the confirmed release fields with the ZIP.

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

| Field | Rule checked by the CLI before building | Rule checked by the server |
|---|---|---|
| `package` | Lowercase letters and digits, optionally separated by single hyphens | 12–64 characters. Keep this ID across releases. |
| `version` | Lowercase letters and digits, optionally separated by single dots or hyphens | 1–64 characters. Use a fresh version for each upload. |
| `name` | Required | 8–255 characters |
| `description` | — | String or `null` |
| `storefront` | At least one of `storefront` or `backoffice` must be `true` | Boolean, required |
| `backoffice` | At least one of `storefront` or `backoffice` must be `true` | Boolean, required |

For example, after deploying `my-custom-storefront` at `1.0.0`, change only `version` to `1.0.1` for the next release.

### Build output requirements

```text
dist/
└── app/
    ├── shop.js     # nonempty ES-module entry that mounts into #app
    ├── shop.css    # primary stylesheet
    └── js/         # optional chunks
```

The ZIP starts at `app/` and must fit within 50 MiB. Keep assets and dynamic imports relative to the bundle.
If the build has no stylesheet, the CLI supplies an empty `app/shop.css` in the archive.

**Existing Storefront projects.** If the stock Vite config writes to `dist/<version>/`, change
`const VERSION_DIR = manifest.version;` to `const VERSION_DIR = "app";` and change
`base: baseURL,` to `base: IS_PRODUCTION ? "./" : baseURL,` in `vite.config.ts`.
Run the build and check the paths above. The **New** action applies these edits to the matching stock template.
Running `selldone deploy` leaves your build configuration untouched.

### Free Layout and account limits

Each account includes one private custom storefront Layout by default. You can upload new versions of that
same package and assign it to multiple shops you manage. Versions and shop assignments do not use extra Layout slots.
If you need separate packages, [Premium](https://selldone.com/shuttle/wallet/subscriptions) increases the default
allowance. Selldone applies the quota set for your account when you upload.

See [Build and deploy a private custom layout](https://selldone.com/help/220-build-and-deploy-a-private-custom-layout)
for a walkthrough of the dashboard, AI-assisted development, release management and shop assignment.

### Coding-agent skill

In a checkout of the CLI repository, read
[`package-selldone-storefront-layout`](https://github.com/selldone/cli/blob/master/.agents/skills/package-selldone-storefront-layout/SKILL.md) before building or
packaging a storefront Layout. It defines the required build and ZIP structure and includes validation and packaging
tools:

```shell
# Validate the build folder before deploying
python .agents/skills/package-selldone-storefront-layout/scripts/validate_layout_package.py dist --manifest manifest.json

# Create a ZIP with an explicit app/ entry (only when you need the archive without deploying)
python .agents/skills/package-selldone-storefront-layout/scripts/package_layout.py dist dist.zip --manifest manifest.json
```

The scripts need Python 3.8 or later and use only the standard library.

## Layout deployment API

The CLI checks that the requested version is available before uploading the built Layout. Both requests include
`Authorization: Bearer <access_token>` and `Accept: application/json`.

| Action | Endpoint | Content type | Required backend scope |
| --- | --- | --- | --- |
| Check version | `POST https://api.selldone.com/developer/layouts/check-version` | `application/json` | `SCOPE_SELLDONE_DEVELOPER_READ` |
| Upload deployment | `POST https://api.selldone.com/developer/layouts/deploy` | `multipart/form-data` | `SCOPE_SELLDONE_DEVELOPER_WRITE` |

### 1. Check version

The request body contains:

| Field | Type | Validation |
| --- | --- | --- |
| `package` | string | 12–64 characters matching `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `version` | string | 1–64 characters matching `^[a-z0-9]+(?:[-.][a-z0-9]+)*$` |

```json
{
  "package": "my-custom-storefront",
  "version": "1.0.0"
}
```

When the version is available, the HTTP `200` response is:

```json
{
  "success": true,
  "version": "1.0.0",
  "layout": null
}
```

`layout` contains the existing Layout object when the package already exists, or `null` for a new package. A duplicate
version returns an application-level error response:

```json
{
  "error": true,
  "error_msg": "Version is duplicated! Please change the version in the 'manifest.json' and try again.",
  "layout": {}
}
```

The shown API implementation also returns the duplicate result with HTTP `200`; consumers must therefore check
`success` or `error` in the response body. Invalid parameters return HTTP `422` validation errors.

### 2. Upload deployment

The upload request is `multipart/form-data`. Let the HTTP client generate the multipart boundary.

| Part | Type | Validation |
| --- | --- | --- |
| `manifest` | text containing JSON | Required and must contain valid JSON |
| `file` | ZIP file | Required; ZIP MIME type; maximum `51,200 KiB` (50 MiB); must pass the ClamAV scan |

The decoded `manifest` JSON uses this schema:

| Field | Type | Validation |
| --- | --- | --- |
| `package` | string | 12–64 characters matching `^[a-z0-9]+(?:-[a-z0-9]+)*$` |
| `version` | string | 1–64 characters matching `^[a-z0-9]+(?:[-.][a-z0-9]+)*$` |
| `name` | string | Required; 8–255 characters |
| `description` | string or `null` | Optional; include it as `null` when there is no description |
| `storefront` | boolean | Required |
| `backoffice` | boolean | Required |

```json
{
  "package": "my-custom-storefront",
  "version": "1.0.0",
  "name": "Example Layout",
  "description": null,
  "storefront": true,
  "backoffice": false
}
```

Set at least one of `storefront` or `backoffice` to `true`. Keep build settings such as `deploy_server` and `deploy_path` local.

A successful upload returns HTTP `200`:

```json
{
  "success": true,
  "message": "Layout uploaded successfully!",
  "layout": {},
  "deploy": {
    "layout_id": 123
  }
}
```

The CLI uses `deploy.layout_id` to print the management URL. Upload acceptance and release readiness are separate.
Check the returned `success` and `error` fields even on HTTP `200`. Invalid fields may produce HTTP `422`.
A quota error when creating another package does not prevent uploading a new version of your existing Layout.

## Authentication flow

Running `selldone` and choosing **Login**, or deploying without a saved token, starts the following OAuth2 flow:

| Step | Request | Input | Output used by the CLI |
| --- | --- | --- | --- |
| 1. Browser login | `GET https://selldone.com/developers/login?state=<state>` | `state`: a random, URL-safe 64-character value generated by the CLI | Redirect to `http://localhost:3777/callback?code=<authorization_code>` |
| 2. Token exchange | `POST https://selldone.com/oauth/token` | JSON: `{ "grant_type": "authorization_code", "client_id": 6663, "redirect_uri": "http://localhost:3777/callback", "code": "<authorization_code>", "code_verifier": "<state>" }` | `{ "access_token": "..." }` (other fields are ignored) |
| 3. 2FA status | `GET https://api.selldone.com/security/2fa/check` | `Authorization: Bearer <access_token>` | JSON containing `has_2fa` and, when authentication is complete, `user` |
| 4. 2FA verification (when required) | `POST https://api.selldone.com/auth/2fa` | Bearer token plus JSON: `{ "code": "<6-digit-code>" }` | `{ "success": true, "user": { ... } }` on success |

The CLI listens on `http://localhost:3777/callback` during login. If the 2FA status response already contains `user`, login completes immediately. Otherwise, the CLI asks for a six-digit numeric 2FA code and verifies it; the access token is persisted only after that verification succeeds. The token is stored in `~/.selldone-dev/.persist` (or `.persist-debug` in debug mode), and **Logout** clears it. If the 2FA status check fails, the saved token is cleared and the browser login flow starts again.

The **Layouts** action uses the same token to call `GET https://api.selldone.com/developer/layouts`.

## Documentation

The full guide lives in the [wiki](https://github.com/selldone/cli/wiki).

| Page | What you'll learn |
|---|---|
| [Home](https://github.com/selldone/cli/wiki) | What the CLI is and where it fits. |
| [Getting Started](https://github.com/selldone/cli/wiki/Getting-Started) | Install the CLI, create a project and deploy your first Layout. |
| [Commands](https://github.com/selldone/cli/wiki/Commands) | Every command and menu action, plus debug mode. |
| [Deployment Workflow](https://github.com/selldone/cli/wiki/Deployment-Workflow) | Each step of a deployment and the manifest rules. |
| [Packaging Layouts](https://github.com/selldone/cli/wiki/Packaging-Layouts) | The required build and ZIP structure, bundler settings and validators. |
| [Authentication](https://github.com/selldone/cli/wiki/Authentication) | OAuth2 login, 2FA and where the token is stored. |
| [Layout Deployment API](https://github.com/selldone/cli/wiki/Layout-Deployment-API) | The check-version and deploy endpoints in detail. |
| [FAQ](https://github.com/selldone/cli/wiki/FAQ) | Answers to common questions and errors. |

## How it fits in the ecosystem

Selldone CLI is the release step of the ecosystem. You build a storefront with the
[Storefront](https://github.com/selldone/storefront) app, the [Storefront SDK](https://github.com/selldone/storefront-sdk),
[Components](https://github.com/selldone/components) and the [Page Builder](https://github.com/selldone/pagebuilder),
then the CLI ships the result to Selldone Business OS, where it is served as a Layout for your shops.

<a href="https://github.com/selldone#ecosystem">
  <img src="https://raw.githubusercontent.com/selldone/.github/main/profile/assets/selldone-ecosystem.jpg" alt="Selldone open-source ecosystem" width="100%">
</a>

### Related projects

| Project | Why it matters here |
|---|---|
| [Storefront](https://github.com/selldone/storefront) | Production-ready Vue 3 + Vite storefront; the project the CLI deploys and scaffolds. |
| [Storefront SDK](https://github.com/selldone/storefront-sdk) | Customer-facing API client (`window.$storefront`) used inside a Layout. |
| [Components](https://github.com/selldone/components) | Pre-built Vue 3 commerce components for storefront and backoffice. |
| [Page Builder](https://github.com/selldone/pagebuilder) | Visual drag-and-drop page builder; pages stored as structured JSON. |
| [Core](https://github.com/selldone/core) | Shared models, types, enums and helpers. |
| [Storefront Playground](https://github.com/selldone/storefront-playground) | Minimal Storefront SDK starter. |

## Contributing

Contributions are welcome. Please read the organization
[contributing guide](https://github.com/selldone/.github/blob/main/CONTRIBUTING.md) and
[code of conduct](https://github.com/selldone/.github/blob/main/CODE_OF_CONDUCT.md), then fork the repository, make
your changes and open a pull request.

Development notes:

```shell
# Run your local checkout as the global "selldone" command (dev mode)
npm uninstall -g selldone-cli
npm install -g .

# Or run it without installing
npm run deploy        # same as: node main.mjs
```

Maintainers publish the package to [npm](https://www.npmjs.com/package/selldone-cli) with `npm publish`.

## Security

Please do not report security vulnerabilities in public issues. Follow the
[Selldone security policy](https://github.com/selldone/.github/blob/main/SECURITY.md) and email
[security@selldone.com](mailto:security@selldone.com).

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE.md) file for details.

---
<p align="center"><sub>Part of the <a href="https://github.com/selldone">Selldone® Business OS</a> open-source ecosystem · <a href="https://selldone.com">selldone.com</a></sub></p>
