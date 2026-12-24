import { randomBytes } from 'node:crypto';

import { createDrivers } from './drivers/drivers';
import { deleteTasksNamed, dropMessages, FIXTURE_PREFIX, resumeEverything } from './support/residue';

/**
 * What a spec has named so far, plus the drivers for this test.
 *
 * Page objects are stateless; anything named on one page and checked on another lives here. A
 * spec's `schedule: nightly` is really `ui-nightly-<8 hex>`, unique to the test. It's registered
 * before anything is made, so a step that fails half way is still cleaned up.
 */
export function createWorld(page) {
    const schedules = new Map();
    const messages = new Map();
    let mayBePaused = false;
    const unique = alias => `${FIXTURE_PREFIX}${alias}-${randomBytes(4).toString('hex')}`;

    const named = (kind, map, alias, howTo) => {
        if (!map.has(alias)) {
            throw new Error(`no ${kind} called "${alias}" in this test -- ${howTo} first`);
        }
        return map.get(alias);
    };

    return {
        drivers: createDrivers(page),

        /** Names a new schedule, and returns its real name. */
        nameSchedule(alias) {
            schedules.set(alias, unique(alias));
            return schedules.get(alias);
        },

        scheduleNamed: alias => named('schedule', schedules, alias, 'add one with schedulesPage or clockwork'),

        /** Real content for a message: the words given, and an ending that tells it from any other. */
        contentFor: (alias, words) => `${words} ${unique(alias)}`,

        nameMessage(alias, message) {
            messages.set(alias, message);
        },

        messageNamed: alias => named('message', messages, alias, 'send one with queuePage or clockwork'),

        /** Before the schedules or the queue are paused, so that it's resumed however the test ends. */
        resumeEverythingAtCleanup() {
            mayBePaused = true;
        },

        async cleanup() {
            if (mayBePaused) {
                mayBePaused = false;
                await resumeEverything();
            }
            const names = new Set(schedules.values());
            const messageIds = [...messages.values()].map(({ messageId }) => messageId);
            schedules.clear();
            messages.clear();
            await dropMessages(messageIds);
            if (names.size > 0) {
                await deleteTasksNamed(names);
            }
        },
    };
}
