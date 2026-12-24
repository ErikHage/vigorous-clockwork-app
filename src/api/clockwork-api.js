import axios from "axios";

import { clockworkServiceUrl } from "@/utils/constants";
import { withApiErrorHandling } from "./error-handler";

// vigorous-clockwork-service's calls. It asks for no credentials yet; when it does, they're added
// here (FUTURE_WORK.md)

const url = path => `${clockworkServiceUrl}${path}`;
const taskUrl = taskId => url(`/scheduled-tasks/${encodeURIComponent(taskId)}`);
const get = async path => (await axios.get(url(path))).data;

/** The schedules, oldest first. */
const listTasks = async () => (await get('/scheduled-tasks')).tasks;

/** `settings` is name, action, cron, timeZone and enabled. */
const createTask = async settings => (await axios.post(url('/scheduled-tasks'), settings)).data;

const updateTask = async (taskId, settings) => (await axios.put(taskUrl(taskId), settings)).data;

const deleteTask = async taskId => { await axios.delete(taskUrl(taskId)); };

/** Starts a run now, even of a paused schedule. Rejects with a 409 if one is going already. */
const runTask = async taskId => { await axios.post(`${taskUrl(taskId)}/run`); };

/** The last 200 finished runs, newest first, of every schedule, deleted ones included. */
const listRuns = async () => (await get('/task-runs')).runs;

/** The names of what a schedule can run. */
const listActions = async () => (await get('/actions')).actions;

/** How many messages wait at each priority, the capacity, and the next 100 waiting. */
const getQueue = () => get('/queue');

/** The last 200 messages handled, newest first. */
const listProcessed = async () => (await get('/queue/processed')).messages;

export default {
    listTasks: withApiErrorHandling(listTasks),
    createTask: withApiErrorHandling(createTask),
    updateTask: withApiErrorHandling(updateTask),
    deleteTask: withApiErrorHandling(deleteTask),
    runTask: withApiErrorHandling(runTask),
    listRuns: withApiErrorHandling(listRuns),
    listActions: withApiErrorHandling(listActions),
    getQueue: withApiErrorHandling(getQueue),
    listProcessed: withApiErrorHandling(listProcessed),
};
