import { cronOf, HOUR_STEPS, MINUTE_STEPS, repeatOf } from '@/utils/repeats';

describe('repeats', () => {
    it.each([
        ['* * * * *', { often: 'minutes', minuteStep: 1 }],
        ['*/15 * * * *', { often: 'minutes', minuteStep: 15 }],
        ['0 * * * *', { often: 'hours', hourStep: 1, minute: 0 }],
        ['20 */6 * * *', { often: 'hours', hourStep: 6, minute: 20 }],
        ['5 0 * * *', { often: 'daily', time: '00:05' }],
        ['30 21 * * 1-5', { often: 'weekly', time: '21:30', weekdays: [1, 2, 3, 4, 5] }],
        ['0 9 * * 0,6', { often: 'weekly', time: '09:00', weekdays: [0, 6] }],
        ['0 9 * * 3', { often: 'weekly', time: '09:00', weekdays: [3] }],
        ['0 9 31 * *', { often: 'monthly', time: '09:00', monthDay: 31 }],
    ])('shows %s in the fields, which make the same cron', (cron, fields) => {
        expect(repeatOf(cron)).toMatchObject(fields);
        expect(cronOf(repeatOf(cron))).toBe(cron);
    });

    // The first few mean what the fields could say, but in other words
    it.each([
        '0 9 * * MON-FRI', '0 9 * * 1,2,3,4,5', '0 9 * * 7', '00 09 * * *', '0 */1 * * *', '0  9 * * *',
        '*/25 * * * *', '0 */5 * * *', '0 9 13 * 5', '0 9 1 1 *', '0 9,17 * * *', '0 0 31 2 *', '0 9 * * 1-3', '0 9 * *',
    ])('leaves %s as a custom cron, word for word', cron => {
        expect(repeatOf(cron)).toMatchObject({ often: 'custom', cron });
        expect(cronOf(repeatOf(cron))).toBe(cron);
    });

    it('makes a list of the days ticked, in order, and a day of every day', () => {
        const weekly = weekdays => cronOf({ often: 'weekly', time: '09:00', weekdays });

        expect(weekly([6, 0, 3])).toBe('0 9 * * 0,3,6');
        expect(weekly([5, 4, 3, 2, 1])).toBe('0 9 * * 1-5');
        expect(weekly([1, 2, 3, 4, 5, 6, 0])).toBe('0 9 * * *');
    });

    it.each([
        { often: 'daily', time: null }, { often: 'weekly', time: '09:00', weekdays: [] },
        { often: 'hours', hourStep: 1, minute: '' }, { often: 'hours', hourStep: 1, minute: '60' },
        { often: 'hours', hourStep: 1, minute: '1.5' }, { often: 'custom', cron: ' ' },
    ])('makes no cron of %o', repeat => {
        expect(cronOf(repeat)).toBe('');
    });

    it('offers only steps that come round evenly', () => {
        expect(MINUTE_STEPS.filter(step => 60 % step)).toEqual([]);
        expect(HOUR_STEPS.filter(step => 24 % step)).toEqual([]);
    });

    it('starts a new schedule at nine every day', () => {
        expect(cronOf(repeatOf(null))).toBe('0 9 * * *');
    });
});
