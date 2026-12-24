// How often a schedule repeats, as the form's fields hold it, and the cron expression that says the same

export const CUSTOM = 'custom';

export const HOW_OFTEN = [
    { label: 'Every few minutes', value: 'minutes' },
    { label: 'Every hour or few hours', value: 'hours' },
    { label: 'Every day', value: 'daily' },
    { label: 'Every week', value: 'weekly' },
    { label: 'Every month', value: 'monthly' },
    { label: 'Custom (cron)', value: CUSTOM },
];

// Only what divides evenly. Cron counts from the top of the hour or the day, so a run every
// 25 minutes would be at 0, 25 and 50 past, then 0 again
export const MINUTE_STEPS = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30];
export const HOUR_STEPS = [1, 2, 3, 4, 6, 8, 12];

export const WEEKDAYS = [
    { label: 'Mon', value: 1 }, { label: 'Tue', value: 2 }, { label: 'Wed', value: 3 }, { label: 'Thu', value: 4 },
    { label: 'Fri', value: 5 }, { label: 'Sat', value: 6 }, { label: 'Sun', value: 0 },
];

const DEFAULTS = {
    often: 'daily', minuteStep: 15, hourStep: 1, minute: 0, time: '09:00', weekdays: [1, 2, 3, 4, 5], monthDay: 1, cron: '',
};

const step = number => (number === 1 ? '*' : `*/${number}`);

const isMinute = value => value !== '' && value !== null && Number.isInteger(Number(value)) && value >= 0 && value <= 59;

// Monday to Friday as 1-5; any other choice as a list
function weekdayField(weekdays) {
    const days = [...weekdays].sort((a, b) => a - b).join(',');
    return { '1,2,3,4,5': '1-5', '0,1,2,3,4,5,6': '*' }[days] ?? days;
}

/** The cron expression that a repeat means, or '' while a field it needs is missing or wrong. */
export function cronOf({ often, minuteStep, hourStep, minute, time, weekdays, monthDay, cron }) {
    if (often === CUSTOM) {
        return (cron ?? '').trim();
    }
    if (often === 'minutes') {
        return `${step(minuteStep)} * * * *`;
    }
    if (often === 'hours') {
        return isMinute(minute) ? `${Number(minute)} ${step(hourStep)} * * *` : '';
    }
    if (!time) {
        return '';
    }
    const [hours, minutes] = time.split(':').map(Number);
    const at = `${minutes} ${hours}`;
    if (often === 'weekly') {
        return weekdays.length ? `${at} * * ${weekdayField(weekdays)}` : '';
    }
    return often === 'monthly' ? `${at} ${monthDay} * *` : `${at} * * *`;
}

const stepIn = (field, steps) => steps.find(each => step(each) === field);

/**
 * The repeat to show for a cron expression, or the usual one to start from when there is none. One that
 * the fields can't write exactly as it is comes back as custom, so that an edit never rewords it.
 */
export function repeatOf(cron) {
    if (!cron) {
        return { ...DEFAULTS };
    }
    const [minute, hour, monthDay, , weekday] = cron.split(' ');
    const time = [hour, minute].map(part => String(part).padStart(2, '0')).join(':');
    const weekdays = weekday === '1-5' ? [1, 2, 3, 4, 5] : String(weekday).split(',').map(Number);
    const choices = [
        { often: 'minutes', minuteStep: stepIn(minute, MINUTE_STEPS) },
        { often: 'hours', hourStep: stepIn(hour, HOUR_STEPS), minute: Number(minute) },
        ...(/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? [
            { often: 'daily', time },
            ...(weekdays.every(day => day >= 0 && day <= 6) ? [{ often: 'weekly', time, weekdays }] : []),
            ...(monthDay >= 1 && monthDay <= 31 ? [{ often: 'monthly', time, monthDay: Number(monthDay) }] : []),
        ] : []),
    ].map(choice => ({ ...DEFAULTS, ...choice }));

    return choices.find(choice => cronOf(choice) === cron) ?? { ...DEFAULTS, often: CUSTOM, cron };
}
