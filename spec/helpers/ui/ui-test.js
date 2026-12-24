import { test as base } from '@playwright/test';

import { guardNetwork } from './support/network-guard';
import { createWorld } from './world';
import { createClockwork } from './pages/clockwork';
import { createDashboardPage } from './pages/dashboard-page';
import { createQueuePage } from './pages/queue-page';
import { createRunsPage } from './pages/runs-page';
import { createSchedulesPage } from './pages/schedules-page';
import { createUnknownPage } from './pages/unknown-page';

/** A fixture for a page object, over the driver of the same name. */
const pageFixture = (name, createPage) => async ({ world }, use) => {
    await use(createPage(world, world.drivers[name]));
};

/**
 * The one thing a spec imports: Playwright's `test`, extended with a fixture per page object, so a
 * spec asks for the pages it uses by name.
 *
 * `expect` is deliberately not exported; assertions live in the drivers.
 */
export const test = base.extend({
    // Every test's browser reaches only the local app and service; see support/network-guard.js
    context: async ({ context }, use) => {
        const guard = await guardNetwork(context);
        await use(context);
        guard.check();
    },

    // One world per test, shared by every page object in it, and cleaned up when the test ends
    world: async ({ page }, use, testInfo) => {
        // It would change what every test beside it sees
        testInfo.skip(testInfo.tags.includes('@alone') && testInfo.config.workers > 1, 'runs only with one worker');

        const world = createWorld(page);
        await use(world);
        await world.cleanup();
    },

    dashboardPage: pageFixture('dashboardPage', createDashboardPage),
    schedulesPage: pageFixture('schedulesPage', createSchedulesPage),
    runsPage: pageFixture('runsPage', createRunsPage),
    queuePage: pageFixture('queuePage', createQueuePage),
    unknownPage: pageFixture('unknownPage', createUnknownPage),

    // Not a page: arranges things through the service
    clockwork: pageFixture('clockwork', createClockwork),
});
