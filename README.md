<p align="center">
  <img src="https://raw.githubusercontent.com/selldone/cli/ad7672078ec3377db5a399c19b05ee20c22a5f69/_docs/images/banner-cli.jpg" alt="Selldone CLI — build, package and deploy custom storefront Layouts" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/selldone-cli"><img src="https://img.shields.io/npm/v/selldone-cli?style=flat-square&color=7455c8&label=npm" alt="Latest npm version"></a>
  <a href="https://www.npmjs.com/package/selldone-cli"><img src="https://img.shields.io/npm/dm/selldone-cli?style=flat-square&color=257865" alt="Monthly downloads"></a>
  <a href="https://github.com/selldone/cli/wiki"><img src="https://img.shields.io/badge/docs-CLI%20wiki-116a86?style=flat-square" alt="CLI wiki"></a>
  <a href="https://selldone.com"><img src="https://img.shields.io/badge/selldone.com-Business%20OS-34304c?style=flat-square" alt="Selldone Business OS"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="https://selldone.com/help/220-build-and-deploy-a-private-custom-layout">Visual guide</a> ·
  <a href="https://selldone.com/developer/layouts">My layouts</a> ·
  <a href="https://github.com/selldone/cli/wiki/AI-and-MCP">Build with AI</a> ·
  <a href="https://github.com/selldone/cli/wiki/FAQ">Troubleshooting</a>
</p>

# Selldone CLI

Build a custom storefront on your computer, upload a version to [Selldone](https://selldone.com) and preview it with your own products. You control the storefront, including the cart and checkout experience. Selldone manages your catalog, customers, orders and payments.

**Your first private layout is free by default.** It belongs to your account. Keep the same `package` to publish new versions and reuse the layout across the shops you manage. You decide when each shop switches versions.

## Quick start

The CLI requires **Node.js 18 or later**. Use **Node.js 24.12.0 or later** for the [reference Storefront](https://github.com/selldone/storefront). Install or update the CLI with npm.

```sh
npm install -g selldone-cli@latest
selldone --version
```

| Starting point | Next step |
| --- | --- |
| I have a storefront project | Open the folder containing `manifest.json` and `package.json`. Check the [build output](#build-output-requirements). |
| I need a starter | Install [Git](https://git-scm.com/downloads) and [GitHub CLI](https://cli.github.com/), sign in with `gh auth login`, then run `selldone` and choose **New project**. Enter the new folder with `cd storefront`. [Follow the setup guide](https://github.com/selldone/cli/wiki/Getting-Started). |
| I want to start with a prompt | Pick an [official example](https://selldone.com/custom-layouts), copy its prompt and follow the [AI and MCP walkthrough](https://github.com/selldone/cli/wiki/AI-and-MCP). |

Run `selldone` to open the menu. Use the arrow keys to select an action and press Enter. **Deploy** is selected by default.

![Selldone CLI menu with New project, Deploy, Layouts, Sign out and Exit](https://raw.githubusercontent.com/selldone/cli/ad7672078ec3377db5a399c19b05ee20c22a5f69/_docs/images/run-selldone-cli.png)

## Deploy your first layout

From the storefront project root, run the shortcut for **Deploy**.

```sh
selldone deploy
```

If PowerShell blocks the npm script, run `selldone.cmd deploy` in the same folder.

The CLI checks your saved sign-in before building. If the check times out or the service is unavailable, retry when the connection recovers. Your saved sign-in stays in place. If you need to sign in or enter a two-factor code, run the command in an interactive terminal. A script exits with an error when either step requires your input.

<details>
<summary>See what to check before you type yes</summary>

![The CLI asks for confirmation of the layout name, package and version](https://raw.githubusercontent.com/selldone/cli/ad7672078ec3377db5a399c19b05ee20c22a5f69/_docs/images/confirm-layout.png)

Check the account and package ID carefully. A new package takes another layout slot. To fix a field, type `no`, edit `manifest.json` and start again.

</details>

1. **Check layout.** Sign in as the layout owner. Review the name, package and version. Type `yes` to continue or `no` to cancel.
2. **Build storefront.** The CLI runs your `build-production` script using npm or Yarn.
3. **Package files.** It writes `dist.zip` from `dist/app/`. A top-level `dist/index.html` stays on your computer.
4. **Upload to Selldone.** Wait for **Upload accepted**, then open the printed layout link.

If the connection drops during upload, run `selldone deploy` again from the same project with the same manifest and build. If the version is already registered, the CLI asks whether to retry. Selldone compares the ZIP and manifest with the original upload and returns the existing version on an exact match. An interrupted upload that never reached Selldone completes as a new submission. If your build output changed, check **Developer → Layouts** and use a new version for the changed build.

![The sample build completes, dist.zip uploads, and the CLI shows the accepted package and version](https://raw.githubusercontent.com/selldone/cli/ad7672078ec3377db5a399c19b05ee20c22a5f69/_docs/images/success-deploy-message.png)

**What shoppers see changes when you save a layout selection.** Wait for the version to show **Ready** in [Developer → Layouts](https://selldone.com/developer/layouts). In your shop, open **Settings → Domain → Storefront → Default layout**, choose **Change layout → My layouts**, select the version and preview it. Check a product, cart and checkout on mobile before saving.

[See the dashboard screenshots](https://selldone.com/help/222-preview-and-apply-a-custom-storefront-layout) · [Change just one address or roll back](https://github.com/selldone/cli/wiki/Preview-and-Rollback)

## Prepare your project

### manifest.json

Choose your own unique package ID the first time. The screenshots use a sample account with an existing package.

```json
{
  "package": "linen-studio-store",
  "name": "Linen Studio",
  "version": "1.0.2",
  "description": null,
  "storefront": true,
  "backoffice": false
}
```

Use 12–64 characters for `package`, including any hyphens. Use lowercase letters and digits with single hyphens between groups. Keep it unchanged. For the next upload, change `version` from `1.0.2` to an unused value such as `1.0.3`. See the [complete manifest rules](https://github.com/selldone/cli/wiki/Deployment-Workflow#manifestjson).

### Build output requirements

```text
storefront/
├── manifest.json
├── package.json
└── dist/
    └── app/
        ├── shop.js       Main browser module
        ├── shop.css      Main stylesheet
        └── js/           Optional lazy chunks
```

Use relative asset paths. The CLI needs a nonempty `dist/app/shop.js` and adds an empty `app/shop.css` to the ZIP if the stylesheet is absent. Keep the ZIP within 50 MiB. If your build writes to `dist/<version>/`, follow the [Vite recipe and archive checks](https://github.com/selldone/cli/wiki/Packaging-Layouts).

### Free layout and account limits

When **Layouts** shows **1 of 1 used**, keep your existing package ID in `manifest.json` and change only the version. You can try `1.0.2` on a second shop while the first stays on `1.0.1`. A different package uses a separate slot. [Premium](https://selldone.com/shuttle/wallet/subscriptions) increases the default allowance. Check your actual capacity in [Developer → Layouts](https://selldone.com/developer/layouts).

<details>
<summary>See one free layout with two versions</summary>

![One of one slot used by Linen Studio, with stable version 1.0.1 and beta version 1.0.2](https://raw.githubusercontent.com/selldone/cli/ad7672078ec3377db5a399c19b05ee20c22a5f69/_docs/images/layout-versions.png)

</details>

> If an older CLI asks for Premium on your first layout, run `npm install -g selldone-cli@latest`. Version 1.0.17 fixed the check. Version 1.0.18 introduced the terminal view shown here.

## Commands

| Command | Result |
| --- | --- |
| `selldone` | Open the interactive menu for projects, deployment, layouts and sign-in. |
| `selldone deploy` | Check, build, package and upload from the current project. |
| `selldone --version` | Print the installed CLI version. |
| `selldone --help` or `selldone deploy --help` | Read help without starting a deployment. |

## Build with AI

Open the [Storefront source](https://github.com/selldone/storefront) in a coding assistant and [connect your shop](https://selldone.com/mcp). Copy a prompt from an [official layout](https://selldone.com/custom-layouts) or describe the checkout you want. For example, try this in a local project.

> Let buyers choose pickup or delivery before entering an address. Show only options my shop supports. Keep the existing cart and pricing, test both paths on mobile and show me a preview before uploading.

Follow [AI and MCP](https://github.com/selldone/cli/wiki/AI-and-MCP) for complete prompts and [offline package checks](https://github.com/selldone/cli/wiki/Packaging-Layouts#optional-python-tools) for the build. Use the CLI or the [deployment API](https://github.com/selldone/cli/wiki/Layout-Deployment-API) to send the ZIP.

## Documentation

| Task | Guide |
| --- | --- |
| Start from a working Vue storefront | [Getting started](https://github.com/selldone/cli/wiki/Getting-Started) · [Reference storefront](https://selldone.com/help/193-using-the-selldone-genesis-reference-storefront) |
| Sign in, switch accounts or use a narrow terminal | [Authentication](https://github.com/selldone/cli/wiki/Authentication) · [Commands](https://github.com/selldone/cli/wiki/Commands) |
| Understand versioning and capacity | [Deployment workflow](https://github.com/selldone/cli/wiki/Deployment-Workflow) |
| Fix a missing entry or test a ZIP | [Packaging layouts](https://github.com/selldone/cli/wiki/Packaging-Layouts) |
| Use Codex with a connected shop | [AI and MCP](https://github.com/selldone/cli/wiki/AI-and-MCP) · [Selldone MCP](https://selldone.com/mcp) |
| Preview a release, reuse it or switch back | [Preview and rollback](https://github.com/selldone/cli/wiki/Preview-and-Rollback) |
| Integrate your own release tool | [Layout deployment API](https://github.com/selldone/cli/wiki/Layout-Deployment-API) |
| Diagnose an error | [FAQ and troubleshooting](https://github.com/selldone/cli/wiki/FAQ) |

## Related projects

The [Storefront](https://github.com/selldone/storefront) is the app you customize. It uses the [Storefront SDK](https://github.com/selldone/storefront-sdk) for shop data, [Components](https://github.com/selldone/components) for commerce UI and [Page Builder](https://github.com/selldone/pagebuilder) for editable pages. Browse the [Selldone open-source projects](https://github.com/selldone) for more examples.

## Contributing

In a clone of this CLI repository, run the following to install dependencies, exercise the offline test suite and inspect the command list.

```sh
npm ci
npm test
node main.mjs --help
```

See the [contributing guide](https://github.com/selldone/.github/blob/main/CONTRIBUTING.md) and [code of conduct](https://github.com/selldone/.github/blob/main/CODE_OF_CONDUCT.md). [Report a reproducible issue](https://github.com/selldone/cli/issues) with your CLI version, operating system and a minimal example.

### How releases work

The [npm workflow](https://github.com/selldone/cli/actions/workflows/publish.yml) runs when a push to `master` changes `package.json`, `main.mjs`, `deploy.mjs`, `src/**/*.mjs`, `README.md` or `LICENSE.md`. It runs the tests and installs the packed CLI to check its version and help commands. Use **Run workflow** to test a change without publishing.

By default, the workflow increments the patch version from npm's `latest`. To release a higher version, set it in `package.json` and update `package-lock.json` in the same commit. Automatic bumps happen in the runner's checkout. Run `npm view selldone-cli version` to see the published version.

The publish job uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) and verifies the published tarball's integrity. If npm review is still pending, check [Versions](https://www.npmjs.com/package/selldone-cli?activeTab=versions) before retrying.

## Security

Remove tokens, verification codes, customer data and private links from examples and screenshots. Report vulnerabilities privately via the [security policy](https://github.com/selldone/.github/blob/main/SECURITY.md) or [security@selldone.com](mailto:security@selldone.com).

## License

[MIT License](https://github.com/selldone/cli/blob/master/LICENSE.md)
