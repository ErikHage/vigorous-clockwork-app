import { optional, parseDslArgs, required } from '@feral-auth/ts-simple-dsl';

import { alias, result } from '../params';
import { routedPageSteps } from './routed-page';

const capitalised = text => text[0].toUpperCase() + text.slice(1);

export function createRunsPage(world, driver) {
    return {
        ...routedPageSteps(driver),

        /** A run started by hand. `schedule`, `result`, and optionally the `error` or the `output` shown. */
        async checkRunListed(...args) {
            const params = parseDslArgs(args, { schedule: alias(), result: result(), error: optional(), output: optional() });
            const name = world.scheduleNamed(params.schedule);
            await driver.lists(name, capitalised(params.result));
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
