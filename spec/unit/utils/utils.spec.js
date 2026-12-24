import { nextRuns, recentFailures, runLength, summaryOf } from '@/utils/clockwork';
import { describeCron, timeZones } from '@/utils/cron';
import { activeViewFor } from '@/utils/navigation';
import { saveFailureMessage } from '@/utils/save-failures';
import { failedRun, processed, run, task } from '../../helpers/clockwork';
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

it("gives the service's reason for a refusal, and otherwise its own", () => {
    expect(saveFailureMessage(apiError(400, serviceRefusal('cron is required')))).toBe('cron is required');
    expect(saveFailureMessage(apiError(500, serviceRefusal('oops')))).toBe("Couldn't save. Try again.");
    expect(saveFailureMessage(new Error('x'), 'try again')).toBe('try again');
});
