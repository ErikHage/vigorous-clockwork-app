import { views } from './constants';

const { children } = views.dashboard;

/** The path of a page under the dashboard, by its key in `views`. */
export const pathTo = child => `${views.dashboard.path}/${children[child].path}`;

// Every link in the drawer, by section, in order. Each link's value is its route's name
const sections = [
    {
        items: [
            { value: children.default.name, title: 'Dashboard', icon: 'mdi-view-dashboard', to: views.dashboard.path },
        ],
    },
    {
        label: 'Clockwork',
        items: [
            { value: children.schedules.name, title: 'Schedules', icon: 'mdi-calendar-clock', to: pathTo('schedules') },
            { value: children.runs.name, title: 'Runs', icon: 'mdi-history', to: pathTo('runs') },
            { value: children.queue.name, title: 'Queue', icon: 'mdi-tray-full', to: pathTo('queue') },
        ],
    },
];

const links = sections.flatMap(section => section.items);

/** The side drawer's sections, as FrAppShell takes them. */
export function sectionsFor() {
    return sections;
}

/**
 * The drawer link to highlight for a path: the one whose page it is, or one under it. Any other
 * page, such as the not-found page, highlights Dashboard.
 */
export function activeViewFor(path) {
    const link = links.find(item => item.to !== views.dashboard.path
        && (path === item.to || path.startsWith(`${item.to}/`)));
    return link?.value ?? children.default.name;
}
