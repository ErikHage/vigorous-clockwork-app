import { expectEventually, expectHidden, expectText, expectThat, expectVisible } from './assertions';
import { createRoutedPageDriver } from './routed-page-driver';
import { chooseOption } from './select';
import { says } from './toast';

const SHOWN = 80;

export function createQueuePageDriver(page) {
    const rowOf = (table, { messageId }) => page.getByRole('table', { name: table, exact: true }).getByRole('row')
        .filter({ has: page.getByRole('button', { name: `View message ${messageId}` }) });
    const dialog = page.getByRole('dialog', { name: /^Message/ });
    const sendDialog = page.getByRole('dialog', { name: 'Send Message' });
    const resendDialog = page.getByRole('dialog', { name: /^Resend Message/ });
    const headerButton = label => page.getByRole('main').getByRole('button', { name: label, exact: true });
    const queueIsPaused = page.getByRole('main').getByText('The queue is paused');
    const press = (table, { messageId }, action) => rowOf(table, { messageId })
        .getByRole('button', { name: `${action} message ${messageId}` }).click();
    const agree = async (title, message, label) => {
        const asking = page.getByRole('dialog', { name: title });
        await expectVisible(asking.getByText(message.content), `asking about message ${message.messageId}`);
        await asking.getByRole('button', { name: label, exact: true }).click();
    };
    const fillInAndSend = async ({ type, content, key }) => {
        await headerButton('Send').click();
        await chooseOption(page, sendDialog.getByRole('combobox', { name: /^Type/ }), type);
        await sendDialog.getByLabel('Content').fill(content);
        await sendDialog.getByLabel('Key').fill(key ?? '');
        await sendDialog.getByRole('button', { name: 'Send', exact: true }).click();
    };

    return {
        ...createRoutedPageDriver(page, { title: 'Queue', path: 'dashboard/queue' }),

        async showTab(name) {
            await page.getByRole('tab', { name, exact: true }).click();
        },

        async showsAsWaiting(message) {
            await expectVisible(rowOf('Waiting', message), `showing message ${message.messageId} as waiting`);
        },

        /** Its state is as the page words it. */
        async standsAs(message, state) {
            await expectText(rowOf('Waiting', message).getByRole('cell').nth(4), state, `showing how message ${message.messageId} stands`);
        },

        /** Sends it through the dialog, and returns it with the id the service gave it. */
        async send(message) {
            const answer = page.waitForResponse(response => response.url().endsWith('/messages/enqueue') && response.request().method() === 'POST');
            await fillInAndSend(message);
            await says(page, 'Message sent');
            const { messageId } = await (await answer).json();
            return { ...message, messageId };
        },

        async sendsOnlyOnce(message) {
            await fillInAndSend(message);
            await says(page, 'Already sent with that key: not queued again');
        },

        async cancel(message) {
            await press('Waiting', message, 'Cancel');
            await agree('Cancel this message?', message, 'Cancel message');
            await says(page, 'Message cancelled');
        },

        async resend(message, content) {
            await press('Failed', message, 'Resend');
            await resendDialog.getByLabel('Content').fill(content);
            await resendDialog.getByRole('button', { name: 'Resend', exact: true }).click();
            await says(page, 'Message queued again');
        },

        async discard(message) {
            await press('Failed', message, 'Discard');
            await agree('Discard this message?', message, 'Discard');
            await says(page, 'Message discarded');
        },

        async pause() {
            await headerButton('Pause queue').click();
            await expectVisible(queueIsPaused, 'pausing the queue');
        },

        async resume() {
            await headerButton('Resume queue').click();
            await expectHidden(queueIsPaused, 'resuming the queue');
        },

        /** The page comes to show a message that fails again at its next refresh. */
        async showsAsFailed(message) {
            const what = `showing message ${message.messageId} as failed`;

            await expectText(rowOf('Failed', message).getByRole('cell').nth(3), message.content, what, 12_000);
            await expectVisible(rowOf('Failed', message).getByText('TEST_FAIL always fails'), `${what}, and why`);
        },

        /** Only right after a step that took it off the list: before that, an empty page would pass too. */
        async noLongerShowsAsFailed(message) {
            await expectHidden(rowOf('Failed', message), `no longer showing message ${message.messageId} as failed`);
        },

        /** The counts are read together with the list, so one that shows a message counts it. */
        async counts(label) {
            const count = page.getByRole('main').getByText(label, { exact: true }).first().locator('xpath=following-sibling::*[1]');

            await expectEventually(async () => Number(await count.textContent()) > 0, 'a count above 0', `counting "${label}"`);
        },

        /** `result` is as the page words it. Shown at the page's next refresh, if not before. */
        async showsAsFinished(message, result) {
            const what = `showing message ${message.messageId} as ${result}`;

            await expectText(rowOf('Recently processed', message).getByRole('cell').nth(4), result, what, 12_000);
        },

        async cutsShort(message) {
            const what = `cutting the content of message ${message.messageId} short`;

            expectThat(message.content.length > SHOWN, `content over ${SHOWN} characters`, message.content.length, what);
            await expectText(rowOf('Recently processed', message).getByRole('cell').nth(3), `${message.content.slice(0, SHOWN)}…`, what);
        },

        /** Hovers over the message's action, and reads its tooltip. */
        async explainsTheAction(message) {
            await rowOf('Recently processed', message).getByRole('button').hover();
            await expectVisible(page.getByRole('tooltip', { name: 'View message', exact: true }),
                `explaining the action of message ${message.messageId}`);
        },

        async openMessage(message) {
            await rowOf('Recently processed', message).getByRole('button').click();
        },

        async showsAllOf(message) {
            const what = `showing all of message ${message.messageId}`;

            await expectVisible(dialog.getByText(message.messageId), what);
            await expectVisible(dialog.getByRole('region', { name: 'Content' }).getByText(message.content), what);
        },
    };
}
