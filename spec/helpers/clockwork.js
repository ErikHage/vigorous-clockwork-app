// The service's records, as it answers with them

function setting(overrides) {
    return { description: 'What it is for', required: false, defaultValue: null, choices: [], min: null, max: null, ...overrides };
}

export const task = (overrides = {}) => ({
    taskId: 't-1', name: 'nightly', action: 'LOG_HEARTBEAT', settings: { text: 'Heartbeat' }, cron: '0 2 * * *',
    timeZone: 'America/New_York', runAt: null, runAfter: null, enabled: true, timeoutSeconds: 300, retries: 0, running: false, nextRunAt: '2026-12-24T07:00:00Z', lastRun: null, ...overrides,
});

/** What a schedule can run, with a setting of each kind among them. */
export const actions = [
    { name: 'LOG_HEARTBEAT', settings: [setting({ name: 'text', kind: 'TEXT', defaultValue: 'Heartbeat', max: 200 })] },
    {
        name: 'CALL_URL', settings: [
            setting({ name: 'url', kind: 'TEXT', required: true, max: 2_000 }),
            setting({ name: 'method', kind: 'CHOICE', defaultValue: 'GET', choices: ['GET', 'POST'] }),
            setting({ name: 'expectedStatus', kind: 'NUMBER', defaultValue: 200, min: 100, max: 599 }),
            setting({ name: 'expectedText', kind: 'TEXT', defaultValue: '', max: 200 }),
            setting({ name: 'body', kind: 'TEXT', defaultValue: '', max: 10_000 }),
        ],
    },
    {
        name: 'QUEUE_MESSAGE', settings: [
            setting({ name: 'type', kind: 'CHOICE', required: true, choices: ['LOG', 'TEST_HP', 'CALL_URL'] }),
            setting({ name: 'content', kind: 'TEXT', defaultValue: '', max: 10_000 }),
        ],
    },
    { name: 'TEST_FAIL', settings: [] },
    { name: 'TEST_SLOW', settings: [setting({ name: 'seconds', kind: 'NUMBER', defaultValue: 5, min: 1, max: 3600 })] },
];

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
    messageId: 'm-1', type: 'LOG', priority: 'LOW', content: 'a note', receivedAt: '2026-12-23T09:00:00Z',
    timeoutSeconds: 300, retries: 3, idempotencyKey: null, status: 'QUEUED', attempts: 0, startedAt: null, nextAttemptAt: null,
    finishedAt: null, error: null, ...overrides,
});

export const processed = (overrides = {}) => ({
    ...message(), finishedAt: '2026-12-23T09:00:05Z', status: 'PROCESSED', attempts: 1, ...overrides,
});

export const failedMessage = (overrides = {}) => processed({
    messageId: 'm-9', type: 'TEST_FAIL', status: 'FAILED', attempts: 4, error: 'IllegalStateException: boom', ...overrides,
});

export const queue = (overrides = {}) => ({
    capacity: 10000, paused: false, highPriority: 0, lowPriority: 0, retrying: 0, failed: 0, processing: [], waiting: [],
    nextRetries: [], ...overrides,
});

export const metrics = ({ queue: ofQueue = {}, runs = {} } = {}) => ({
    startedAt: '2026-12-23T07:00:00Z',
    queue: {
        waiting: 0, oldestWaitingSeconds: null, retrying: 0, processing: 0, inFailedList: 0, totalProcessed: 0, totalFailed: 0,
        totalCancelled: 0, failureRate: null, ...ofQueue,
    },
    runs: { running: 0, totalSucceeded: 0, totalFailed: 0, totalStopped: 0, failureRate: null, ...runs },
});

/** Answers every read of a mocked clockwork-api with these, or with nothing to show. */
export function answerWith(api, {
    tasks = [], runs = [], waiting = queue(), done = [], failed = [], totals = metrics(), paused = false,
} = {}) {
    api.listTasks.mockResolvedValue(tasks);
    api.listRuns.mockResolvedValue(runs);
    api.listActions.mockResolvedValue(actions);
    api.getScheduler.mockResolvedValue({ paused });
    api.previewRuns.mockResolvedValue([]);
    api.getQueue.mockResolvedValue(waiting);
    api.listProcessed.mockResolvedValue(done);
    api.listFailed.mockResolvedValue(failed);
    api.getMetrics.mockResolvedValue(totals);
}
