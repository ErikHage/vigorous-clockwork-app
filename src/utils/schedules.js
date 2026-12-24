// What a schedule says about itself, and the settings that make one

/** The settings the service takes for a schedule, out of all it answers with. */
export function settingsOf({ name, action, settings, cron, timeZone, runAt, runAfter, enabled, timeoutSeconds, retries }) {
    return { name, action, settings, cron, timeZone, runAt, runAfter, enabled, timeoutSeconds, retries };
}

/** Whether it's set to run once, at a time that has gone. */
export function isPastOneOff({ runAt }) {
    return Boolean(runAt) && Date.parse(runAt) <= Date.now();
}

/** How it stands, for a chip. */
export function stateOf(task) {
    if (task.running) {
        return { label: 'Running', color: 'info' };
    }
    if (task.enabled) {
        return { label: 'Active', color: 'success' };
    }
    return { label: isPastOneOff(task) && task.lastRun ? 'Done' : 'Paused', color: 'neutral' };
}

/** The schedules `task` can run after: all but itself and those that, one after another, run after it. */
export function possibleLeaders(tasks, task) {
    const byId = new Map(tasks.map(each => [each.taskId, each]));
    const follows = each => {
        for (let at = each; at; at = byId.get(at.runAfter)) {
            if (at.taskId === task?.taskId) {
                return true;
            }
        }
        return false;
    };
    return tasks.filter(each => !follows(each));
}

const pad = number => String(number).padStart(2, '0');

/** An instant as the day and time the fields hold, in the browser's time zone. */
export function dayAndTime(iso) {
    const at = new Date(iso);
    return {
        day: `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`,
        time: `${pad(at.getHours())}:${pad(at.getMinutes())}`,
    };
}

/** The other way round, or null while either is missing. */
export function instantOf(day, time) {
    return day && time ? new Date(`${day}T${time}`).toISOString() : null;
}

/** A run to come, with its weekday, in the schedule's own time zone. */
export function formatRunIn(timeZone, iso) {
    return new Intl.DateTimeFormat('en-US', {
        weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone,
    }).format(new Date(iso));
}
