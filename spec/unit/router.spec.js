import { createMemoryHistory, createRouter } from 'vue-router';
import { routes } from '@/router';

it.each([
    ['/', 'DashboardDefaultPage'],
    ['/dashboard', 'DashboardDefaultPage'],
    ['/dashboard/schedules', 'SchedulesPage'],
    ['/dashboard/runs', 'RunsPage'],
    ['/dashboard/queue', 'QueuePage'],
    ['/dashboard/nope', 'DashboardNotFound'],
    ['/nope', 'NotFound'],
])('%s shows %s', async (path, name) => {
    const router = createRouter({ history: createMemoryHistory(), routes });
    await router.push(path);

    expect(router.currentRoute.value.name).toBe(name);
});
