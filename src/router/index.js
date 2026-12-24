import { createRouter, createWebHistory, RouterView } from 'vue-router';

import { views } from '@/utils/constants';

import DashboardDefaultPage from "@/components/views/dashboard/DashboardDefaultPage.vue";
import SchedulesPage from "@/components/views/dashboard/SchedulesPage.vue";
import RunsPage from "@/components/views/dashboard/RunsPage.vue";
import QueuePage from "@/components/views/dashboard/QueuePage.vue";
import NotFoundPage from "@/components/views/NotFoundPage.vue";

const { children } = views.dashboard;

// Every page that will need someone signed on is under the dashboard, as in the other feral apps,
// so their guard can go on that one route (FUTURE_WORK.md)
export const routes = [
    { path: '/', redirect: views.dashboard.path },
    {
        path: views.dashboard.path,
        component: RouterView,
        children: [
            { ...children.default, component: DashboardDefaultPage },
            { ...children.schedules, component: SchedulesPage },
            { ...children.runs, component: RunsPage },
            { ...children.queue, component: QueuePage },
            { ...children.notFound, component: NotFoundPage },
        ],
    },
    { ...views.notFound, component: NotFoundPage },
];

export default createRouter({
    history: createWebHistory('/apps/vigorous-clockwork/'),
    routes,
});
