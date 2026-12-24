import { expectVisible } from './assertions';
import { openPath } from './urls';

export function createUnknownPageDriver(page) {
    return {
        async open(path) {
            await openPath(page, path);
        },

        async isShownAt(path) {
            await expectVisible(page.getByText(`There's no page at /${path}.`), `showing that there's no page at ${path}`);
        },
    };
}
