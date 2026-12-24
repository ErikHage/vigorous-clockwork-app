import { createPinia, setActivePinia } from 'pinia';
import clockworkApi from '@/api/clockwork-api';
import { useClockworkStore } from '@/store/clockwork';
import { task } from '../../helpers/clockwork';
import { apiError } from '../../helpers/http-errors';

vi.mock('@/api/clockwork-api');

describe('the clockwork store', () => {
    let store;

    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        setActivePinia(createPinia());
        store = useClockworkStore();
    });

    afterEach(() => {
        vi.resetAllMocks();
        vi.restoreAllMocks();
    });

    it('loads only the parts asked for', async () => {
        clockworkApi.listTasks.mockResolvedValue([task()]);

        await store.load(['tasks']);

        expect(store.tasks).toEqual([task()]);
        expect(store.isLoading('tasks')).toBe(false);
        expect(store.isLoading('runs')).toBe(true);
        expect(clockworkApi.listRuns).not.toHaveBeenCalled();
    });

    it('keeps what it had when a load fails, says so, and stops saying so once one succeeds', async () => {
        clockworkApi.listTasks.mockResolvedValueOnce([task()]).mockRejectedValueOnce(apiError(500)).mockResolvedValueOnce([]);

        await store.load(['tasks']);
        await store.load(['tasks']);
        expect(store.tasks).toEqual([task()]);
        expect(store.errorsOf(['tasks', 'runs'])).toEqual(["Couldn't load the schedules.", null]);

        await store.load(['tasks']);
        expect(store.tasks).toEqual([]);
        expect(store.errorsOf(['tasks'])).toEqual([null]);
    });

    it("drops an answer that comes after a later load's", async () => {
        let answerFirst;
        clockworkApi.listTasks
            .mockReturnValueOnce(new Promise(resolve => { answerFirst = resolve; }))
            .mockResolvedValueOnce([task({ name: 'new' })]);

        const first = store.load(['tasks']);
        await store.load(['tasks']);
        answerFirst([task({ name: 'old' })]);
        await first;

        expect(store.tasks[0].name).toBe('new');
    });

    it('pauses a schedule by sending its settings back, and nothing else of it', async () => {
        await store.setEnabled(task(), false);

        expect(clockworkApi.updateTask).toHaveBeenCalledWith('t-1', {
            name: 'nightly', action: 'LOG_HEARTBEAT', settings: { text: 'Heartbeat' }, cron: '0 2 * * *',
            timeZone: 'America/New_York', runAt: null, runAfter: null, enabled: false,
            timeoutSeconds: 300, retries: 0,
        });
    });
});
