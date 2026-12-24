import { cancelMessage, deleteTask, discardMessage, listTasks, setPaused, setQueuePaused } from './service-client';
import { status } from './status-codes';

/** Begins the name of every schedule the suite makes, so they can be found and are never a person's. */
export const FIXTURE_PREFIX = 'ui-';

const isOurs = task => /^ui-[a-z-]+-[0-9a-f]{8}$/.test(task.name);

/** Deletes the schedules named, wherever they came from. One already gone is fine. Never throws. */
export async function deleteTasksNamed(names) {
    const { body, error } = await listTasks();
    if (error) {
        console.warn(`couldn't look for schedules to delete: ${error}`);
        return;
    }
    // Newest first: one that another runs after can't be deleted before it
    for (const task of body.tasks.filter(each => names.has(each.name)).reverse()) {
        const reply = await deleteTask(task.taskId);
        if (![status.noContent, status.notFound].includes(reply.status)) {
            console.warn(`couldn't delete the schedule ${task.name}: ${reply.error ?? reply.status}`);
        }
    }
}

/** After a test that paused the schedules or the queue, however it ended. Never throws. */
export async function resumeEverything() {
    for (const reply of [await setPaused(false), await setQueuePaused(false)]) {
        if (reply.status !== status.ok) {
            console.warn(`couldn't resume everything: ${reply.error ?? reply.status}`);
        }
    }
}

/** Takes the messages off the queue and the failed list. Most are in neither by now, which is fine. Never throws. */
export async function dropMessages(messageIds) {
    for (const messageId of messageIds) {
        for (const reply of [await cancelMessage(messageId), await discardMessage(messageId)]) {
            if (![status.ok, status.notFound, status.conflict].includes(reply.status)) {
                console.warn(`couldn't drop the message ${messageId}: ${reply.error ?? reply.status}`);
            }
        }
    }
}

/** After the run: a schedule left behind would go on running, so it fails the run, by name. */
export async function checkForResidue() {
    const { body, error } = await listTasks();
    const left = error ? [`couldn't look: ${error}`] : body.tasks.filter(isOurs).map(task => `${task.name} (${task.taskId})`);
    if (left.length > 0) {
        // Thrown, since Playwright sets the exit code itself after this
        throw new Error(`The run left schedules behind:\n  ${left.join('\n  ')}\nDelete them on the Schedules page.`);
    }
}
