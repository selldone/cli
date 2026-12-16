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

import inquirer from 'inquirer';
import {question} from './console/console-extend.mjs';

export class Package {
    // ━━━━━━━━━━━━━━━━━━━━━━ Detect yarn / npm ━━━━━━━━━━━━━━━━━━━━━━
    static SCRIPT_AGENT = null;

    static async GetPackageManager() {
        if (this.SCRIPT_AGENT) return this.SCRIPT_AGENT;
        return this.SCRIPT_AGENT = await this.getPackageManagerAsync();
    }

    static async getPackageManagerAsync() {
        const agent = process.env.npm_config_user_agent;
        if (agent?.startsWith('yarn')) return 'yarn';
        if (agent?.startsWith('npm')) return 'npm';

        const {packageManager} = await inquirer.prompt([{
            type: 'list',
            name: 'packageManager',
            prefix: question,
            message: 'Package manager',
            choices: ['npm', 'yarn'],
            default: 'yarn'
        }]);
        return packageManager;
    }
}
