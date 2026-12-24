import { parseDslArgs } from '@feral-auth/ts-simple-dsl';

/** The steps every page has, to spread into its page object. None takes parameters. */
export function routedPageSteps(driver) {
    return {
        /** Goes to the page's URL. */
        async open(...args) {
            parseDslArgs(args, {});
            await driver.open();
        },

        /** Follows the page's link in the side drawer. */
        async openFromTheDrawer(...args) {
            parseDslArgs(args, {});
            await driver.openFromTheDrawer();
        },

        async checkIsShown(...args) {
            parseDslArgs(args, {});
            await driver.isShown();
        },

        /** Presses Refresh. */
        async refresh(...args) {
            parseDslArgs(args, {});
            await driver.refresh();
        },
    };
}
