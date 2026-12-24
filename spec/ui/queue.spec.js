import { test } from '../helpers/ui/ui-test';

test('sends a message, which is processed', async ({ queuePage }) => {
    await queuePage.open();
    await queuePage.sendMessage('message: note', 'content: a note');
    await queuePage.showTab('tab: processed');

    await queuePage.checkMessageFinished('message: note', 'result: processed');
});

test('queues a message sent twice with one key only once', async ({ queuePage }) => {
    await queuePage.open();
    await queuePage.sendMessage('message: order', 'content: an order', 'key: order');

    await queuePage.checkRepeatIsNotQueued('message: order');
});

test('cancels a message that is waiting to be retried', async ({ queuePage, clockwork }) => {
    await queuePage.open();
    await clockwork.hasMessageToRetry('message: flaky', 'content: fails at first');
    await queuePage.refresh();
    await queuePage.checkMessageWaiting('message: flaky', 'state: to be retried');

    await queuePage.cancelMessage('message: flaky');
    await queuePage.showTab('tab: processed');
    await queuePage.checkMessageFinished('message: flaky', 'result: cancelled');
});

test('resends a failed message with its content corrected', async ({ queuePage, clockwork }) => {
    await clockwork.hasFailedMessage('message: broken', 'content: wrong');
    await queuePage.open();
    await queuePage.showTab('tab: failed');
    await queuePage.checkMessageFailed('message: broken');

    await queuePage.resendMessage('message: broken', 'content: corrected');
    // It always fails, so it comes back, with what it says now
    await queuePage.checkMessageFailed('message: broken');
});

test('discards a failed message', async ({ queuePage, clockwork }) => {
    await clockwork.hasFailedMessage('message: broken', 'content: no use');
    await queuePage.open();
    await queuePage.showTab('tab: failed');
    await queuePage.discardMessage('message: broken');

    await queuePage.checkMessageNoLongerFailed('message: broken');
});

test('holds messages while the queue is paused', { tag: '@alone' }, async ({ queuePage }) => {
    await queuePage.open();
    await queuePage.pauseQueue();
    await queuePage.sendMessage('message: held', 'content: held back');
    await queuePage.checkMessageWaiting('message: held', 'state: waiting');

    await queuePage.resumeQueue();
    await queuePage.showTab('tab: processed');
    await queuePage.checkMessageFinished('message: held', 'result: processed');
});

test('shows a processed message, and all of it when opened', async ({ queuePage, clockwork }) => {
    await clockwork.hasProcessedMessage('message: long',
        'content: a message that says rather more than a table has room for, so that the end of it is cut off');
    await queuePage.open();
    await queuePage.showTab('tab: processed');

    await queuePage.checkMessageFinished('message: long', 'result: processed');
    await queuePage.checkContentCutShort('message: long');
    await queuePage.checkActionExplained('message: long');

    await queuePage.openMessage('message: long');
    await queuePage.checkWholeMessageShown('message: long');
});
