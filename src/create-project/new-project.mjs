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

import {failure, info, question, success} from '../console/console-extend.mjs';
import {execSync} from 'child_process';
import {existsSync} from 'fs';
import {readFile, readdir, stat, writeFile} from 'fs/promises';
import inquirer from 'inquirer';
import Config from "../config.mjs";
import Manifest from "../manifest.mjs";
import {Package} from "../package.mjs";
import os from 'os';

// Function to check if directory is empty
async function isDirectoryEmpty(directory) {
    const files = await readdir(directory);
    return files.length === 0;
}

// Function to update manifest.json
async function updateManifest(packageName, name) {

    // Read the file
    const manifest = Manifest.ReadManifestFile();

    manifest.package = packageName ? packageName : manifest.package;
    manifest.name = name ? name : manifest.name;
    manifest.version = "0.0.1";


    await writeFile(Config.MANIFEST_PATH, JSON.stringify(manifest, null, 2));
}

// Only adapt the stock Vite template in a newly cloned project.
export async function configureStorefrontBuild() {
    const path = 'vite.config.ts';
    if (!existsSync(path)) return;
    const source = await readFile(path, 'utf8');
    if (!source.includes('const VERSION_DIR = manifest.version;') || !source.includes('base: baseURL,')) return;

    const config = source.replace('const VERSION_DIR = manifest.version;', 'const VERSION_DIR = "app";')
        .replace('base: baseURL,', 'base: IS_PRODUCTION ? "./" : baseURL,');
    await writeFile(path, config);
}

// Main function
export async function run() {
    if (await checkIfFolderExists('storefront')) {
        failure('The storefront folder already exists.', 'Choose another directory or open the existing project.');
        process.exitCode = 1;
        return;
    }

    info('Creating a storefront project...');

    const yarn_npm = await Package.GetPackageManager()

    if (!isGhInstalled()) {
        installGh();
    }
    if (!isGhLoggedIn()) {
        ghLogin();
    } else {
        success('Signed in to GitHub CLI.');
    }

    // Clone the repository and install dependencies
    execSync('gh repo clone selldone/storefront', {stdio: 'inherit'});
    // Change directory to 'storefront'
    process.chdir('./storefront');
    execSync(`${yarn_npm} install`, {stdio: 'inherit'});
    execSync(`${yarn_npm} run setup`, {stdio: 'inherit'});

    await configureStorefrontBuild();

    info('Use 12 to 64 lowercase letters, digits or hyphens for the package ID.');
    info('Keep this ID for future versions.');
    const answers = await inquirer.prompt([
        {
            type: 'input',
            name: 'package',
            prefix: question,
            message: 'Package ID',
            validate: Manifest.validatePackage
        },
        {
            type: 'input',
            name: 'name',
            prefix: question,
            message: 'Layout name',
            validate: function (value) {
                if (value.length < 8 || value.length > 255) {
                    return 'The name must be between 8 and 255 characters.';
                } else {
                    return true;
                }
            }
        }
    ]);

    // Update manifest.json
    await updateManifest(answers.package, answers.name);

    success('Storefront project created.');
    info(`Run cd storefront, then ${yarn_npm} run serve to preview it.`);

}


// Function to check if 'gh' is installed
function isGhInstalled() {
    try {
        execSync('gh --version', {stdio: 'ignore'});
        return true;
    } catch (error) {
        return false;
    }
}

// Function to install 'gh'
function installGh() {
    // For Unix-based systems (Linux, macOS)
    // This will vary based on the OS and might require different commands
    const platform = os.platform();
    info(`Installing GitHub CLI for ${platform}...`);

    try {
        if (platform === 'linux') {
            // For Linux: This example uses apt-get, may vary based on the distro
            execSync('sudo apt-get update && sudo apt-get install gh', {stdio: 'inherit'});
        } else if (platform === 'darwin') {
            // For macOS
            execSync('brew install gh', {stdio: 'inherit'});
        } else if (platform === 'win32') {
            // For Windows: This uses winget, Windows' package manager
            execSync('winget install --id GitHub.cli -e --source winget', {stdio: 'inherit'});
        } else {
            failure('Automatic GitHub CLI installation is unavailable on this platform.');
            process.exit(1);
        }

        info('Open a new terminal and run selldone again.');;
        process.exit(0);
    } catch (error) {
        failure('Could not install GitHub CLI.', error.message);
        process.exit(1);
    }
}


// Function to check if the user is logged in to GitHub CLI
function isGhLoggedIn() {
    try {
        // The command 'gh auth status' returns a non-zero exit code if not logged in
        execSync('gh auth status', {stdio: 'pipe'});
        return true;
    } catch {
        return false;
    }
}

// Function to trigger GitHub CLI login process
function ghLogin() {
    info('Sign in to GitHub CLI.');
    execSync('gh auth login', {stdio: 'inherit'});
}


async function checkIfFolderExists(folderPath) {
    try {
        const stats = await stat(folderPath);
        return stats.isDirectory();
    } catch (error) {
        if (error.code === 'ENOENT') {
            // The folder does not exist
            return false;
        }
        // Other errors (e.g., permission issues)
        throw error;
    }
}
