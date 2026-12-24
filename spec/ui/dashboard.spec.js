import { test } from '../helpers/ui/ui-test';

test('opens on the dashboard, with the queue counted and the totals', async ({ dashboardPage }) => {
    await dashboardPage.openTheApp();

    await dashboardPage.checkIsShown();
    await dashboardPage.checkQueueCounted();
    await dashboardPage.checkTotalsShown();
    await dashboardPage.checkMascotShown();
});

test('shows what runs next and what failed lately', async ({ dashboardPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: soon', 'action: LOG_HEARTBEAT', 'cron: * * * * *');
    await clockwork.hasRunSchedule('schedule: broken', 'action: TEST_FAIL');
    await dashboardPage.open();

    await dashboardPage.checkNextRunListed('schedule: soon');
    await dashboardPage.checkFailureListed('schedule: broken');
});

test('reaches every page from the drawer', async ({ dashboardPage, schedulesPage, runsPage, queuePage }) => {
    await dashboardPage.open();

    await schedulesPage.openFromTheDrawer();
    await schedulesPage.checkIsShown();
    await runsPage.openFromTheDrawer();
    await runsPage.checkIsShown();
    await queuePage.openFromTheDrawer();
    await queuePage.checkIsShown();
    await dashboardPage.openFromTheDrawer();
    await dashboardPage.checkIsShown();
});

test('says so when there is no such page', async ({ unknownPage }) => {
    await unknownPage.open('path: dashboard/no-such-page');
    await unknownPage.checkIsShownAt('path: dashboard/no-such-page');

    await unknownPage.open('path: no-such-page');
    await unknownPage.checkIsShownAt('path: no-such-page');
});
