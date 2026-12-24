import { test } from '../helpers/ui/ui-test';

test('shows a message that is waiting', async ({ queuePage, clockwork }) => {
    await queuePage.open();
    await queuePage.checkIsShown();
    await clockwork.hasMessageWaiting('message: note', 'content: a note');
    await queuePage.refresh();

    await queuePage.checkMessageWaiting('message: note');
});

test('shows a processed message, and all of it when opened', async ({ queuePage, clockwork }) => {
    await clockwork.hasProcessedMessage('message: long',
        'content: a message that says rather more than a table has room for, so that the end of it is cut off');
    await queuePage.open();
    await queuePage.showTab('tab: processed');

    await queuePage.checkMessageProcessed('message: long');
    await queuePage.checkContentCutShort('message: long');
    await queuePage.checkActionExplained('message: long');

    await queuePage.openMessage('message: long');
    await queuePage.checkWholeMessageShown('message: long');
});
