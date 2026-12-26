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

import {field, info, question, step} from './console/console-extend.mjs';
import {Api} from "./api.mjs";
import readline from "readline";
import fs from "fs";
import Config from "./config.mjs";


export default class Manifest {
    static validatePackage(value) {
        if (typeof value !== 'string' || value.length < 12 || value.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
            return 'Use 12–64 lowercase letters or digits with optional single hyphens between groups for package.';
        }
        return true;
    }

    static async checkManifest() {
        step(1, 'Check layout');
        const manifest = this.ReadManifestFile();
        const packageCheck = this.validatePackage(manifest?.package);
        if (packageCheck !== true) throw new Error(packageCheck);

        const {name, version, storefront, backoffice, description} = manifest;
        if (typeof name !== 'string' || [...name.trim()].length < 8 || [...name].length > 255) {
            throw new Error('The layout name must be between 8 and 255 characters.');
        }
        if (typeof version !== 'string' || version.length > 64 || !/^[a-z0-9]+(?:[-.][a-z0-9]+)*$/.test(version)) {
            throw new Error('Use 1–64 lowercase letters or digits with single dots or hyphens between groups for version.');
        }
        if (typeof storefront !== 'boolean' || typeof backoffice !== 'boolean' || (!storefront && !backoffice)) {
            throw new Error('Set storefront and backoffice to booleans. At least one must be true.');
        }
        if (description != null && typeof description !== 'string') {
            throw new Error('Set description to a string or null.');
        }

        field('Layout', name);
        field('Package', manifest.package);
        field('Version', version);
        const {retry} = await Api.checkVersion(manifest.package, version);
        const confirmed = await this.verifyWithUser(retry
            ? 'Version already registered. Rebuild and retry the identical upload? (yes/no) '
            : 'Upload version? (yes/no) ');
        if (!confirmed) {
            info('Deployment cancelled.');
            return null;
        }
        // Build settings and other local fields do not belong in the release manifest.
        return {package: manifest.package, name, version, storefront, backoffice, description, assets: manifest.assets};
    }

    /**
     * Verify with user.
     * @param message
     * @return {Promise<unknown>}
     */
    static verifyWithUser(message) {
        return new Promise((resolve) => {
            const rl = readline.createInterface({
                input: process.stdin,
                output: process.stdout
            });
            rl.question(`${question}  ${message}`, (answer) => {
                rl.close();
                resolve(answer.toLowerCase() === 'yes');
            });
        });
    }


    static ReadManifestFile() {
        if (!fs.existsSync(Config.MANIFEST_PATH)) {
            throw new Error(`${Config.MANIFEST_PATH} does not exist. Run selldone in the project root.`);
        }
        try {
            return JSON.parse(fs.readFileSync(Config.MANIFEST_PATH, 'utf8'));
        } catch {
            throw new Error(`Could not read valid JSON from ${Config.MANIFEST_PATH}.`);
        }
    }
}
