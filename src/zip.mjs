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

import fs from "fs";
import yazl from "yazl";
import {Upload} from "./upload.mjs";
import Config from "./config.mjs";

import {sizeLabel, step, success} from './console/console-extend.mjs';
import {pipeline} from 'node:stream/promises';

function collectFiles(directory) {
    const files = [];
    for (const entry of fs.readdirSync(directory, {withFileTypes: true})) {
        const path = `${directory}/${entry.name}`;
        if (entry.isSymbolicLink() || entry.name.startsWith('.') || /[\\\x00-\x20\x7f:?#%<>"']/.test(entry.name)) {
            throw new Error(`Invalid layout entry: ${path}`);
        }
        if (entry.isDirectory()) {
            files.push(...collectFiles(path));
        } else if (entry.isFile()) {
            files.push(path);
        } else {
            throw new Error(`Expected a regular file: ${path}`);
        }
    }
    return files;
}

export default class Zip {
    static async makeZipFile(manifest) {
        step(3, 'Package files');
        const files = fs.existsSync('dist/app') && fs.lstatSync('dist').isDirectory() && fs.lstatSync('dist/app').isDirectory()
            ? collectFiles('dist/app') : [];
        if (!files.includes('dist/app/shop.js') || !fs.statSync('dist/app/shop.js').size) {
            throw new Error('Expected dist/app/shop.js. Set the production output folder to app and use a relative base (./).');
        }

        // Include only the app tree. Vite also generates a top-level index.html for local use.
        const archive = new yazl.ZipFile();
        archive.on('error', error => archive.outputStream.destroy(error));
        // Keep the ZIP identical across rebuilds when only file timestamps or permissions change.
        const timestamps = {mtime: new Date(2000, 0, 1), forceDosTimestamp: true};
        archive.addEmptyDirectory('app/', timestamps);
        if (!files.includes('dist/app/shop.css')) {
            archive.addBuffer(Buffer.alloc(0), 'app/shop.css', timestamps);
        }
        for (const path of files.sort()) {
            archive.addFile(path, path.slice('dist/'.length), {...timestamps, mode: 0o100644, compressionLevel: 9});
        }

        archive.end();
        const output = fs.createWriteStream(Config.BUILD_ZIP_PATH);
        await pipeline(archive.outputStream, output);
        if (output.bytesWritten > 50 * 1024 * 1024) {
            throw new Error('dist.zip exceeds the 50 MiB upload limit.');
        }
        success(`dist.zip  (${sizeLabel(output.bytesWritten)})`);
        await Upload.uploadZipFile(manifest);
    }
}
