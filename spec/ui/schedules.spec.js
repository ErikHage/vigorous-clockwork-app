import { test } from '../helpers/ui/ui-test';

test('adds a schedule', async ({ schedulesPage }) => {
    await schedulesPage.open();
    await schedulesPage.addSchedule('schedule: nightly', 'action: LOG_HEARTBEAT', 'cron: 0 2 * * *');

    await schedulesPage.checkScheduleListed('schedule: nightly', 'cron: 0 2 * * *');
    await schedulesPage.checkState('schedule: nightly', 'state: active');
});

test('adds a schedule by its days and time, without a cron', async ({ schedulesPage }) => {
    await schedulesPage.open();
    await schedulesPage.addWeekly('schedule: weekend', 'action: LOG_HEARTBEAT', 'days: Sat, Sun', 'time: 9:30 PM');

    await schedulesPage.checkScheduleListed('schedule: weekend', 'cron: 30 21 * * 0,6');
    await schedulesPage.checkOpensAsWeekly('schedule: weekend', 'days: Sat, Sun', 'time: 9:30 PM');
});

test('says what a cron means as it is typed', async ({ schedulesPage }) => {
    await schedulesPage.open();

    await schedulesPage.checkCronDescribed('cron: 0 9 13 * 5', 'description: At 09:00 AM, on day 13 of the month, or on Friday');
});

test('says why the service would refuse a cron', async ({ schedulesPage }) => {
    await schedulesPage.open();

    await schedulesPage.checkCronIsRejected('cron: 0 0 31 2 *', 'reason: cron never runs: no date');
});

test('previews the next runs of a cron as it is typed', async ({ schedulesPage }) => {
    await schedulesPage.open();

    await schedulesPage.checkNextRunsPreviewed('cron: 30 21 * * 1-5', 'time: 9:30 PM');
});

test('adds a schedule that runs once', async ({ schedulesPage }) => {
    await schedulesPage.open();
    await schedulesPage.addOneOff('schedule: once', 'action: LOG_HEARTBEAT', 'day-next-month: 15', 'time: 9:30 AM');

    await schedulesPage.checkOneOffListed('schedule: once', 'day-next-month: 15', 'time: 9:30 AM');
});

test('shows a one-off as done once it has run', async ({ schedulesPage, clockwork }) => {
    await clockwork.hasOneOffDueSoon('schedule: once', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();

    await schedulesPage.checkBecomesDone('schedule: once');
    await schedulesPage.checkLastRun('schedule: once', 'result: succeeded');
});

test('duplicates a schedule', async ({ schedulesPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: first', 'action: TEST_FAIL', 'cron: 15 4 * * *');
    await schedulesPage.open();
    await schedulesPage.duplicateSchedule('schedule: first', 'copy: second');

    await schedulesPage.checkScheduleListed('schedule: second', 'cron: 15 4 * * *');
    await schedulesPage.checkScheduleListed('schedule: first', 'cron: 15 4 * * *');
});

test('pauses everything and resumes it', { tag: '@alone' }, async ({ schedulesPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: job', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();

    await schedulesPage.pauseEverything();
    await schedulesPage.checkHeldBack('schedule: job');

    await schedulesPage.resumeEverything();
    await schedulesPage.checkState('schedule: job', 'state: active');
});

test('edits a schedule', async ({ schedulesPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: before', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();
    await schedulesPage.editSchedule('schedule: before', 'new-name: after', 'cron: 15 4 * * *');

    await schedulesPage.checkScheduleListed('schedule: after', 'cron: 15 4 * * *');
    await schedulesPage.checkScheduleNoLongerListed('schedule: before');
});

test('pauses a schedule and resumes it', async ({ schedulesPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: job', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();

    await schedulesPage.pauseSchedule('schedule: job');
    await schedulesPage.checkState('schedule: job', 'state: paused');

    await schedulesPage.resumeSchedule('schedule: job');
    await schedulesPage.checkState('schedule: job', 'state: active');
});

test('explains each action in a tooltip', async ({ schedulesPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: job', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();

    await schedulesPage.checkActionsExplained('schedule: job');
});

test('deletes a schedule, after asking', async ({ schedulesPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: job', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();
    await schedulesPage.deleteSchedule('schedule: job');

    await schedulesPage.checkScheduleNoLongerListed('schedule: job');
});

test('runs a schedule now, and shows how it ended', async ({ schedulesPage, runsPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: good', 'action: LOG_HEARTBEAT');
    await clockwork.hasSchedule('schedule: broken', 'action: TEST_FAIL');
    await schedulesPage.open();
    await schedulesPage.runSchedule('schedule: good');
    await schedulesPage.checkLastRun('schedule: good', 'result: succeeded');
    await schedulesPage.runSchedule('schedule: broken');
    await schedulesPage.checkLastRun('schedule: broken', 'result: failed');

    await runsPage.openFromTheDrawer();
    await runsPage.checkRunListed('schedule: good', 'result: succeeded');
});

test('adds a schedule that queues a message', async ({ schedulesPage }) => {
    await schedulesPage.open();
    await schedulesPage.addMessageSchedule('schedule: reminder', 'content: water the plants');
    await schedulesPage.runSchedule('schedule: reminder');

    await schedulesPage.checkLastRun('schedule: reminder', 'result: succeeded');
    await schedulesPage.checkOpensWithMessage('schedule: reminder', 'content: water the plants');
});

// The only call the suite asks for: one that the service refuses, whatever addresses it was started with
test('says why the service would refuse to call an address', async ({ schedulesPage }) => {
    await schedulesPage.open();

    await schedulesPage.checkCallIsRejected('url: http://unlisted.test/health', 'reason: http://unlisted.test is not an allowed address');
});

test('runs one schedule after another', async ({ schedulesPage, runsPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: backup', 'action: LOG_HEARTBEAT');
    await schedulesPage.open();
    await schedulesPage.addFollower('schedule: report', 'action: LOG_HEARTBEAT', 'after: backup');
    await schedulesPage.checkFollowerListed('schedule: report', 'after: backup');

    await schedulesPage.runSchedule('schedule: backup');
    await schedulesPage.checkLastRun('schedule: report', 'result: succeeded');

    await runsPage.openFromTheDrawer();
    await runsPage.checkRunListed('schedule: report', 'result: succeeded', 'started: after another');
});

test('stops a run under way', async ({ schedulesPage, runsPage, clockwork }) => {
    await clockwork.hasSchedule('schedule: slow', 'action: TEST_SLOW', 'waits-seconds: 60');
    await schedulesPage.open();
    await schedulesPage.runSchedule('schedule: slow');
    await schedulesPage.stopSchedule('schedule: slow');
    await schedulesPage.checkLastRun('schedule: slow', 'result: stopped');

    await runsPage.openFromTheDrawer();
    await runsPage.checkRunListed('schedule: slow', 'result: stopped', 'error: Stopped by hand');
});

test('shows a change made elsewhere without being asked', async ({ schedulesPage, clockwork }) => {
    await schedulesPage.open();
    await schedulesPage.checkIsShown();
    await clockwork.hasSchedule('schedule: elsewhere', 'action: LOG_HEARTBEAT');

    await schedulesPage.checkScheduleAppearsByItself('schedule: elsewhere');
});
