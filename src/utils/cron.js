import cronstrue from 'cronstrue';

export const DEFAULT_TIME_ZONE = 'America/New_York';

const isSet = field => field !== '*';

/**
 * A cron expression in plain English, or what's wrong with it: `{ description }` or `{ error }`.
 * The service reads five fields: minute, hour, day of month, month and day of week. It has the last
 * word: a schedule this can describe may still be refused, such as one for February 31st.
 */
export function describeCron(expression) {
    const fields = (expression ?? '').trim().split(/\s+/).filter(Boolean);
    if (fields.length !== 5) {
        return { error: 'Five fields: minute, hour, day of month, month, day of week' };
    }
    try {
        const description = cronstrue.toString(fields.join(' '), { verbose: false });
        // With both day fields set, cron runs on a day that matches either
        return {
            description: isSet(fields[2]) && isSet(fields[4]) ? description.replace(', and ', ', or ') : description,
        };
    } catch (err) {
        return { error: String(err).replace(/^Error: /, '') };
    }
}

/** Every time zone the browser knows, with UTC, which it leaves out of its own list. */
export function timeZones() {
    return [...new Set(['UTC', ...Intl.supportedValuesOf('timeZone')])];
}
