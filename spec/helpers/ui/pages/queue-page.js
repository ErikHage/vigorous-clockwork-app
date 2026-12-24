import { parseDslArgs, required } from '@feral-auth/ts-simple-dsl';

import { alias } from '../params';
import { routedPageSteps } from './routed-page';

export function createQueuePage(world, driver) {
    const messageIn = args => world.messageNamed(parseDslArgs(args, { message: alias() }).message);

    return {
        ...routedPageSteps(driver),

        /** The page opens on waiting. `tab`: waiting or processed. */
        async showTab(...args) {
            const { tab } = parseDslArgs(args, { tab: required().allowedValues('waiting', 'processed') });
            await driver.showTab(tab[0].toUpperCase() + tab.slice(1));
        },

        /** Listed as waiting, and counted. `message`. */
        async checkMessageWaiting(...args) {
            await driver.showsAsWaiting(messageIn(args));
            await driver.countsSomethingWaiting();
        },

        /** `message`. */
        async checkMessageProcessed(...args) {
            await driver.showsAsProcessed(messageIn(args));
        },

        /** Its content is cut short in the table. `message`. */
        async checkContentCutShort(...args) {
            await driver.cutsShort(messageIn(args));
        },

        /** Its action has a tooltip. `message`. */
        async checkActionExplained(...args) {
            await driver.explainsTheAction(messageIn(args));
        },

        /** `message`. */
        async openMessage(...args) {
            await driver.openMessage(messageIn(args));
        },

        /** The open message shows its id and the whole of its content. `message`. */
        async checkWholeMessageShown(...args) {
            await driver.showsAllOf(messageIn(args));
        },
    };
}
