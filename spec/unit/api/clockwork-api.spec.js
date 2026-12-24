import axios from 'axios';
import clockworkApi from '@/api/clockwork-api';
import { httpError, noAnswer, serviceRefusal } from '../../helpers/http-errors';

vi.mock('axios', async importOriginal => (await import('../../helpers/axios-mock')).axiosWithMockedRequests(importOriginal));

const base = 'https://api.test/vigilant';

describe('clockwork-api', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it.each([
        ['listTasks', '/scheduled-tasks', { tasks: ['a'] }, ['a']],
        ['listRuns', '/task-runs', { runs: ['b'] }, ['b']],
        ['listActions', '/actions', { actions: ['c'] }, ['c']],
        ['getScheduler', '/scheduler', { paused: true }, { paused: true }],
        ['getQueue', '/queue', { capacity: 5 }, { capacity: 5 }],
        ['listProcessed', '/queue/processed', { messages: ['d'] }, ['d']],
    ])('%s reads %s', async (call, path, data, expected) => {
        axios.get.mockResolvedValue({ data });

        expect(await clockworkApi[call]()).toEqual(expected);
        expect(axios.get).toHaveBeenCalledWith(base + path);
    });

    it('adds, changes, deletes and runs a schedule', async () => {
        axios.post.mockResolvedValue({ data: { taskId: 't' } });
        axios.put.mockResolvedValue({ data: { taskId: 't' } });

        await clockworkApi.createTask({ name: 'n' });
        await clockworkApi.updateTask('a/b', { name: 'm' });
        await clockworkApi.runTask('a/b');
        await clockworkApi.deleteTask('a/b');

        expect(axios.post.mock.calls).toEqual([
            [`${base}/scheduled-tasks`, { name: 'n' }], [`${base}/scheduled-tasks/a%2Fb/run`],
        ]);
        expect(axios.put).toHaveBeenCalledWith(`${base}/scheduled-tasks/a%2Fb`, { name: 'm' });
        expect(axios.delete).toHaveBeenCalledWith(`${base}/scheduled-tasks/a%2Fb`);
    });

    it('previews a cron, and pauses everything', async () => {
        axios.get.mockResolvedValue({ data: { nextRuns: ['x'] } });

        expect(await clockworkApi.previewRuns('0 9 * * *', 'UTC')).toEqual(['x']);
        expect(axios.get).toHaveBeenCalledWith(`${base}/next-runs`, { params: { cron: '0 9 * * *', timeZone: 'UTC' } });

        await clockworkApi.setPaused(true);
        expect(axios.put).toHaveBeenCalledWith(`${base}/scheduler`, { paused: true });
    });

    it("rejects with the service's status and reason", async () => {
        axios.post.mockRejectedValue(httpError(400, serviceRefusal('cron is required')));

        await expect(clockworkApi.createTask({})).rejects.toMatchObject({
            name: 'ApiError', status: 400, data: { response: 'cron is required' },
        });
    });

    it('rejects with no status when nothing answers', async () => {
        axios.get.mockRejectedValue(noAnswer());

        await expect(clockworkApi.listTasks()).rejects.toMatchObject({ name: 'ApiError', status: null });
    });
});
