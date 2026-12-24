// What a schedule says about itself, and the settings that make one

/** The settings the service takes for a schedule, out of all it answers with. */
export function settingsOf({ name, action, cron, timeZone, runAt, enabled, timeoutSeconds, retries }) {
    return { name, action, cron, timeZone, runAt, enabled, timeoutSeconds, retries };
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
