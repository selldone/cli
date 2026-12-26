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

import {Server} from "./server.mjs";
import Config from "./config.mjs";

export class Api {
    static async checkVersion(packageName, version) {
        const data = await Server.PostRequest(Config.SELLDONE_API_CHECK_VERSION_URL, {package: packageName, version});
        if (data?.error && data.code === 19014 && data.can_retry === true && data.layout?.package === packageName) {
            return {retry: true};
        }
        if (!data?.success || data.error) {
            throw new Error(data?.error_msg || data?.message || 'Could not verify the layout version.');
        }
        return {retry: false};
    }
}
