export const clockworkServiceUrl = import.meta.env.VITE_VIGOROUS_CLOCKWORK_SERVICE_BASE_URL;
export const assetBasePath = import.meta.env.VITE_ASSET_BASE_PATH;

export const views = {
    dashboard: {
        name: 'DashboardPage',
        path: '/dashboard',
        children: {
            default: {
                name: 'DashboardDefaultPage',
                path: '',
            },
            schedules: {
                name: 'SchedulesPage',
                path: 'schedules',
            },
            runs: {
                name: 'RunsPage',
                path: 'runs',
            },
            queue: {
                name: 'QueuePage',
                path: 'queue',
            },
            // any other path under the dashboard
            notFound: {
                name: 'DashboardNotFound',
                path: ':pathMatch(.*)*',
            },
        },
    },
    // any other path
    notFound: {
        name: 'NotFound',
        path: '/:pathMatch(.*)*',
    },
};
