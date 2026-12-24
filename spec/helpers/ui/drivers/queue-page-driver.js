import { expectEventually, expectText, expectThat, expectVisible } from './assertions';
import { createRoutedPageDriver } from './routed-page-driver';

const SHOWN = 80;

export function createQueuePageDriver(page) {
    const rowOf = (table, { messageId }) => page.getByRole('table', { name: table, exact: true }).getByRole('row')
        .filter({ has: page.getByRole('button', { name: `View message ${messageId}` }) });
    const dialog = page.getByRole('dialog', { name: /^Message/ });

    return {
        ...createRoutedPageDriver(page, { title: 'Queue', path: 'dashboard/queue' }),

        async showTab(name) {
            await page.getByRole('tab', { name, exact: true }).click();
        },

        async showsAsWaiting(message) {
            await expectVisible(rowOf('Waiting', message), `showing message ${message.messageId} as waiting`);
        },

        /** The counts are read together with the waiting list, so one that shows a message counts it. */
        async countsSomethingWaiting() {
            const count = page.getByRole('main').getByText('Low priority waiting').locator('xpath=following-sibling::*[1]');

            await expectEventually(async () => Number(await count.textContent()) > 0, 'a count above 0', 'counting low priority messages');
        },

        async showsAsProcessed(message) {
            const what = `showing message ${message.messageId} as processed`;

            await expectText(rowOf('Recently processed', message).getByRole('cell').nth(4), 'Processed', what);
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
