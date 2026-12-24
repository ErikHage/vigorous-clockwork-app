import { flushPromises } from '@vue/test-utils';
import clockworkApi from '@/api/clockwork-api';
import SchedulesPage from '@/components/views/dashboard/SchedulesPage.vue';
import { answerWith, oneOff, run, task } from '../../helpers/clockwork';
import { dialogTitled, findDialog } from '../../helpers/dialogs';
import { buttonLabelled, hintOf, inputLabelled } from '../../helpers/fields';
import { apiError, serviceRefusal } from '../../helpers/http-errors';
import { lastMessage } from '../../helpers/notifications';
import { mountPage, rowsOf } from '../../helpers/pages';

vi.mock('@/api/clockwork-api');

const press = async (wrapper, label) => {
    await buttonLabelled(wrapper, label).trigger('click');
    await flushPromises();
};
// Long enough for a preview to be asked for, and no page refresh
const settle = async () => {
    vi.advanceTimersByTime(400);
    await flushPromises();
};
const type = async (dialog, label, value) => {
    await inputLabelled(dialog, label).setValue(value);
    await flushPromises();
};

const choose = async (wrapper, label, value) => {
    wrapper.findAllComponents({ name: 'FrSelect' }).find(each => each.props('label') === label).vm.$emit('update:modelValue', value);
    await flushPromises();
};
const often = (wrapper, value) => choose(wrapper, 'How often', value);

describe('SchedulesPage', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        answerWith(clockworkApi, { tasks: [task()] });
    });

    afterEach(() => {
        vi.resetAllMocks();
        vi.restoreAllMocks();
        vi.useRealTimers();
        document.body.innerHTML = '';
    });

    it('lists the schedules, saying what each cron means and how each stands', async () => {
        answerWith(clockworkApi, {
            tasks: [
                task(),
                task({ taskId: 't-2', name: 'paused', enabled: false, nextRunAt: null, lastRun: run({ result: 'FAILED' }) }),
                task({ taskId: 't-3', name: 'busy', running: true }),
            ],
        });
        const rows = rowsOf(await mountPage(SchedulesPage), 'Schedules');

        expect(rows[0].slice(0, 6)).toEqual([
            'nightly', 'LOG_HEARTBEAT', 'At 02:00 AM0 2 * * * (America/New_York)', 'Dec 24, 2026, 2:00 AM', 'Never run', 'Active',
        ]);
        expect(rows[1].slice(3, 6)).toEqual(['—', 'Failed', 'Paused']);
        expect(rows[2][5]).toBe('Running');
    });

    it('explains each action in a tooltip, by what it would do now', async () => {
        answerWith(clockworkApi, { tasks: [task(), task({ taskId: 't-2', name: 'busy', enabled: false, running: true })] });
        const wrapper = await mountPage(SchedulesPage);

        expect(wrapper.findAllComponents({ name: 'FrTooltip' }).map(tooltip => tooltip.props('text'))).toEqual([
            'Run now', 'Pause', 'Edit', 'Duplicate', 'Delete',
            'Stop', 'Resume', 'Edit', 'Duplicate', 'Delete',
        ]);
    });

    it('says when there are none, and when they could not be loaded', async () => {
        answerWith(clockworkApi);
        expect((await mountPage(SchedulesPage)).find('tbody').text()).toBe('No schedules');

        clockworkApi.listTasks.mockRejectedValue(apiError(500));
        expect((await mountPage(SchedulesPage)).find('.fr-alert').text()).toContain("Couldn't load the schedules.");
    });

    it('describes the cron as it is typed, and adds only once every field is good', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Add');
        const dialog = dialogTitled('Add Schedule');
        await type(dialog, 'Name', ' hourly ');
        await choose(wrapper, 'Action', 'TEST_FAIL');
        await often(wrapper, 'custom');
        await type(dialog, 'Cron', '61 * * * *');
        expect(hintOf(dialog, 'Cron')).toBe('minutes part must be >= 0 and <= 59');
        expect(buttonLabelled(dialog, 'Add').attributes('disabled')).toBeDefined();

        await type(dialog, 'Cron', '0 * * * *');
        expect(dialog.find('.cron-note').text()).toBe('Every hour');
        await press(dialog, 'Add');

        expect(clockworkApi.createTask).toHaveBeenCalledWith({
            name: 'hourly', action: 'TEST_FAIL', settings: {}, cron: '0 * * * *', timeZone: 'America/New_York', enabled: true,
            timeoutSeconds: 300, retries: 0,
        });
        expect(findDialog('Add Schedule')).toBeUndefined();
        expect(lastMessage()).toEqual({ color: 'success', text: 'Schedule added' });
        expect(clockworkApi.listTasks).toHaveBeenCalledTimes(2);
    });

    it('makes the cron from plain choices, and shows it', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Add');
        const dialog = dialogTitled('Add Schedule');
        const says = () => dialog.find('.cron-note').text();
        const canAdd = () => buttonLabelled(dialog, 'Add').attributes('disabled') === undefined;
        await type(dialog, 'Name', 'plain');
        await choose(wrapper, 'Action', 'TEST_FAIL');
        expect(says()).toBe('As a cron: 0 9 * * *');
        expect(canAdd()).toBe(true);

        await often(wrapper, 'hours');
        await type(dialog, 'Minutes past the hour', '75');
        expect(hintOf(dialog, 'Minutes past the hour')).toBe('A whole number from 0 to 59');
        expect(canAdd()).toBe(false);

        await often(wrapper, 'weekly');
        const tick = days => {
            wrapper.findComponent({ name: 'FrCheckboxGroup' }).vm.$emit('update:modelValue', days);
            return flushPromises();
        };
        await tick([]);
        expect(dialog.text()).toContain('Pick at least one day');
        expect(canAdd()).toBe(false);
        await tick([0, 6]);
        expect(says()).toBe('As a cron: 0 9 * * 0,6');
        await press(dialog, 'Add');

        expect(clockworkApi.createTask).toHaveBeenCalledWith(expect.objectContaining({ cron: '0 9 * * 0,6' }));
    });

    it('opens a cron it has no choices for as it is, and starts a custom one from the choices made', async () => {
        answerWith(clockworkApi, { tasks: [task({ cron: '0 9 13 * 5' }), task({ taskId: 't-2', name: 'plain', cron: '30 4 1 * *' })] });
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Edit nightly');
        expect(inputLabelled(dialogTitled('Edit Schedule'), 'Cron').element.value).toBe('0 9 13 * 5');
        await press(dialogTitled('Edit Schedule'), 'Cancel');

        await press(wrapper, 'Edit plain');
        expect(inputLabelled(dialogTitled('Edit Schedule'), 'Time').element.value).toBe('4:30 AM');
        await often(wrapper, 'custom');
        expect(inputLabelled(dialogTitled('Edit Schedule'), 'Cron').element.value).toBe('30 4 1 * *');
    });

    it("keeps the dialog open with the service's reason when it refuses a save", async () => {
        clockworkApi.updateTask.mockRejectedValue(apiError(400, serviceRefusal('cron never runs')));
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Edit nightly');
        const dialog = dialogTitled('Edit Schedule');
        expect(inputLabelled(dialog, 'Name').element.value).toBe('nightly');
        await often(wrapper, 'custom');
        await type(dialog, 'Cron', '0 0 31 2 *');
        await press(dialog, 'Save');

        expect(dialogTitled('Edit Schedule').text()).toContain('cron never runs');
        expect(inputLabelled(dialog, 'Cron').element.value).toBe('0 0 31 2 *');
    });

    it('shows the next runs of a cron, in its own time zone, once typing stops', async () => {
        clockworkApi.previewRuns.mockResolvedValue(['2026-12-25T02:00:00Z', '2026-12-26T02:00:00Z']);
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Add');
        const dialog = dialogTitled('Add Schedule');
        await often(wrapper, 'custom');
        await type(dialog, 'Cron', '0 21 * * *');
        await type(dialog, 'Cron', '0 21 * * 1-5');
        expect(clockworkApi.previewRuns).not.toHaveBeenCalled();
        await settle();

        expect(clockworkApi.previewRuns.mock.calls).toEqual([['0 21 * * 1-5', 'America/New_York']]);
        expect(dialog.find('[aria-label="Next runs"]').text()).toContain('Thu, Dec 24, 2026, 9:00 PM');

        await type(dialog, 'Cron', '0 22 * * *');
        expect(dialog.find('[aria-label="Next runs"]').exists()).toBe(false);
    });

    it('will not add a cron the service says never runs, but does without a preview it cannot get', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Edit nightly');
        const dialog = dialogTitled('Edit Schedule');

        await often(wrapper, 'custom');
        clockworkApi.previewRuns.mockRejectedValue(apiError(400, serviceRefusal('cron never runs')));
        await type(dialog, 'Cron', '0 0 31 2 *');
        await settle();
        expect(hintOf(dialog, 'Cron')).toBe('cron never runs');
        expect(buttonLabelled(dialog, 'Save').attributes('disabled')).toBeDefined();

        clockworkApi.previewRuns.mockRejectedValue(apiError(null));
        await type(dialog, 'Cron', '0 5 * * *');
        await settle();
        expect(buttonLabelled(dialog, 'Save').attributes('disabled')).toBeUndefined();
    });

    it('adds one that runs once, at a time in this time zone', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Add');
        const dialog = dialogTitled('Add Schedule');
        await type(dialog, 'Name', 'tidy up');
        wrapper.findComponent({ name: 'FrSelect' }).vm.$emit('update:modelValue', 'TEST_FAIL');
        await press(dialog, 'Once');
        const pick = async (day, time) => {
            wrapper.findComponent({ name: 'FrDateField' }).vm.$emit('update:modelValue', day);
            wrapper.findComponent({ name: 'FrTimeField' }).vm.$emit('update:modelValue', time);
            await flushPromises();
        };
        expect(buttonLabelled(dialog, 'Add').attributes('disabled')).toBeDefined();

        await pick('2020-01-01', '09:30');
        expect(dialog.text()).toContain('That time has passed');
        expect(buttonLabelled(dialog, 'Add').attributes('disabled')).toBeDefined();

        await pick('2126-01-01', '09:30');
        await type(dialog, 'Time limit', '60');
        await type(dialog, 'Retries', '11');
        expect(hintOf(dialog, 'Retries')).toBe('A whole number from 0 to 10');
        await type(dialog, 'Retries', '2');
        await press(dialog, 'Add');

        expect(clockworkApi.createTask).toHaveBeenCalledWith({
            name: 'tidy up', action: 'TEST_FAIL', settings: {}, runAt: '2126-01-01T14:30:00.000Z', enabled: true, timeoutSeconds: 60,
            retries: 2,
        });
    });

    it('keeps the seconds of a one-off whose time an edit leaves alone', async () => {
        answerWith(clockworkApi, { tasks: [oneOff()] });
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Edit once');
        await type(dialogTitled('Edit Schedule'), 'Name', 'renamed');
        await press(dialogTitled('Edit Schedule'), 'Save');

        expect(clockworkApi.updateTask).toHaveBeenCalledWith('t-9', expect.objectContaining({
            name: 'renamed', runAt: '2126-12-24T14:30:15Z',
        }));
    });

    it('shows a one-off that has run as done, which can be edited but not resumed', async () => {
        const past = { runAt: '2026-01-02T15:00:00Z', enabled: false, nextRunAt: null };
        answerWith(clockworkApi, { tasks: [oneOff({ ...past, lastRun: run() }), oneOff({ ...past, taskId: 't-8', name: 'never' })] });
        const wrapper = await mountPage(SchedulesPage);
        const rows = rowsOf(wrapper, 'Schedules');

        expect(rows.map(row => row[5])).toEqual(['Done', 'Paused']);
        expect(rows[0][2]).toBe('OnceJan 2, 2026, 10:00 AM');
        expect(buttonLabelled(wrapper, 'Resume once').attributes('disabled')).toBeDefined();
        expect(buttonLabelled(wrapper, 'Edit once').attributes('disabled')).toBeUndefined();
    });

    it('adds a copy, starting from all of its settings but a time that has gone', async () => {
        answerWith(clockworkApi, {
            tasks: [task({ settings: { text: 'hi' }, timeoutSeconds: 9, retries: 3, enabled: false }), oneOff({ runAt: '2026-01-02T15:00:00Z', enabled: false })],
        });
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Duplicate nightly');
        await press(dialogTitled('Add Schedule'), 'Add');

        expect(clockworkApi.createTask).toHaveBeenCalledWith({
            name: 'nightly copy', action: 'LOG_HEARTBEAT', settings: { text: 'hi' }, cron: '0 2 * * *', timeZone: 'America/New_York',
            timeoutSeconds: 9, retries: 3, enabled: false,
        });

        await press(wrapper, 'Duplicate once');
        expect(inputLabelled(dialogTitled('Add Schedule'), 'Time').element.value).toBe('');
        await press(dialogTitled('Add Schedule'), 'Cancel');

        await press(wrapper, 'Add');
        expect(inputLabelled(dialogTitled('Add Schedule'), 'Name').element.value).toBe('');
    });

    it('pauses everything, and resumes it', async () => {
        const wrapper = await mountPage(SchedulesPage);
        clockworkApi.getScheduler.mockResolvedValue({ paused: true });
        await press(wrapper, 'Pause all');

        expect(clockworkApi.setPaused).toHaveBeenLastCalledWith(true);
        expect(wrapper.find('.fr-alert').text()).toContain('Everything is paused');
        expect(rowsOf(wrapper, 'Schedules')[0].slice(3, 6)).toEqual(['—', 'Never run', 'Active']);

        await press(wrapper, 'Resume all');
        expect(clockworkApi.setPaused).toHaveBeenLastCalledWith(false);
        expect(lastMessage().text).toBe('Resumed everything');
    });

    it('asks before it deletes', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Delete nightly');
        const dialog = dialogTitled('Delete this schedule?');
        expect(dialog.text()).toContain('nightly');
        expect(clockworkApi.deleteTask).not.toHaveBeenCalled();

        await press(dialog, 'Delete');

        expect(clockworkApi.deleteTask).toHaveBeenCalledWith('t-1');
        expect(findDialog('Delete this schedule?')).toBeUndefined();
    });

    it('runs one now, and says why when it cannot', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Run nightly now');
        expect(clockworkApi.runTask).toHaveBeenCalledWith('t-1');
        expect(lastMessage()).toEqual({ color: 'success', text: 'Started nightly' });

        clockworkApi.runTask.mockRejectedValue(apiError(409, serviceRefusal('Task is already running')));
        await press(wrapper, 'Run nightly now');
        expect(lastMessage()).toEqual({ color: 'error', text: "Couldn't run nightly: Task is already running" });
    });

    it('asks for what the chosen action takes, and starts afresh when another is chosen', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Edit nightly');
        const dialog = dialogTitled('Edit Schedule');
        const canSave = () => buttonLabelled(dialog, 'Save').attributes('disabled') === undefined;
        expect(inputLabelled(dialog, 'Text').element.value).toBe('Heartbeat');

        await choose(wrapper, 'Action', 'TEST_SLOW');
        expect(inputLabelled(dialog, 'Seconds').element.value).toBe('5');
        await type(dialog, 'Seconds', '');
        expect(canSave()).toBe(false);
        await type(dialog, 'Seconds', '7');
        await press(dialog, 'Save');
        expect(clockworkApi.updateTask).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ action: 'TEST_SLOW', settings: { seconds: 7 } }));

        await press(wrapper, 'Edit nightly');
        await choose(wrapper, 'Action', 'QUEUE_MESSAGE');
        expect(canSave()).toBe(false);
        await choose(wrapper, 'Type', 'LOG');
        await type(dialog, 'Content', 'from a schedule');
        await press(dialog, 'Save');
        expect(clockworkApi.updateTask).toHaveBeenLastCalledWith('t-1', expect.objectContaining({
            action: 'QUEUE_MESSAGE', settings: { type: 'LOG', content: 'from a schedule' },
        }));
    });

    it('adds one that calls an address, and keeps it open with the reason when that is not allowed', async () => {
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Edit nightly');
        const dialog = dialogTitled('Edit Schedule');
        await choose(wrapper, 'Action', 'CALL_URL');
        await type(dialog, 'URL', 'http://localhost:3000/health');
        await type(dialog, 'Expected text', 'UP');
        clockworkApi.updateTask.mockRejectedValueOnce(apiError(400, serviceRefusal('http://localhost:3000 is not an allowed address')));

        await press(dialog, 'Save');

        expect(clockworkApi.updateTask).toHaveBeenLastCalledWith('t-1', expect.objectContaining({
            action: 'CALL_URL', settings: {
                url: 'http://localhost:3000/health', method: 'GET', expectedStatus: 200, expectedText: 'UP', body: '',
            },
        }));
        expect(dialogTitled('Edit Schedule').text()).toContain('http://localhost:3000 is not an allowed address');
    });

    it('runs one after another, never after itself', async () => {
        answerWith(clockworkApi, { tasks: [task(), task({ taskId: 't-2', name: 'report', cron: null, timeZone: null, runAfter: 't-1', nextRunAt: null })] });
        const wrapper = await mountPage(SchedulesPage);
        expect(rowsOf(wrapper, 'Schedules')[1].slice(2, 6)).toEqual(['After nightly', '—', 'Never run', 'Active']);

        await press(wrapper, 'Add');
        const dialog = dialogTitled('Add Schedule');
        await type(dialog, 'Name', 'tidy up');
        await choose(wrapper, 'Action', 'TEST_FAIL');
        await press(dialog, 'After another');
        expect(buttonLabelled(dialog, 'Add').attributes('disabled')).toBeDefined();
        await choose(wrapper, 'After', 't-2');
        await press(dialog, 'Add');
        expect(clockworkApi.createTask).toHaveBeenCalledWith({
            name: 'tidy up', action: 'TEST_FAIL', settings: {}, runAfter: 't-2', timeoutSeconds: 300, retries: 0, enabled: true,
        });

        await press(wrapper, 'Edit report');
        const after = wrapper.findAllComponents({ name: 'FrSelect' }).find(each => each.props('label') === 'After');
        expect(after.props('modelValue')).toBe('t-1');
        expect(after.props('options').map(({ name }) => name)).toEqual(['nightly']);
    });

    it('stops a run under way', async () => {
        answerWith(clockworkApi, { tasks: [task({ running: true })] });
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Stop nightly');

        expect(clockworkApi.stopTask).toHaveBeenCalledWith('t-1');
        expect(lastMessage()).toEqual({ color: 'success', text: 'Stopping nightly' });
    });

    it('pauses a schedule, and resumes a paused one', async () => {
        const wrapper = await mountPage(SchedulesPage);
        clockworkApi.listTasks.mockResolvedValue([task({ enabled: false })]);
        await press(wrapper, 'Pause nightly');
        expect(clockworkApi.updateTask).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ enabled: false }));

        await press(wrapper, 'Resume nightly');
        expect(clockworkApi.updateTask).toHaveBeenLastCalledWith('t-1', expect.objectContaining({ enabled: true }));
        expect(lastMessage().text).toBe('Resumed nightly');
    });
});
