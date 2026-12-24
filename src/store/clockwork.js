import { defineStore } from 'pinia';

import clockworkApi from "@/api/clockwork-api";
import { settingsOf } from "@/utils/schedules";

// Each part of the service's state the pages show: how to load it, and what to say when it can't be
const parts = {
    tasks: { fetch: () => clockworkApi.listTasks(), failure: "Couldn't load the schedules." },
    runs: { fetch: () => clockworkApi.listRuns(), failure: "Couldn't load the runs." },
    scheduler: { fetch: () => clockworkApi.getScheduler(), failure: "Couldn't load whether everything is paused." },
    actions: { fetch: () => clockworkApi.listActions(), failure: "Couldn't load the actions." },
    queue: { fetch: () => clockworkApi.getQueue(), failure: "Couldn't load the queue." },
    processed: { fetch: () => clockworkApi.listProcessed(), failure: "Couldn't load the processed messages." },
    failed: { fetch: () => clockworkApi.listFailed(), failure: "Couldn't load the failed messages." },
    metrics: { fetch: () => clockworkApi.getMetrics(), failure: "Couldn't load the totals." },
};

// Counts the loads, so an answer that comes after a later load's is dropped rather than put back
// what the later one replaced
let loads = 0;

/**
 * The service's state as last loaded. A page names the parts it shows and loads them again every
 * few seconds (`utils/live-refresh.js`). A part that fails to load keeps what it had, and says so
 * in `errors`. The changes reject with the service's error, for whoever made them to show.
 */
export const useClockworkStore = defineStore('clockwork', {
    actions: {
        async load(names) {
            await Promise.all(names.map(name => this.loadPart(name)));
        },

        async loadPart(name) {
            const { fetch, failure } = parts[name];
            const load = ++loads;
            const isLatest = () => load > (this.answered[name] ?? 0);
            try {
                const value = await fetch();
                if (isLatest()) {
                    this[name] = value;
                    this.errors[name] = null;
                    this.answered[name] = load;
                }
            } catch (err) {
                console.error(err);
                if (isLatest()) {
                    this.errors[name] = failure;
                    this.answered[name] = load;
                }
            }
        },

        async createTask(settings) {
            await clockworkApi.createTask(settings);
        },

        async updateTask(taskId, settings) {
            await clockworkApi.updateTask(taskId, settings);
        },

        async setEnabled(task, enabled) {
            await clockworkApi.updateTask(task.taskId, { ...settingsOf(task), enabled });
        },

        async deleteTask(taskId) {
            await clockworkApi.deleteTask(taskId);
        },

        async setPaused(paused) {
            await clockworkApi.setPaused(paused);
        },

        previewRuns(cron, timeZone) {
            return clockworkApi.previewRuns(cron, timeZone);
        },

        async runTask(taskId) {
            await clockworkApi.runTask(taskId);
        },

        async stopTask(taskId) {
            await clockworkApi.stopTask(taskId);
        },

        sendMessage(message) {
            return clockworkApi.sendMessage(message);
        },

        async cancelMessage(messageId) {
            await clockworkApi.cancelMessage(messageId);
        },

        /** `content` only if it was corrected. */
        async resendMessage(messageId, content) {
            await clockworkApi.resendMessage(messageId, content);
        },

        async discardMessage(messageId) {
            await clockworkApi.discardMessage(messageId);
        },

        async setQueuePaused(paused) {
            await clockworkApi.setQueuePaused(paused);
        },
    },
    getters: {
        /** Whether a part has yet to be answered for the first time. */
        isLoading: state => name => state.answered[name] === undefined,

        /** Why each of the parts couldn't be loaded the last time, or null for one that was. */
        errorsOf: state => names => names.map(name => state.errors[name] ?? null),
    },
    state: () => ({
        tasks: [],
        runs: [],
        scheduler: { paused: false },
        actions: [],
        queue: {
            capacity: null, paused: false, highPriority: null, lowPriority: null, retrying: null, failed: null,
            processing: [], waiting: [], nextRetries: [],
        },
        processed: [],
        failed: [],
        // Null until loaded
        metrics: null,
        errors: {},
        // By part, which load was the last to be answered
        answered: {},
    }),
});
