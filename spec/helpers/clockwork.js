// The service's records, as it answers with them

export const task = (overrides = {}) => ({
    taskId: 't-1', name: 'nightly', action: 'LOG_HEARTBEAT', cron: '0 2 * * *', timeZone: 'America/New_York',
    runAt: null, enabled: true, timeoutSeconds: 300, retries: 0, running: false, nextRunAt: '2026-12-24T07:00:00Z', lastRun: null, ...overrides,
});

/** One that runs once, still to come unless told otherwise. */
export const oneOff = (overrides = {}) => task({
    taskId: 't-9', name: 'once', cron: null, timeZone: null, runAt: '2126-12-24T14:30:15Z',
    nextRunAt: '2126-12-24T14:30:15Z', ...overrides,
});

export const run = (overrides = {}) => ({
    taskId: 't-1', taskName: 'nightly', action: 'LOG_HEARTBEAT', trigger: 'SCHEDULE',
    startedAt: '2026-12-23T07:00:00Z', finishedAt: '2026-12-23T07:00:00.012Z', result: 'SUCCEEDED', error: null,
    output: null, attempts: 1, ...overrides,
});

export const failedRun = (overrides = {}) => run({
    taskId: 't-2', taskName: 'broken', action: 'TEST_FAIL', trigger: 'MANUAL', startedAt: '2026-12-23T08:00:00Z',
    finishedAt: '2026-12-23T08:00:01.500Z', result: 'FAILED', error: 'IllegalStateException: broken', ...overrides,
});

export const message = (overrides = {}) => ({
    messageId: 'm-1', type: 'LOG', priority: 'LOW', content: 'a note', receivedAt: '2026-12-23T09:00:00Z', ...overrides,
});

export const processed = (overrides = {}) => ({
    ...message(), finishedAt: '2026-12-23T09:00:05Z', status: 'PROCESSED', error: null, ...overrides,
});

export const queue = (overrides = {}) => ({ capacity: 10000, highPriority: 0, lowPriority: 0, waiting: [], ...overrides });

/** Answers every read of a mocked clockwork-api with these, or with nothing to show. */
export function answerWith(api, { tasks = [], runs = [], actions = ['LOG_HEARTBEAT', 'TEST_FAIL'], waiting = queue(), done = [], paused = false } = {}) {
    api.listTasks.mockResolvedValue(tasks);
    api.listRuns.mockResolvedValue(runs);
    api.listActions.mockResolvedValue(actions);
    api.getScheduler.mockResolvedValue({ paused });
    api.previewRuns.mockResolvedValue([]);
    api.getQueue.mockResolvedValue(waiting);
    api.listProcessed.mockResolvedValue(done);
}
