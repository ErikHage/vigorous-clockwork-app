import { optional, parseDslArgs, required } from '@feral-auth/ts-simple-dsl';

import { alias } from '../params';
import { routedPageSteps } from './routed-page';

export function createQueuePage(world, driver) {
    const capitalised = text => text[0].toUpperCase() + text.slice(1);
    const messageIn = args => world.messageNamed(parseDslArgs(args, { message: alias() }).message);

    return {
        ...routedPageSteps(driver),

        /** The page opens on waiting. `tab`: waiting, processed or failed. */
        async showTab(...args) {
            const { tab } = parseDslArgs(args, { tab: required().allowedValues('waiting', 'processed', 'failed') });
            await driver.showTab(capitalised(tab));
        },

        /** Sends a LOG message through the dialog. `message`, `content`, and optionally `key`. */
        async sendMessage(...args) {
            const params = parseDslArgs(args, { message: alias(), content: required(), key: optional() });
            const content = world.contentFor(params.message, params.content);
            const key = params.key && world.contentFor(params.message, params.key);
            world.nameMessage(params.message, await driver.send({ type: 'LOG', content, key }));
        },

        /** Sends it again with the key it was sent with: the page says it isn't queued twice. `message`. */
        async checkRepeatIsNotQueued(...args) {
            await driver.sendsOnlyOnce(messageIn(args));
        },

        /** Listed on the waiting tab, and counted. `message`, `state`: waiting or to be retried. */
        async checkMessageWaiting(...args) {
            const params = parseDslArgs(args, { message: alias(), state: required().allowedValues('waiting', 'to be retried') });
            const message = world.messageNamed(params.message);
            await driver.showsAsWaiting(message);
            await driver.standsAs(message, capitalised(params.state));
            await driver.counts(params.state === 'waiting' ? 'Low priority waiting' : 'To be retried');
        },

        /** On the processed tab. `message`, `result`: processed, failed or cancelled. */
        async checkMessageFinished(...args) {
            const params = parseDslArgs(args, { message: alias(), result: required().allowedValues('processed', 'failed', 'cancelled') });
            await driver.showsAsFinished(world.messageNamed(params.message), capitalised(params.result));
        },

        /** On the failed tab, with why. `message`. */
        async checkMessageFailed(...args) {
            await driver.showsAsFailed(messageIn(args));
        },

        /** On the failed tab, only after a step that took it off. `message`. */
        async checkMessageNoLongerFailed(...args) {
            await driver.noLongerShowsAsFailed(messageIn(args));
        },

        /** Cancels a waiting message, through the question asked first. `message`. */
        async cancelMessage(...args) {
            await driver.cancel(messageIn(args));
        },

        /** Resends a failed message with other content. `message`, `content`. */
        async resendMessage(...args) {
            const params = parseDslArgs(args, { message: alias(), content: required() });
            const message = world.messageNamed(params.message);
            const content = world.contentFor(params.message, params.content);
            await driver.resend(message, content);
            world.nameMessage(params.message, { ...message, content });
        },

        /** Discards a failed message, through the question asked first. `message`. */
        async discardMessage(...args) {
            await driver.discard(messageIn(args));
        },

        /** Only in a test tagged @alone. No parameters. */
        async pauseQueue(...args) {
            parseDslArgs(args, {});
            world.resumeEverythingAtCleanup();
            await driver.pause();
        },

        /** No parameters. */
        async resumeQueue(...args) {
            parseDslArgs(args, {});
            await driver.resume();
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
