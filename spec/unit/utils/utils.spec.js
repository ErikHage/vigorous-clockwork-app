import { labelOf, rowsOf, valueError, valuesToSend, valuesWithDefaults } from '@/utils/action-settings';
import { nextRuns, percentage, recentFailures, runLength, summaryOf, waitLength } from '@/utils/clockwork';
import { describeCron, timeZones } from '@/utils/cron';
import { activeViewFor } from '@/utils/navigation';
import { saveFailureMessage } from '@/utils/save-failures';
import { possibleLeaders } from '@/utils/schedules';
import { actions, failedRun, processed, run, task } from '../../helpers/clockwork';
import { apiError, serviceRefusal } from '../../helpers/http-errors';

describe('describeCron', () => {
    it.each([
        ['*/5 * * * *', 'Every 5 minutes'],
        ['  30  2 * * MON-FRI ', 'At 02:30 AM, Monday through Friday'],
        // The service runs on a day that matches either field, as cron does
        ['0 9 13 * 5', 'At 09:00 AM, on day 13 of the month, or on Friday'],
        ['0 9 13 * 1-5', 'At 09:00 AM, on day 13 of the month, or Monday through Friday'],
        ['0 9 13 * *', 'At 09:00 AM, on day 13 of the month'],
        ['0 9 1,15 * *', 'At 09:00 AM, on day 1 and 15 of the month'],
    ])('reads %s as "%s"', (cron, description) => {
        expect(describeCron(cron)).toEqual({ description });
    });

    // cronstrue would describe these, but the service refuses them
    it.each(['', undefined, '* * * *', '0 * * * * *', '@daily'])('wants five fields, not %s', cron => {
        expect(describeCron(cron).error).toContain('Five fields');
    });

    it('says what is wrong with a field', () => {
        expect(describeCron('61 * * * *')).toEqual({ error: 'minutes part must be >= 0 and <= 59' });
    });
});

it('offers UTC and New York among the time zones, each once', () => {
    const zones = timeZones();

    expect(zones).toEqual(expect.arrayContaining(['UTC', 'America/New_York']));
    expect(new Set(zones).size).toBe(zones.length);
});

describe('summaryOf', () => {
    it('puts the content on one line, and cuts it at 80 characters', () => {
        expect(summaryOf('a\n  b')).toBe('a b');
        expect(summaryOf('x'.repeat(80))).toBe('x'.repeat(80));
        expect(summaryOf('x'.repeat(81))).toBe(`${'x'.repeat(80)}…`);
    });
});

it.each([['07:00:00.012', '12\u00a0ms'], ['07:00:01.250', '1.3\u00a0s'], ['07:02:00', '2m']])(
    'says how long a run took: until %s is %s', (finished, expected) => {
        expect(runLength(run({ finishedAt: `2026-12-23T${finished}Z` }))).toBe(expected);
    });

it('puts the next runs soonest first, without the paused', () => {
    const at = (taskId, nextRunAt) => task({ taskId, nextRunAt });
    const tasks = [
        at('late', '2026-12-25T00:00:00Z'), at('paused', null), at('soon', '2026-12-24T00:00:00.5Z'), at('sooner', '2026-12-24T00:00:00Z'),
    ];

    expect(nextRuns(tasks, 2).map(each => each.taskId)).toEqual(['sooner', 'soon']);
});

it('mixes failed runs and messages, newest first', () => {
    const failures = recentFailures([failedRun(), run()], [processed({ status: 'FAILED', error: 'boom' }), processed()], 5);

    expect(failures.map(({ title, error }) => [title, error])).toEqual([
        ['LOG message', 'boom'], ['Run of broken', 'IllegalStateException: broken'],
    ]);
    expect(recentFailures([failedRun()], [processed({ status: 'FAILED' })], 1)).toHaveLength(1);
});

it.each([
    ['/dashboard', 'DashboardDefaultPage'], ['/dashboard/runs', 'RunsPage'], ['/dashboard/nope', 'DashboardDefaultPage'],
])('highlights the link for %s', (path, view) => {
    expect(activeViewFor(path)).toBe(view);
});

it.each([[null, 'None waiting'], [0, '0\u00a0s'], [59, '59\u00a0s'], [120, '2m']])('says that %s seconds waited is %s', (seconds, words) => {
    expect(waitLength(seconds)).toBe(words);
});

it('gives a rate as a percentage', () => {
    expect([0.5, 1, 1 / 3].map(percentage)).toEqual(['50%', '100%', '33.3%']);
});

it('lets a schedule run after any that does not already run after it', () => {
    const chain = [task({ taskId: 'a' }), task({ taskId: 'b', runAfter: 'a' }), task({ taskId: 'c', runAfter: 'b' }), task({ taskId: 'd' })];
    const leadersOf = each => possibleLeaders(chain, each).map(({ taskId }) => taskId);

    expect(leadersOf(chain[0])).toEqual(['d']);
    expect(leadersOf(chain[1])).toEqual(['a', 'd']);
    expect(leadersOf(null)).toEqual(['a', 'b', 'c', 'd']);
});

describe("an action's settings", () => {
    const settingsOf = action => actions.find(({ name }) => name === action).settings;
    const [type, content] = settingsOf('QUEUE_MESSAGE');
    const [seconds] = settingsOf('TEST_SLOW');

    it('starts each from what was given, even if empty, or its default', () => {
        expect(valuesWithDefaults([type, content, seconds], { seconds: '' })).toEqual({ type: null, content: '', seconds: '' });
    });

    it("holds each to the service's limits", () => {
        expect(valueError(type, null)).toBe('Required');
        expect(valueError(type, 'LOG')).toBeUndefined();
        expect(valueError(content, '')).toBeUndefined();
        expect(valueError(content, 'x'.repeat(10_001))).toBe('At most 10,000 characters');
        expect(['0', '', null, '1.5'].map(value => valueError(seconds, value))).toEqual(Array(4).fill('A whole number from 1 to 3600'));
    });

    it('names them in words', () => {
        expect(settingsOf('CALL_URL').map(labelOf)).toEqual(['URL', 'Method', 'Expected status', 'Expected text', 'Body']);
    });

    it('puts two short ones that follow each other in a row, and text in a row of its own', () => {
        const names = definitions => rowsOf(definitions).map(row => row.map(({ name }) => name));

        expect(names(settingsOf('CALL_URL'))).toEqual([['url'], ['method', 'expectedStatus'], ['expectedText'], ['body']]);
        expect(names([seconds, type, seconds])).toEqual([['seconds', 'type'], ['seconds']]);
        expect(names([])).toEqual([]);
    });

    it('sends numbers as numbers', () => {
        expect(valuesToSend([content, seconds], { content: null, seconds: '7' })).toEqual({ content: '', seconds: 7 });
    });
});

it("gives the service's reason for a refusal, and otherwise its own", () => {
    expect(saveFailureMessage(apiError(400, serviceRefusal('cron is required')))).toBe('cron is required');
    expect(saveFailureMessage(apiError(500, serviceRefusal('oops')))).toBe("Couldn't save. Try again.");
    expect(saveFailureMessage(new Error('x'), 'try again')).toBe('try again');
});
