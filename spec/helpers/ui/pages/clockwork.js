import { optional, parseDslArgs, required } from '@feral-auth/ts-simple-dsl';

import { action, alias, cron, YEARLY } from '../params';

/** Not a page: arranges what a test isn't about, straight through the service. */
export function createClockwork(world, driver) {
    const scheduleIn = args => {
        const params = parseDslArgs(args, {
            schedule: alias(), action: action(), cron: cron(), 'timeout-seconds': optional().asInteger(),
        });
        return {
            name: world.nameSchedule(params.schedule), action: params.action, cron: params.cron ?? YEARLY,
            timeoutSeconds: params['timeout-seconds'],
        };
    };
    const messageIn = args => {
        const params = parseDslArgs(args, { message: alias(), content: required() });
        return [params.message, { type: 'LOG', content: world.contentFor(params.message, params.content) }];
    };

    return {
        /** `schedule`, `action`, `cron` (left out, once a year), and optionally `timeout-seconds`. */
        async hasSchedule(...args) {
            await driver.hasSchedule(scheduleIn(args));
        },

        /** A schedule that has been run by hand, and finished. As `hasSchedule`. */
        async hasRunSchedule(...args) {
            await driver.hasRun(scheduleIn(args));
        },

        /** One that runs once, a few seconds from now. `schedule`, `action`. */
        async hasOneOffDueSoon(...args) {
            const params = parseDslArgs(args, { schedule: alias(), action: action() });
            await driver.hasOneOffDueSoon({ name: world.nameSchedule(params.schedule), action: params.action });
        },

        /** `message`, `content`: the suite adds a unique ending to it. */
        async hasProcessedMessage(...args) {
            const [name, message] = messageIn(args);
            world.nameMessage(name, await driver.processes(message));
        },

        /** A message that will wait for a few seconds, so check it at once. As `hasProcessedMessage`. */
        async hasMessageWaiting(...args) {
            const [name, message] = messageIn(args);
            world.nameMessage(name, await driver.leavesWaiting(message));
        },
    };
}
