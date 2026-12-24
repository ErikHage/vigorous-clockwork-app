import { serviceUrl } from '../setup/config';

/**
 * The only place the suite calls `fetch`: the preflight, arranging what a test isn't about, and
 * deleting what it made. The browser makes the app's own calls.
 *
 * Nothing here throws or asserts: each call resolves to `{ status, body }`, or `{ error }` when no
 * reply came, and the caller decides what that means.
 */

const requestTimeoutMs = 5_000;

async function call(url, method = 'GET', body = undefined) {
    try {
        const response = await fetch(url, {
            method,
            headers: body === undefined ? {} : { 'content-type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: AbortSignal.timeout(requestTimeoutMs),
        });
        const text = await response.text();
        let parsed = text;
        try {
            parsed = JSON.parse(text);
        } catch {
            // not JSON: the text itself
        }
        return { status: response.status, body: parsed };
    } catch (err) {
        return { error: err.cause?.code ?? err.message };
    }
}

export const probeApp = url => call(url);
export const listActions = () => call(`${serviceUrl}/actions`);
export const listTasks = () => call(`${serviceUrl}/scheduled-tasks`);
export const createTask = settings => call(`${serviceUrl}/scheduled-tasks`, 'POST', settings);
export const runTask = taskId => call(`${serviceUrl}/scheduled-tasks/${taskId}/run`, 'POST');
export const deleteTask = taskId => call(`${serviceUrl}/scheduled-tasks/${taskId}`, 'DELETE');
export const getScheduler = () => call(`${serviceUrl}/scheduler`);
export const setPaused = paused => call(`${serviceUrl}/scheduler`, 'PUT', { paused });
export const setQueuePaused = paused => call(`${serviceUrl}/queue`, 'PUT', { paused });
export const getQueue = () => call(`${serviceUrl}/queue`);
export const cancelMessage = messageId => call(`${serviceUrl}/messages/${messageId}/cancel`, 'POST');
export const discardMessage = messageId => call(`${serviceUrl}/messages/${messageId}/discard`, 'POST');
export const listRuns = () => call(`${serviceUrl}/task-runs`);
export const enqueue = message => call(`${serviceUrl}/messages/enqueue`, 'POST', message);
export const messageStatus = messageId => call(`${serviceUrl}/messages/${messageId}`);
