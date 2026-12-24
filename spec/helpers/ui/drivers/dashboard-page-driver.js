import { expectEventually, expectText, expectVisible } from './assertions';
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

        /** Each total ends in a word, since what the service has done by now is unknown. */
        async showsTheTotals() {
            for (const [title, total] of [['Messages', /[\d,]+ processed/], ['Runs', /[\d,]+ succeeded/]]) {
                await expectVisible(itemIn('Since the service started', title).getByText(total), `totalling the ${title.toLowerCase()}`);
            }
        },

        async showsTheMascot() {
            const main = page.getByRole('main');
            const picture = main.getByAltText(/^A robin/);

            // It isn't fetched until its place is in view
            await main.getByRole('img', { name: /^A robin/ }).first().scrollIntoViewIfNeeded();
            await expectVisible(picture, 'showing the mascot');
            await expectEventually(() => picture.evaluate(img => img.naturalWidth > 0), 'a picture that loads', 'loading the mascot');
        },

        async showsTheCounts() {
            const main = page.getByRole('main');

            for (const label of ['High priority waiting', 'Low priority waiting', 'Capacity']) {
                await expectText(main.getByText(label).locator('xpath=following-sibling::*[1]'), /^[\d,]+$/, `showing ${label}`);
            }
        },
    };
}
