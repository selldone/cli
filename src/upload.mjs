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

import Config from "./config.mjs";
import {Authentication} from "./authentication.mjs";
import fs from "fs";
import FormData from 'form-data';
import cliProgress from "cli-progress";
import fetch from 'node-fetch';

export class Upload {
    // ━━━━━━━━━━━━━━━━━━━━━━ Build & Upload to Selldone ━━━━━━━━━━━━━━━━━━━━━━

    static async uploadZipFile(manifest) {
        console.log('▶  Uploading ZIP file...');
        const formData = new FormData();
        const file = fs.createReadStream(Config.BUILD_ZIP_PATH);
        formData.append('file', file);
        formData.append('manifest', JSON.stringify(manifest));

        const bar = new cliProgress.SingleBar({barIncompleteChar: '.'}, cliProgress.Presets.rect);
        bar.start(fs.statSync(Config.BUILD_ZIP_PATH).size, 0);
        file.on('data', chunk => bar.increment(chunk.length));

        let response;
        try {
            response = await fetch(Config.SELLDONE_API_UPLOAD_URL, {
                method: 'POST',
                body: formData,
                headers: {
                    'Authorization': `Bearer ${Authentication.ACCESS_TOKEN}`,
                    'Accept': 'application/json',
                    ...formData.getHeaders()
                }
            });
        } finally {
            bar.stop();
        }

        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.success || data.error) {
            const details = response.status === 422 ? Object.values(data?.errors || data || {}).find(Array.isArray)?.[0] : null;
            throw new Error(data?.error_msg || details || data?.message || `Upload failed (HTTP ${response.status}).`);
        }

        const id = data.deploy?.layout_id || data.layout?.id;
        console.log(`✅  Upload accepted for ${manifest.package} version ${manifest.version}.`);
        console.log('Wait for Ready, then select this version in your shop.');
        console.log(`${Config.SELLDONE_SERVICE_URL}/developer/layouts${id ? '/' + id : ''}`);
    }
}
