import { flushPromises } from '@vue/test-utils';
import clockworkApi from '@/api/clockwork-api';
import SchedulesPage from '@/components/views/dashboard/SchedulesPage.vue';
import { answerWith, run, task } from '../../helpers/clockwork';
import { dialogTitled, findDialog } from '../../helpers/dialogs';
import { buttonLabelled, fieldLabelled, hintOf, inputLabelled } from '../../helpers/fields';
import { apiError, serviceRefusal } from '../../helpers/http-errors';
import { lastMessage } from '../../helpers/notifications';
import { mountPage, rowsOf } from '../../helpers/pages';

vi.mock('@/api/clockwork-api');

const press = async (wrapper, label) => {
    await buttonLabelled(wrapper, label).trigger('click');
    await flushPromises();
};
const type = async (dialog, label, value) => {
    await inputLabelled(dialog, label).setValue(value);
    await flushPromises();
};

describe('SchedulesPage', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        answerWith(clockworkApi, { tasks: [task()] });
    });

    afterEach(() => {
        vi.resetAllMocks();
        vi.restoreAllMocks();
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
            'Run now', 'Pause', 'Edit', 'Delete', 'Already running', 'Resume', 'Edit', 'Delete',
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
        fieldLabelled(dialog, 'Action');
        wrapper.findComponent({ name: 'FrSelect' }).vm.$emit('update:modelValue', 'TEST_FAIL');
        await type(dialog, 'Cron', '61 * * * *');
        expect(hintOf(dialog, 'Cron')).toBe('minutes part must be >= 0 and <= 59');
        expect(buttonLabelled(dialog, 'Add').attributes('disabled')).toBeDefined();

        await type(dialog, 'Cron', '0 * * * *');
        expect(dialog.find('.cron-description').text()).toBe('Every hour');
        await press(dialog, 'Add');

        expect(clockworkApi.createTask).toHaveBeenCalledWith({
            name: 'hourly', action: 'TEST_FAIL', cron: '0 * * * *', timeZone: 'America/New_York', enabled: true,
        });
        expect(findDialog('Add Schedule')).toBeUndefined();
        expect(lastMessage()).toEqual({ color: 'success', text: 'Schedule added' });
        expect(clockworkApi.listTasks).toHaveBeenCalledTimes(2);
    });

    it("keeps the dialog open with the service's reason when it refuses a save", async () => {
        clockworkApi.updateTask.mockRejectedValue(apiError(400, serviceRefusal('cron never runs')));
        const wrapper = await mountPage(SchedulesPage);
        await press(wrapper, 'Edit nightly');
        const dialog = dialogTitled('Edit Schedule');
        expect(inputLabelled(dialog, 'Name').element.value).toBe('nightly');
        await type(dialog, 'Cron', '0 0 31 2 *');
        await press(dialog, 'Save');

        expect(dialogTitled('Edit Schedule').text()).toContain('cron never runs');
        expect(inputLabelled(dialog, 'Cron').element.value).toBe('0 0 31 2 *');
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
