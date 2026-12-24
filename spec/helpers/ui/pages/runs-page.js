import { optional, parseDslArgs, required } from '@feral-auth/ts-simple-dsl';

import { alias, result } from '../params';
import { routedPageSteps } from './routed-page';

const capitalised = text => text[0].toUpperCase() + text.slice(1);

export function createRunsPage(world, driver) {
    return {
        ...routedPageSteps(driver),

        /**
         * `schedule`, `result`, and optionally `started` (by hand, unless it says after another), and the
         * `error` or the `output` shown.
         */
        async checkRunListed(...args) {
            const params = parseDslArgs(args, {
                schedule: alias(), result: result(), started: optional().allowedValues('by hand', 'after another'), error: optional(),
                output: optional(),
            });
            const name = world.scheduleNamed(params.schedule);
            await driver.lists(name, capitalised(params.result), capitalised(params.started ?? 'by hand'));
            if (params.error) {
                await driver.givesTheReason(name, params.error);
            }
            if (params.output) {
                await driver.saysWhatItDid(name, params.output);
            }
        },

        /** `schedule`. */
        async showSchedule(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.filterBySchedule(world.scheduleNamed(schedule));
        },

        /** `result`: succeeded, failed or all. */
        async showResult(...args) {
            const params = parseDslArgs(args, { result: required().allowedValues('all', 'succeeded', 'failed') });
            await driver.filterByResult(capitalised(params.result));
        },

        /** After a filter, once `checkRunListed` has seen what it keeps. `schedule`. */
        async checkRunNotListed(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.leavesOut(world.scheduleNamed(schedule));
        },
    };
}
