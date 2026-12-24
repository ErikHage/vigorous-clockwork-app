import { flushPromises } from '@vue/test-utils';
import clockworkApi from '@/api/clockwork-api';
import DashboardDefaultPage from '@/components/views/dashboard/DashboardDefaultPage.vue';
import QueuePage from '@/components/views/dashboard/QueuePage.vue';
import RunsPage from '@/components/views/dashboard/RunsPage.vue';
import { answerWith, failedRun, message, processed, queue, run, task } from '../../helpers/clockwork';
import { dialogTitled, findDialog } from '../../helpers/dialogs';
import { buttonLabelled } from '../../helpers/fields';
import { apiError } from '../../helpers/http-errors';
import { mountPage, rowsOf } from '../../helpers/pages';

vi.mock('@/api/clockwork-api');

const longContent = `${'word '.repeat(30)}the end`;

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

    it('offers each schedule once, by its latest name', async () => {
        answerWith(clockworkApi, { runs: [run({ taskName: 'renamed', startedAt: '2026-12-23T09:00:00Z' }), run()] });
        const wrapper = await mountPage(RunsPage);

        expect(wrapper.findComponent({ name: 'FrSelect' }).props('options')).toEqual([{ value: 't-1', label: 'renamed' }]);
    });
});

describe('QueuePage', () => {
    it('shows the counts, and a tab each for what is waiting and what was processed, with long content cut short', async () => {
        answerWith(clockworkApi, {
            waiting: queue({ lowPriority: 1200, waiting: [message({ content: longContent })] }),
            done: [processed({ messageId: 'm-2', status: 'FAILED', error: 'boom' })],
        });
        const wrapper = await mountPage(QueuePage);

        expect(wrapper.text()).toContain('Low priority waiting1,200');
        expect(rowsOf(wrapper, 'Waiting')[0][3]).toBe(`${longContent.slice(0, 80)}…`);
        expect(wrapper.find('table[aria-label="Recently processed"]').exists()).toBe(false);

        await wrapper.findAll('[role="tab"]').find(tab => tab.text() === 'Processed').trigger('click');
        expect(wrapper.find('table[aria-label="Waiting"]').exists()).toBe(false);
        expect(rowsOf(wrapper, 'Recently processed')[0].slice(0, 6)).toEqual([
            'LOG', 'LOW', 'Dec 23, 2026, 4:00:05 AM', 'a note', 'Failed', 'boom',
        ]);
    });

    it('explains the action on each table in a tooltip', async () => {
        answerWith(clockworkApi, { waiting: queue({ waiting: [message()] }), done: [processed({ messageId: 'm-2' })] });
        const wrapper = await mountPage(QueuePage);
        const tooltips = () => wrapper.findAllComponents({ name: 'FrTooltip' }).map(tooltip => tooltip.props('text'));
        expect(tooltips()).toEqual(['View message']);

        await wrapper.findAll('[role="tab"]').find(tab => tab.text() === 'Processed').trigger('click');
        expect(tooltips()).toEqual(['View message']);
        expect(buttonLabelled(wrapper, 'View message m-2').exists()).toBe(true);
    });

    it('opens a message to all of its content', async () => {
        answerWith(clockworkApi, { waiting: queue({ waiting: [message({ content: longContent })] }) });
        const wrapper = await mountPage(QueuePage);
        await buttonLabelled(wrapper, 'View message m-1').trigger('click');
        await flushPromises();

        const dialog = dialogTitled('Message');
        expect(dialog.find('[aria-label="Content"]').text()).toContain('the end');
        expect(dialog.text()).toContain('m-1');

        await buttonLabelled(dialog, 'Close').trigger('click');
        await flushPromises();
        expect(findDialog('Message')).toBeUndefined();
    });
});

describe('DashboardDefaultPage', () => {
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
