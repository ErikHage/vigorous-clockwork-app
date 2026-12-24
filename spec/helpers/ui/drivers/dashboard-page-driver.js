import { expectText, expectVisible } from './assertions';
import { createRoutedPageDriver } from './routed-page-driver';
import { openPath } from './urls';

export function createDashboardPageDriver(page) {
    const itemIn = (list, name) => page.getByRole('list', { name: list }).getByRole('listitem').filter({ hasText: name });

    return {
        ...createRoutedPageDriver(page, { title: 'Dashboard', path: 'dashboard' }),

        async openTheApp() {
            await openPath(page, '');
        },

        async listsNextRunOf(name) {
            await expectVisible(itemIn('Next runs', name), `listing ${name} among the next runs`);
        },

        async listsFailureOf(name) {
            await expectVisible(itemIn('Recent failures', name), `listing ${name} among the recent failures`);
        },

        async showsTheCounts() {
            const main = page.getByRole('main');

            for (const label of ['High priority waiting', 'Low priority waiting', 'Capacity']) {
                await expectText(main.getByText(label).locator('xpath=following-sibling::*[1]'), /^[\d,]+$/, `showing ${label}`);
            }
        },
    };
}
