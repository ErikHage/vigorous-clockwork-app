import { test } from '../helpers/ui/ui-test';

test('says why a run failed', async ({ runsPage, clockwork }) => {
    await clockwork.hasRunSchedule('schedule: broken', 'action: TEST_FAIL');
    await runsPage.open();

    await runsPage.checkRunListed('schedule: broken', 'result: failed', 'error: IllegalStateException: TEST_FAIL always fails');
});

test('says what a run did', async ({ runsPage, clockwork }) => {
    await clockwork.hasRunSchedule('schedule: job', 'action: LOG_HEARTBEAT');
    await runsPage.open();

    await runsPage.checkRunListed('schedule: job', 'result: succeeded', 'output: Logged a heartbeat');
});

test('says when a run was cut off, and how far it got', async ({ runsPage, clockwork }) => {
    await clockwork.hasRunSchedule('schedule: slow', 'action: TEST_SLOW', 'timeout-seconds: 1');
    await runsPage.open();

    await runsPage.checkRunListed('schedule: slow', 'result: failed', 'error: Timed out after 1 s', 'output: Started waiting');
});

test('filters the runs by result', async ({ runsPage, clockwork }) => {
    await clockwork.hasRunSchedule('schedule: good', 'action: LOG_HEARTBEAT');
    await clockwork.hasRunSchedule('schedule: broken', 'action: TEST_FAIL');
    await runsPage.open();
    await runsPage.checkRunListed('schedule: good', 'result: succeeded');

    await runsPage.showResult('result: failed');
    await runsPage.checkRunListed('schedule: broken', 'result: failed');
    await runsPage.checkRunNotListed('schedule: good');
});

test('filters the runs by schedule', async ({ runsPage, clockwork }) => {
    await clockwork.hasRunSchedule('schedule: one', 'action: LOG_HEARTBEAT');
    await clockwork.hasRunSchedule('schedule: other', 'action: LOG_HEARTBEAT');
    await runsPage.open();
    await runsPage.checkRunListed('schedule: other', 'result: succeeded');

    await runsPage.showSchedule('schedule: one');
    await runsPage.checkRunListed('schedule: one', 'result: succeeded');
    await runsPage.checkRunNotListed('schedule: other');
});

test('keeps the runs of a schedule that was deleted', async ({ schedulesPage, runsPage, clockwork }) => {
    await clockwork.hasRunSchedule('schedule: gone', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();
    await schedulesPage.deleteSchedule('schedule: gone');

    await runsPage.openFromTheDrawer();
    await runsPage.checkRunListed('schedule: gone', 'result: succeeded');
});
