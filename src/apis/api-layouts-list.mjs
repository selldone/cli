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

import Config from "../config.mjs";
import {Server} from "../server.mjs";
import {failure, field, info, link, success} from '../console/console-extend.mjs';

function date(value) {
    if (!value) return null;
    const time = new Date(value);
    return Number.isNaN(time.getTime()) ? null : time.toLocaleString();
}

export class ApiLayoutsList {
    static async getLayoutsList() {
        info('Loading your layouts...');
        try {
            const data = await Server.GetRequest(Config.SELLDONE_API_GET_LAYOUTS_URL);
            if (data.error || !Array.isArray(data.layouts)) {
                throw new Error(data.error_msg || 'Unexpected layout response.');
            }

            const count = data.layouts_count ?? data.layouts.length;
            success(`${count} ${count === 1 ? 'layout' : 'layouts'}`);
            if (Number.isInteger(data.layout_limit)) {
                field('Capacity', `${count} of ${data.layout_limit} used`);
            }
            if (!data.layouts.length && data.layout_limit !== 0) {
                info('Choose New project to create your first layout.');
            }

            for (const layout of data.layouts) {
                console.log('');
                info(layout.name);
                field('Package', layout.package);
                field('Stable', layout.version_stable);
                field('Beta', layout.version_beta);
                field('Created', date(layout.created_at));
                field('Verified', date(layout.verified_at));
                if (layout.penalty_at) field('Penalty', date(layout.penalty_at));
            }
            link(`${Config.SELLDONE_SERVICE_URL}/developer/layouts`);
        } catch (error) {
            failure('Could not load layouts.', error?.error_msg || error?.message);
            process.exitCode = 1;
        }
    }
}
