import { flushPromises } from '@vue/test-utils';
import clockworkApi from '@/api/clockwork-api';
import DashboardDefaultPage from '@/components/views/dashboard/DashboardDefaultPage.vue';
import RunsPage from '@/components/views/dashboard/RunsPage.vue';
import { answerWith, failedRun, metrics, queue, run, task } from '../../helpers/clockwork';
import { buttonLabelled } from '../../helpers/fields';
import { apiError } from '../../helpers/http-errors';
import { mountPage, rowsOf } from '../../helpers/pages';

vi.mock('@/api/clockwork-api');

beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    document.body.innerHTML = '';
});

describe('RunsPage', () => {
    it('lists the runs, and filters them by schedule and by result', async () => {
        answerWith(clockworkApi, {
            runs: [failedRun({ attempts: 3, output: 'got half way' }), run({ output: 'did it' })],
        });
        const wrapper = await mountPage(RunsPage);
        expect(rowsOf(wrapper, 'Runs')).toEqual([
            ['broken', 'TEST_FAIL', 'By hand', 'Dec 23, 2026, 3:00:00 AM', '1.5\u00a0s', 'Failed', '3',
                'IllegalStateException: brokengot half way'],
            ['nightly', 'LOG_HEARTBEAT', 'On schedule', 'Dec 23, 2026, 2:00:00 AM', '12\u00a0ms', 'Succeeded', '1', 'did it'],
        ]);

        await buttonLabelled(wrapper, 'Succeeded').trigger('click');
        expect(rowsOf(wrapper, 'Runs').map(row => row[0])).toEqual(['nightly']);

        wrapper.findComponent({ name: 'FrSelect' }).vm.$emit('update:modelValue', 't-2');
        await flushPromises();
        expect(wrapper.find('tbody').text()).toBe('No runs match');
    });

    it('shows a run that was stopped, and one that another started', async () => {
        answerWith(clockworkApi, {
            runs: [run({ result: 'STOPPED', error: 'Stopped by hand' }), run({ taskId: 't-3', taskName: 'after', trigger: 'AFTER_TASK' })],
        });
        const wrapper = await mountPage(RunsPage);
        expect(rowsOf(wrapper, 'Runs')[1][2]).toBe('After another');

        await buttonLabelled(wrapper, 'Stopped').trigger('click');
        expect(rowsOf(wrapper, 'Runs').map(row => [row[0], row[5], row[7]])).toEqual([['nightly', 'Stopped', 'Stopped by hand']]);
    });

    it('offers each schedule once, by its latest name', async () => {
        answerWith(clockworkApi, { runs: [run({ taskName: 'renamed', startedAt: '2026-12-23T09:00:00Z' }), run()] });
        const wrapper = await mountPage(RunsPage);

        expect(wrapper.findComponent({ name: 'FrSelect' }).props('options')).toEqual([{ value: 't-1', label: 'renamed' }]);
    });
});

describe('DashboardDefaultPage', () => {
    it('shows the mascot', async () => {
        answerWith(clockworkApi, {});
        const wrapper = await mountPage(DashboardDefaultPage);

        expect(wrapper.find('img[alt^="A robin"]').attributes('src')).toBe('/assets-test/ai-robin.jpg');
    });

    it('totals the messages and the runs, with how many failed and how long the oldest has waited', async () => {
        answerWith(clockworkApi, {
            totals: metrics({
                queue: { totalProcessed: 1500, totalFailed: 500, failureRate: 0.25, oldestWaitingSeconds: 12 }, runs: { totalSucceeded: 3 },
            }),
            waiting: queue({ paused: true }),
        });
        const wrapper = await mountPage(DashboardDefaultPage);
        const totals = wrapper.find('[aria-label="Since the service started"]').text();

        expect(totals).toContain('500 failed (25%)');
        expect(totals).toContain('1,500 processed');
        expect(totals).toContain('0 failed');
        expect(totals).toContain('12\u00a0s');
        expect(wrapper.find('.fr-alert').text()).toContain('The queue is paused');
    });

    it('shows the counts, the next runs and the recent failures', async () => {
        answerWith(clockworkApi, { tasks: [task()], runs: [failedRun(), run()], waiting: queue({ highPriority: 3 }) });
        const wrapper = await mountPage(DashboardDefaultPage);

        expect(wrapper.text()).toContain('High priority waiting3');
        expect(wrapper.find('[aria-label="Next runs"]').text()).toContain('nightly');
        expect(wrapper.find('[aria-label="Recent failures"]').text()).toContain('Run of broken');
        expect(wrapper.find('[aria-label="Recent failures"]').text()).not.toContain('nightly');
    });

    it('says so while everything is paused, and lists nothing to come', async () => {
        answerWith(clockworkApi, { tasks: [task()], paused: true });
        const wrapper = await mountPage(DashboardDefaultPage);

        expect(wrapper.find('.fr-alert').text()).toContain('Everything is paused');
        expect(wrapper.text()).toContain('None while everything is paused');
        expect(wrapper.text()).not.toContain('nightly');
    });

    it('says when there is nothing to show', async () => {
        answerWith(clockworkApi);
        const text = (await mountPage(DashboardDefaultPage)).text();

        expect(text).toContain('Nothing is scheduled');
        expect(text).toContain('None');
    });

    it('shows a dash, not zero, and the reason when the queue cannot be loaded', async () => {
        answerWith(clockworkApi);
        clockworkApi.getQueue.mockRejectedValue(apiError(null));
        const wrapper = await mountPage(DashboardDefaultPage);

        expect(wrapper.find('.fr-alert').text()).toContain("Couldn't load the queue.");
        expect(wrapper.text()).toContain('High priority waiting—');
    });
});
