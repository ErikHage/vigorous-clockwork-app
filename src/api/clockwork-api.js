import axios from "axios";

import { clockworkServiceUrl } from "@/utils/constants";
import { withApiErrorHandling } from "./error-handler";

// vigorous-clockwork-service's calls. It asks for no credentials yet; when it does, they're added
// here (FUTURE_WORK.md)

const url = path => `${clockworkServiceUrl}${path}`;
const messageUrl = messageId => url(`/messages/${encodeURIComponent(messageId)}`);
const taskUrl = taskId => url(`/scheduled-tasks/${encodeURIComponent(taskId)}`);
const get = async (path, ...config) => (await axios.get(url(path), ...config)).data;

/** The schedules, oldest first. */
const listTasks = async () => (await get('/scheduled-tasks')).tasks;

/** `settings` is as `settingsOf` in utils/schedules.js, with cron and timeZone, or runAt, or runAfter. */
const createTask = async settings => (await axios.post(url('/scheduled-tasks'), settings)).data;

const updateTask = async (taskId, settings) => (await axios.put(taskUrl(taskId), settings)).data;

const deleteTask = async taskId => { await axios.delete(taskUrl(taskId)); };

/** Starts a run now, even of a paused schedule. Rejects with a 409 if one is going already. */
const runTask = async taskId => { await axios.post(`${taskUrl(taskId)}/run`); };

/** Stops the run under way. Rejects with a 409 if there is none. */
const stopTask = async taskId => { await axios.post(`${taskUrl(taskId)}/stop`); };

/** The last 200 finished runs, newest first, of every schedule, deleted ones included. */
const listRuns = async () => (await get('/task-runs')).runs;

/** The next five times a cron would run. Rejects with a 400, and why, if it never would. */
const previewRuns = async (cron, timeZone) => (await get('/next-runs', { params: { cron, timeZone } })).nextRuns;

/** `{ paused }`: whether every schedule is paused, whatever its own setting. */
const getScheduler = () => get('/scheduler');

const setPaused = async paused => { await axios.put(url('/scheduler'), { paused }); };

/** What a schedule can run: `{ name, settings }`, the settings as utils/action-settings.js describes them. */
const listActions = async () => {
    const { actions, settings } = await get('/actions');
    return actions.map(name => ({ name, settings: settings[name] }));
};

/** The counts, the capacity, whether it's paused, and what is being handled, waiting and to be retried. */
const getQueue = () => get('/queue');

const setQueuePaused = async paused => { await axios.put(url('/queue'), { paused }); };

/** The last 200 messages finished with, newest first: processed, failed or cancelled. */
const listProcessed = async () => (await get('/queue/processed')).messages;

/** The messages that failed for good, newest first, until each is resent or discarded. */
const listFailed = async () => (await get('/queue/failed')).messages;

/**
 * Queues `{ type, content, timeoutSeconds, retries, idempotencyKey }`, the last optional. Resolves to
 * `{ messageId, response }`, those of the first message if its key has been used already.
 */
const sendMessage = async message => (await axios.post(url('/messages/enqueue'), message)).data;

/** Takes a waiting message off the queue. Rejects with a 409 once it's being handled. */
const cancelMessage = async messageId => { await axios.post(`${messageUrl(messageId)}/cancel`); };

/** Queues a failed message again, with `content` in place of its own if given. */
const resendMessage = async (messageId, content) => {
    await axios.post(`${messageUrl(messageId)}/resend`, content === undefined ? undefined : { content });
};

/** Takes a failed message off the failed list, for good. */
const discardMessage = async messageId => { await axios.post(`${messageUrl(messageId)}/discard`); };

/** Totals since the service started, of messages and of runs, and how long the oldest message has waited. */
const getMetrics = () => get('/metrics');

export default {
    listTasks: withApiErrorHandling(listTasks),
    createTask: withApiErrorHandling(createTask),
    updateTask: withApiErrorHandling(updateTask),
    deleteTask: withApiErrorHandling(deleteTask),
    runTask: withApiErrorHandling(runTask),
    stopTask: withApiErrorHandling(stopTask),
    listRuns: withApiErrorHandling(listRuns),
    previewRuns: withApiErrorHandling(previewRuns),
    getScheduler: withApiErrorHandling(getScheduler),
    setPaused: withApiErrorHandling(setPaused),
    listActions: withApiErrorHandling(listActions),
    getQueue: withApiErrorHandling(getQueue),
    setQueuePaused: withApiErrorHandling(setQueuePaused),
    listProcessed: withApiErrorHandling(listProcessed),
    listFailed: withApiErrorHandling(listFailed),
    sendMessage: withApiErrorHandling(sendMessage),
    cancelMessage: withApiErrorHandling(cancelMessage),
    resendMessage: withApiErrorHandling(resendMessage),
    discardMessage: withApiErrorHandling(discardMessage),
    getMetrics: withApiErrorHandling(getMetrics),
};
