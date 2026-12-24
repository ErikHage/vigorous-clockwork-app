import { parseDslArgs } from '@feral-auth/ts-simple-dsl';

import { alias } from '../params';
import { routedPageSteps } from './routed-page';

export function createDashboardPage(world, driver) {
    return {
        ...routedPageSteps(driver),

        /** Goes to the app's own address, with no page named. No parameters. */
        async openTheApp(...args) {
            parseDslArgs(args, {});
            await driver.openTheApp();
        },

        /** `schedule`. */
        async checkNextRunListed(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.listsNextRunOf(world.scheduleNamed(schedule));
        },

        /** `schedule`. */
        async checkFailureListed(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.listsFailureOf(world.scheduleNamed(schedule));
        },

        /** How much the service has done since it started. No parameters. */
        async checkTotalsShown(...args) {
            parseDslArgs(args, {});
            await driver.showsTheTotals();
        },

        /** Its picture has loaded, not only its place. No parameters. */
        async checkMascotShown(...args) {
            parseDslArgs(args, {});
            await driver.showsTheMascot();
        },

        /** The queue's counts and its capacity, as numbers. No parameters. */
        async checkQueueCounted(...args) {
            parseDslArgs(args, {});
            await driver.showsTheCounts();
        },
    };
}
