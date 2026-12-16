/*
 * Copyright (c) 2023. Selldone® Business OS™
 *
 * Author: M.Pajuhaan
 * Web: https://selldone.com
 * ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 *
 * All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
 * From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
 * Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
 * Our journey is not just about reaching a destination, but about creating a masterpiece.
 * Tread carefully, for you're treading on dreams.
 */

import {failure, info, step, success} from './console/console-extend.mjs';
import {Authentication} from "./authentication.mjs";
import Config from "./config.mjs";
import {execSync} from "child_process";
import {Package} from "./package.mjs";
import Manifest from "./manifest.mjs";
import Zip from "./zip.mjs";
import fs from "fs";

export default class VueBuild {
    /**
     * Build Vue project.
     * @return {Promise<void>}
     */
    static async execBuild() {
        try {
            if (!Authentication.USER || !Authentication.ACCESS_TOKEN) {
                throw new Error('Sign in before deploying a layout.');
            }

            success(`Signed in as ${Authentication.USER.name || 'layout owner'}`);
            // Selldone checks package ownership and the account's layout quota on upload.
            const manifest = await Manifest.checkManifest();
            if (!manifest) return;

            step(2, 'Build storefront');
            if (Config.DEBUG_MODE && fs.existsSync(Config.BUILD_ZIP_PATH)) {
                info('Debug mode, using the existing build.');
            } else {
                execSync(`${await Package.GetPackageManager()} run build-production`, {stdio: 'inherit'});
            }

            await Zip.makeZipFile(manifest);
        } catch (error) {
            failure('Deployment failed.', error?.error_msg || error?.message || 'Check the layout and try again.');
            process.exitCode = 1;
        }
    }
}
