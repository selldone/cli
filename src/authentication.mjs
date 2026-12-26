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

import path from "path";
import os from "os";
import fs from "fs";
import open from "open";
import express from "express";
import crypto from "crypto";
import Config from "./config.mjs";
import {Server} from "./server.mjs";
import {failure, info, interactive, question, success} from './console/console-extend.mjs';
import {Html} from "./html/Html.mjs";


// ━━━━━━━━━━━━━━━━━━━━━━ Keep access token ━━━━━━━━━━━━━━━━━━━━━━

const secureDirectoryPath = path.join(os.homedir(), '.selldone-dev'); // Example: /home/user/.selldone-dev


// Ensure the directory exists and has appropriate permissions
if (!fs.existsSync(secureDirectoryPath)) {
    fs.mkdirSync(secureDirectoryPath, {mode: 0o700}); // Only the owner can access
}

function GetTokenFilePath() {
    const tokenFileName = '.persist' + (Config.DEBUG_MODE ? '-debug' : '');
    return path.join(secureDirectoryPath, tokenFileName);
}

/**
 * Generate a random string for use in the OAuth2 PKCE flow.
 * @return {string}
 */
function generateCodeVerifier() {
    const randomBuffer = crypto.randomBytes(48);
    return randomBuffer.toString('base64')
        .replace(/\+/g, '-') // Replace + with -
        .replace(/\//g, '_') // Replace / with _
        .replace(/=/g, '')  // Remove = as it's not URL safe
        .slice(0, 64);      // Trim to 64 characters
}


const app = express();
const state = generateCodeVerifier();


export class Authentication {

    static ACCESS_TOKEN = null;
    static USER = null;


    /**
     * Save access token.
     * @param {string|null} token
     */
    static setAccessToken(token) {
        if (!token) token = '';
        this.ACCESS_TOKEN = token;
        fs.writeFileSync(GetTokenFilePath(), token, {encoding: 'utf8', mode: 0o600});
    }

    /**
     * Get access token.
     * @return {null|string}
     */
    static getAccessToken() {

        if (fs.existsSync(GetTokenFilePath())) {
            return this.ACCESS_TOKEN = fs.readFileSync(GetTokenFilePath(), 'utf8');
        }
        return null;
    }


// ━━━━━━━━━━━━━━━━━━━━━━ Authentication ━━━━━━━━━━━━━━━━━━━━━━

    /**
     * Start OAuth2 Authentication Process
     */
    static auth(callback) {
        if (!process.stdin.isTTY || !process.stdout.isTTY) {
            failure('Sign-in required.', 'Run selldone deploy in an interactive terminal.');
            process.exitCode = 1;
            return;
        }

        // Step 1: Start OAuth2 Authentication Process
        info('Sign in to Selldone in your browser.');


        // Start a server to listen for the OAuth callback
        app.get('/callback', async (req, res) => {

            server.close();


            const code = req.query.code;

            if (code) {
                try {
                    const response = await fetch(`${Config.SELLDONE_SERVICE_URL}/oauth/token`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json',
                        },
                        body: JSON.stringify({
                            grant_type: 'authorization_code',
                            client_id: Config.CLIENT_ID,
                            redirect_uri: Config.REDIRECT_URI,
                            code: code,
                            // Include the code_verifier if PKCE was used in the authorization request
                            code_verifier: state // We use state as code verified
                        }),
                    });

                    const data = await response.json();

                    if (data.access_token) {

                        // Temporary set access token (Used in 2FA check)
                        this.ACCESS_TOKEN = data.access_token;


                        await Authentication.check2FAStatus(async () => {
                            res.send( Html.HtmlOut('Authentication successful, you can close this window.','#009688'));

                            Authentication.setAccessToken(data.access_token)
                            if (callback)
                                await callback()
                        }, true);
                        if (!res.headersSent) res.send(Html.HtmlOut('Sign-in did not finish. Check your terminal.', '#D32F2F'));
                    } else {
                        failure('Sign-in failed.', 'Run selldone and choose Sign in to try again.');
                        res.send( Html.HtmlOut('Sign-in failed. Check your terminal.','#D32F2F'));
                        process.exitCode = 1;

                    }
                } catch {
                    failure('Sign-in failed.', 'Check your connection and try again.');
                    if (!res.headersSent) res.send(Html.HtmlOut('Sign-in failed. Check your terminal.', '#D32F2F'));
                    process.exitCode = 1;
                }
            } else {
                failure('Sign-in cancelled. No authorization code received.');
                res.send( Html.HtmlOut('Authentication failed - no code received.','#D32F2F'));
                process.exitCode = 1;
            }
        });

        const server = app.listen(Config.LOCAL_AUTH_SERVER_PORT, () => {
            // Open the Selldone login page [redirect back to http://localhost:3777/callback]
            open(`${Config.SELLDONE_SERVICE_URL}/developers/login?state=${state}`);
        });

    }


    /**
     * Check 2FA status.
     * @return {Promise<void>}
     */

    static async check2FAStatus(callback, signingIn = false) {
        info('Checking sign-in...');
        this.USER = null;

        let data;
        try {
            data = await Server.GetRequest(Config.SELLDONE_2FA_CHECK_URL);
        } catch (error) {
            if (error?.httpStatus === 401 && !signingIn) {
                this.logout();
                return this.auth(callback);
            }
            failure('Could not verify sign-in.', 'Check your connection and try again.');
            process.exitCode = 1;
            return;
        }

        if (data?.has_2fa === true && !data.error && !data.user) return this.verify2FACode(callback);
        if (data?.error || !data?.user || typeof data.user !== 'object' || Array.isArray(data.user)) {
            failure('Unexpected sign-in response.', 'Try again.');
            process.exitCode = 1;
            return;
        }
        this.USER = data.user;
        if (callback) await callback();
    }

    /**
     * Verify 2FA code.
     * @return {Promise<void>}
     */
    static async verify2FACode(callback) {
        if (!process.stdin.isTTY || !process.stdout.isTTY) {
            failure('Two-factor authentication required.', 'Run selldone deploy in an interactive terminal.');
            process.exitCode = 1;
            return;
        }
        const {default: inquirer} = await import('inquirer');
        const {code} = await inquirer.prompt([{
            type: 'password',
            name: 'code',
            prefix: question,
            mask: interactive ? '•' : '*',
            message: 'Verification code',
            validate: value => /^\d{6}$/.test(value) || 'Enter all six digits.'
        }]);

        const response = await fetch(Config.SELLDONE_2FA_VERIFY_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${Authentication.ACCESS_TOKEN}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({code})
        });
        const data = await response.json();
        if (!response.ok || !data.success || !data.user) {
            failure('Verification failed.', 'Check your code and sign in again.');
            process.exitCode = 1;
            return;
        }
        success('Identity verified.');
        Authentication.USER = data.user;
        if (callback) await callback();
    }

    /**
     * Logout user.
     * @return {boolean}
     */
    static logout() {
        this.USER = null;
        Authentication.setAccessToken(null);
        return true;
    }
}
