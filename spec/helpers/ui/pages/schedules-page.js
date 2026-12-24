import { parseDslArgs, required } from '@feral-auth/ts-simple-dsl';

import { action, alias, cron, result, YEARLY } from '../params';
import { routedPageSteps } from './routed-page';

const capitalised = text => text[0].toUpperCase() + text.slice(1);

export function createSchedulesPage(world, driver) {
    return {
        ...routedPageSteps(driver),

        /** Adds a schedule through the dialog. `schedule`, `action`, `cron` (left out, once a year). */
        async addSchedule(...args) {
            const params = parseDslArgs(args, { schedule: alias(), action: action(), cron: cron() });
            await driver.startAdding();
            await driver.fillInAndAdd({
                name: world.nameSchedule(params.schedule), action: params.action, cron: params.cron ?? YEARLY,
            });
            await driver.wasAdded();
        },

        /** The service refuses the schedule, and the dialog stays open and says why. `cron`, `reason`. */
        async checkAddIsRejected(...args) {
            const params = parseDslArgs(args, { cron: required(), reason: required() });
            await driver.startAdding();
            await driver.fillInAndAdd({ name: world.nameSchedule('refused'), action: 'LOG_HEARTBEAT', cron: params.cron });
            await driver.addWasRefusedBecause(params.reason);
        },

        /** What the Add dialog says as a cron is typed. `cron`, `description`. */
        async checkCronDescribed(...args) {
            const params = parseDslArgs(args, { cron: required(), description: required() });
            await driver.startAdding();
            await driver.typeCron(params.cron);
            await driver.describesCronAs(params.description);
            await driver.cannotAdd();
        },

        /** Changes a schedule's name and cron. `schedule`, `new-name` (its alias from then on), `cron`. */
        async editSchedule(...args) {
            const params = parseDslArgs(args, { schedule: alias(), 'new-name': alias(), cron: required() });
            const name = world.scheduleNamed(params.schedule);
            await driver.rename(name, world.nameSchedule(params['new-name']), params.cron);
        },

        /** Deletes it, through the question asked first. `schedule`. */
        async deleteSchedule(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.deleteSchedule(world.scheduleNamed(schedule));
        },

        /** `schedule`. */
        async pauseSchedule(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.pause(world.scheduleNamed(schedule));
        },

        /** `schedule`. */
        async resumeSchedule(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.resume(world.scheduleNamed(schedule));
        },

        /** Runs it now. `schedule`. */
        async runSchedule(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.run(world.scheduleNamed(schedule));
        },

        /** `schedule`, and optionally `cron`. */
        async checkScheduleListed(...args) {
            const params = parseDslArgs(args, { schedule: alias(), cron: cron() });
            const name = world.scheduleNamed(params.schedule);
            await driver.lists(name);
            if (params.cron) {
                await driver.listsWithCron(name, params.cron);
            }
        },

        /** Listed at the page's next refresh. `schedule`. */
        async checkScheduleAppearsByItself(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.comesToList(world.scheduleNamed(schedule));
        },

        /** Only after a step that removed or renamed it. `schedule`. */
        async checkScheduleNoLongerListed(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.noLongerLists(world.scheduleNamed(schedule));
        },

        /** Each action of an active schedule has a tooltip. `schedule`. */
        async checkActionsExplained(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            const name = world.scheduleNamed(schedule);
            await driver.explains(name, `Run ${name} now`, 'Run now');
            await driver.explains(name, `Pause ${name}`, 'Pause');
            await driver.explains(name, `Edit ${name}`, 'Edit');
            await driver.explains(name, `Delete ${name}`, 'Delete');
        },

        /** `schedule`, `state`. */
        async checkState(...args) {
            const params = parseDslArgs(args, { schedule: alias(), state: required().allowedValues('active', 'paused') });
            await driver.stateIs(world.scheduleNamed(params.schedule), capitalised(params.state));
        },

        /** `schedule`, `result`. */
        async checkLastRun(...args) {
            const params = parseDslArgs(args, { schedule: alias(), result: result() });
            await driver.lastRunIs(world.scheduleNamed(params.schedule), capitalised(params.result));
        },
    };
}
