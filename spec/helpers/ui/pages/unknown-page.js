import { parseDslArgs, required } from '@feral-auth/ts-simple-dsl';

/** The not-found page. Both steps take `path`, from the app's base. */
export function createUnknownPage(world, driver) {
    return {
        async open(...args) {
            await driver.open(parseDslArgs(args, { path: required() }).path);
        },

        async checkIsShownAt(...args) {
            await driver.isShownAt(parseDslArgs(args, { path: required() }).path);
        },
    };
}
