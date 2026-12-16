#!/usr/bin/env node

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


import {createRequire} from 'module';
import yargs from 'yargs';
import {hideBin} from 'yargs/helpers';
import Config from './src/config.mjs';
import {Authentication} from './src/authentication.mjs';
import {ApiLayoutsList} from './src/apis/api-layouts-list.mjs';
import {choice, failure, header, info, interactive, question, success} from './src/console/console-extend.mjs';

// Inquirer's color detection runs at import time and older versions ignore NO_COLOR.
if (process.env.NO_COLOR || !interactive) process.env.FORCE_COLOR = '0';
const version = createRequire(import.meta.url)('./package.json').version;

const COMMAND_DEPLOY = 'deploy';
const COMMAND_LOGIN = 'login';
const COMMAND_LOGOUT = 'logout';
const COMMAND_SHOW_LAYOUTS = 'show:layouts';
const COMMAND_EXIT = 'exit';
const COMMAND_CREATE_NEW_PROJECT = 'project:new';

async function promptForCommand() {
    const {default: inquirer} = await import('inquirer');
    const signedIn = Authentication.getAccessToken();
    const {command} = await inquirer.prompt([{
        type: 'list',
        name: 'command',
        prefix: question,
        message: 'Choose an action',
        choices: [
            choice(COMMAND_CREATE_NEW_PROJECT, '+', 'New project', 'Start from the Storefront template'),
            choice(COMMAND_DEPLOY, '↑', 'Deploy', 'Build and upload a layout'),
            ...(signedIn ? [
                choice(COMMAND_SHOW_LAYOUTS, '≡', 'Layouts', 'View versions and capacity'),
                choice(COMMAND_LOGOUT, '←', 'Sign out', 'Remove the saved login')
            ] : [
                choice(COMMAND_LOGIN, '→', 'Sign in', 'Connect your Selldone account')
            ]),
            choice(COMMAND_EXIT, '×', 'Exit')
        ],
        default: COMMAND_DEPLOY
    }]);
    return command;
}

async function runCommand(command) {
    switch (command) {
        case COMMAND_CREATE_NEW_PROJECT:
            return (await import('./src/create-project/new-project.mjs')).run();
        case COMMAND_DEPLOY:
            return (await import('./deploy.mjs')).default();
        case COMMAND_LOGOUT:
            Authentication.logout();
            success('Signed out on this device.');
            break;
        case COMMAND_LOGIN:
            Authentication.auth(() => success(`Signed in as ${Authentication.USER.name}.`));
            break;
        case COMMAND_SHOW_LAYOUTS:
            return ApiLayoutsList.getLayoutsList();
        case COMMAND_EXIT:
            break;
    }
}

const cli = yargs(hideBin(process.argv))
    .scriptName('selldone')
    .usage('Selldone Storefront CLI\n\n  selldone          Open the interactive menu')
    .version(version)
    .command(COMMAND_DEPLOY, 'Build and upload a storefront layout.')
    .boolean('debug')
    .strictCommands();

const argv = cli.parse();
if (argv.debug) {
    Config.InitDebugMode();
    info(`Local debug mode, using ${Config.MANIFEST_PATH}`);
}

if (!argv._.length && (!process.stdin.isTTY || !process.stdout.isTTY)) {
    cli.showHelp('log');
} else {
    header(version);
    try {
        await runCommand(argv._[0] || await promptForCommand());
    } catch (error) {
        failure('Could not complete the action.', error?.message);
        process.exitCode = 1;
    }
}
