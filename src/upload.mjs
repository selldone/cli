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

import {field, info, link, step, success, uploadProgress} from './console/console-extend.mjs';
import Config from "./config.mjs";
import {Authentication} from "./authentication.mjs";
import fs from "fs";
import FormData from 'form-data';
import {PassThrough} from 'node:stream';
import {createHash} from 'node:crypto';

export class Upload {
    // ━━━━━━━━━━━━━━━━━━━━━━ Build & Upload to Selldone ━━━━━━━━━━━━━━━━━━━━━━

    static async uploadZipFile(manifest) {
        step(4, 'Upload to Selldone');
        const formData = new FormData();
        const size = fs.statSync(Config.BUILD_ZIP_PATH).size;
        const digest = createHash('sha256');
        for await (const chunk of fs.createReadStream(Config.BUILD_ZIP_PATH)) digest.update(chunk);
        const file = fs.createReadStream(Config.BUILD_ZIP_PATH);
        formData.append('file', file, {knownLength: size});
        formData.append('manifest', JSON.stringify(manifest));

        // Native fetch needs an async iterable. Keep the multipart upload streaming.
        const body = new PassThrough();
        formData.on('error', error => body.destroy(error));
        const finishProgress = uploadProgress(file, size);
        const unconfirmed = 'Upload could not be confirmed. Check this package and version in Developer → Layouts or run selldone deploy again with the same manifest and build.';
        let response;
        try {
            response = await fetch(Config.SELLDONE_API_UPLOAD_URL, {
                method: 'POST',
                body: formData.pipe(body),
                duplex: 'half',
                headers: {
                    'Authorization': `Bearer ${Authentication.ACCESS_TOKEN}`,
                    'Accept': 'application/json',
                    'Idempotency-Key': digest.digest('hex'),
                    'Content-Length': String(formData.getLengthSync()),
                    ...formData.getHeaders()
                }
            });
        } catch {
            throw new Error(unconfirmed);
        } finally {
            finishProgress?.();
            file.destroy();
            body.destroy();
        }

        const data = await response.json().catch(() => null);
        if (!data && response.ok) throw new Error(unconfirmed);
        if (!response.ok || !data?.success || data.error) {
            const details = response.status === 422 ? Object.values(data?.errors || data || {}).find(Array.isArray)?.[0] : null;
            throw new Error(data?.error_msg || details || data?.message || `Upload failed (HTTP ${response.status}).`);
        }

        const id = data.deploy?.layout_id || data.layout?.id;
        success('Upload accepted');
        field('Package', manifest.package);
        field('Version', manifest.version);
        info('Wait for Ready, then select this version in your shop.');
        link(`${Config.SELLDONE_SERVICE_URL}/developer/layouts${id ? '/' + id : ''}`);
    }
}
