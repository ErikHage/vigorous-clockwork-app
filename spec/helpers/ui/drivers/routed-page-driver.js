import { expectUrl, expectVisible } from './assertions';
import { openPath, urlOf } from './urls';

/** What every page has, as Playwright sees it: its URL, and its title as the page's heading. */
export function createRoutedPageDriver(page, { title, path }) {
    return {
        /** Goes to the page's URL. */
        async open() {
            await openPath(page, path);
        },

        /** Follows the page's link in the side drawer. */
        async openFromTheDrawer() {
            await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: title }).click();
        },

        async isShown() {
            const what = `showing the ${title} page`;

            await expectUrl(page, urlOf(path), what);
            await expectVisible(page.getByRole('main').getByRole('heading', { name: title, exact: true }), what);
        },

        async refresh() {
            await page.getByRole('button', { name: 'Refresh' }).click();
        },
    };
}
