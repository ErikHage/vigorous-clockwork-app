import { formatDuration } from '@feral-auth/vue-components';

const SUMMARY_LENGTH = 80;

/** A message's content on one line, cut short for a table. The whole of it is in its dialog. */
export function summaryOf(content) {
    const line = content.replace(/\s+/g, ' ').trim();
    return line.length > SUMMARY_LENGTH ? `${line.slice(0, SUMMARY_LENGTH)}…` : line;
}

/**
 * What the queue has yet to finish, each with its `state` for a chip: those being handled, those waiting,
 * in the order they'll be taken, then those to be retried.
 */
export function unfinished({ processing, waiting, nextRetries }) {
    return [
        ...processing.map(message => ({ ...message, state: { label: 'Being handled', color: 'info' } })),
        ...waiting.map(message => ({ ...message, state: { label: 'Waiting', color: 'neutral' } })),
        ...nextRetries.map(message => ({ ...message, state: { label: 'To be retried', color: 'warning' } })),
    ];
}

/** How long the oldest message has waited, or that none is waiting. */
export function waitLength(seconds) {
    if (seconds === null || seconds === undefined) {
        return 'None waiting';
    }
    return seconds < 60 ? `${seconds}\u00a0s` : formatDuration(seconds * 1_000);
}

/** A failure rate from 0 to 1 as a percentage. */
export function percentage(rate) {
    return `${(rate * 100).toFixed(1).replace(/\.0$/, '')}%`;
}

/** How long a run took: 12 ms, 1.2 s, or as formatDuration from a minute up. */
export function runLength({ startedAt, finishedAt }) {
    const millis = Date.parse(finishedAt) - Date.parse(startedAt);
    if (millis < 1_000) {
        return `${millis}\u00a0ms`;
    }
    return millis < 60_000 ? `${(millis / 1_000).toFixed(1)}\u00a0s` : formatDuration(millis);
}

/** The next `count` runs due, soonest first. A paused schedule has none. */
export function nextRuns(tasks, count) {
    return tasks
        .filter(task => task.nextRunAt)
        .sort((a, b) => Date.parse(a.nextRunAt) - Date.parse(b.nextRunAt))
        .slice(0, count);
}

/** The latest `count` failures, of runs and of messages, newest first: `{ key, title, at, error }`. */
export function recentFailures(runs, messages, count) {
    return [
        ...runs.filter(run => run.result === 'FAILED').map(run => ({
            key: `run-${run.taskId}-${run.startedAt}`, title: `Run of ${run.taskName}`, at: run.finishedAt, error: run.error,
        })),
        ...messages.filter(message => message.status === 'FAILED').map(message => ({
            // One that was resent can fail twice
            key: `message-${message.messageId}-${message.finishedAt}`, title: `${message.type} message`, at: message.finishedAt, error: message.error,
        })),
    ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, count);
}
