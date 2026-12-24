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

        /** Adds one that queues a LOG message. `schedule`, `content`. */
        async addMessageSchedule(...args) {
            const params = parseDslArgs(args, { schedule: alias(), content: required() });
            await driver.startAdding();
            await driver.fillInMessageAndAdd({
                name: world.nameSchedule(params.schedule), type: 'LOG', content: params.content, cron: YEARLY,
            });
            await driver.wasAdded();
        },

        /** Tries to add one that calls an address the service doesn't allow. `url`, `reason` (how it starts). */
        async checkCallIsRejected(...args) {
            const params = parseDslArgs(args, { url: required(), reason: required() });
            await driver.startAdding();
            await driver.fillInCallAndAdd({ name: world.nameSchedule('rejected'), url: params.url, cron: YEARLY });
            await driver.rejectsCallBecause(params.reason);
        },

        /** Its Edit dialog shows the message it queues. `schedule`, `content`. */
        async checkOpensWithMessage(...args) {
            const params = parseDslArgs(args, { schedule: alias(), content: required() });
            await driver.opensWithMessage(world.scheduleNamed(params.schedule), params.content);
        },

        /** Adds one that runs after another. `schedule`, `action`, `after` (the other's alias). */
        async addFollower(...args) {
            const params = parseDslArgs(args, { schedule: alias(), action: action(), after: alias() });
            await driver.startAdding();
            await driver.fillInFollowerAndAdd({
                name: world.nameSchedule(params.schedule), action: params.action, leader: world.scheduleNamed(params.after),
            });
            await driver.wasAdded();
        },

        /** `schedule`, `after`. */
        async checkFollowerListed(...args) {
            const params = parseDslArgs(args, { schedule: alias(), after: alias() });
            await driver.listsAsAfter(world.scheduleNamed(params.schedule), world.scheduleNamed(params.after));
        },

        /** Stops the run under way. `schedule`. */
        async stopSchedule(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.stop(world.scheduleNamed(schedule));
        },

        /** Adds one through the plain choices. `schedule`, `action`, `days` such as Sat, Sun, `time` such as 9:30 PM. */
        async addWeekly(...args) {
            const params = parseDslArgs(args, {
                schedule: alias(), action: action(), days: required().multiple({ separator: ',' }), time: required(),
            });
            await driver.startAdding();
            await driver.fillInWeeklyAndAdd({
                name: world.nameSchedule(params.schedule), action: params.action, days: params.days, time: params.time,
            });
            await driver.wasAdded();
        },

        /** Its Edit dialog shows the same choices. `schedule`, `days`, `time`. */
        async checkOpensAsWeekly(...args) {
            const params = parseDslArgs(args, { schedule: alias(), days: required().multiple({ separator: ',' }), time: required() });
            await driver.opensAsWeekly(world.scheduleNamed(params.schedule), params.days, params.time);
        },

        /** A cron the service would refuse: the Add dialog says why, and can't add it. `cron`, `reason`. */
        async checkCronIsRejected(...args) {
            const params = parseDslArgs(args, { cron: required(), reason: required() });
            await driver.startAdding();
            await driver.typeCron(params.cron);
            await driver.rejectsCronBecause(params.reason);
            await driver.cannotAdd();
        },

        /** Adds one that runs once, next month. `schedule`, `action`, `day-next-month`, `time` such as 9:30 AM. */
        async addOneOff(...args) {
            const params = parseDslArgs(args, {
                schedule: alias(), action: action(), 'day-next-month': required().asInteger(), time: required(),
            });
            await driver.startAdding();
            await driver.fillInOneOffAndAdd({
                name: world.nameSchedule(params.schedule), action: params.action, day: params['day-next-month'], time: params.time,
            });
            await driver.wasAdded();
        },

        /** As `addOneOff`. */
        async checkOneOffListed(...args) {
            const params = parseDslArgs(args, {
                schedule: alias(), 'day-next-month': required().asInteger(), time: required(),
            });
            await driver.listsOneOff(world.scheduleNamed(params.schedule), params['day-next-month'], params.time);
        },

        /** The Add dialog lists the next five runs of a cron, each at `time`. `cron`, `time`. */
        async checkNextRunsPreviewed(...args) {
            const params = parseDslArgs(args, { cron: required(), time: required() });
            await driver.startAdding();
            await driver.typeCron(params.cron);
            await driver.previewsFiveRunsAt(params.time);
        },

        /** Adds a copy, changing only its name. `schedule`, `copy` (its alias). */
        async duplicateSchedule(...args) {
            const params = parseDslArgs(args, { schedule: alias(), copy: alias() });
            await driver.duplicate(world.scheduleNamed(params.schedule), world.nameSchedule(params.copy));
            await driver.wasAdded();
        },

        /** Pauses every schedule on the service. Only in a test tagged @alone. No parameters. */
        async pauseEverything(...args) {
            parseDslArgs(args, {});
            world.resumeEverythingAtCleanup();
            await driver.pauseAll();
        },

        /** No parameters. */
        async resumeEverything(...args) {
            parseDslArgs(args, {});
            await driver.resumeAll();
        },

        /** Its own state is as it was, but nothing is planned. `schedule`. */
        async checkHeldBack(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.holdsBack(world.scheduleNamed(schedule));
        },

        /** Shown as done by itself, once it has run. `schedule`. */
        async checkBecomesDone(...args) {
            const { schedule } = parseDslArgs(args, { schedule: alias() });
            await driver.comesToBeDone(world.scheduleNamed(schedule));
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
            await driver.explains(name, `Duplicate ${name}`, 'Duplicate');
            await driver.explains(name, `Delete ${name}`, 'Delete');
        },

        /** `schedule`, `state`. */
        async checkState(...args) {
            const params = parseDslArgs(args, { schedule: alias(), state: required().allowedValues('active', 'paused') });
            await driver.stateIs(world.scheduleNamed(params.schedule), capitalised(params.state));
        },

        /** Shown at the page's next refresh, if not before. `schedule`, `result`. */
        async checkLastRun(...args) {
            const params = parseDslArgs(args, { schedule: alias(), result: result() });
            await driver.lastRunIs(world.scheduleNamed(params.schedule), capitalised(params.result));
        },
    };
}
