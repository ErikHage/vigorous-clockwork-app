import { createClockworkDriver } from './clockwork-driver';
import { createDashboardPageDriver } from './dashboard-page-driver';
import { createQueuePageDriver } from './queue-page-driver';
import { createRunsPageDriver } from './runs-page-driver';
import { createSchedulesPageDriver } from './schedules-page-driver';
import { createUnknownPageDriver } from './unknown-page-driver';

/** Builds each driver once per test, over Playwright's `page`. */
export const createDrivers = page => ({
    dashboardPage: createDashboardPageDriver(page),
    schedulesPage: createSchedulesPageDriver(page),
    runsPage: createRunsPageDriver(page),
    queuePage: createQueuePageDriver(page),
    unknownPage: createUnknownPageDriver(page),
    clockwork: createClockworkDriver(),
});
