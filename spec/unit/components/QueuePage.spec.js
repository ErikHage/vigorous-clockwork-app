import { flushPromises } from '@vue/test-utils';
import clockworkApi from '@/api/clockwork-api';
import QueuePage from '@/components/views/dashboard/QueuePage.vue';
import { answerWith, failedMessage, message, processed, queue } from '../../helpers/clockwork';
import { dialogTitled, findDialog } from '../../helpers/dialogs';
import { buttonLabelled, inputLabelled } from '../../helpers/fields';
import { apiError, serviceRefusal } from '../../helpers/http-errors';
import { lastMessage } from '../../helpers/notifications';
import { mountPage, rowsOf } from '../../helpers/pages';

vi.mock('@/api/clockwork-api');

const longContent = `${'word '.repeat(30)}the end`;

const press = async (wrapper, label) => {
    await buttonLabelled(wrapper, label).trigger('click');
    await flushPromises();
};
const showTab = async (wrapper, name) => {
    await wrapper.findAll('[role="tab"]').find(tab => tab.text() === name).trigger('click');
    await flushPromises();
};
const type = async (dialog, label, value) => {
    await inputLabelled(dialog, label).setValue(value);
    await flushPromises();
};
const tooltips = wrapper => wrapper.findAllComponents({ name: 'FrTooltip' }).map(tooltip => tooltip.props('text'));

describe('QueuePage', () => {
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        vi.resetAllMocks();
        vi.restoreAllMocks();
        document.body.innerHTML = '';
    });

    it('counts the messages, and lists those being handled, waiting and to be retried, long content cut short', async () => {
        answerWith(clockworkApi, {
            waiting: queue({
                lowPriority: 1200, retrying: 1, failed: 4,
                processing: [message({ messageId: 'm-0', status: 'PROCESSING', attempts: 1 })],
                waiting: [message({ content: longContent })],
                nextRetries: [message({ messageId: 'm-2', attempts: 2 })],
            }),
        });
        const wrapper = await mountPage(QueuePage);

        expect(wrapper.text()).toContain('Low priority waiting1,200');
        expect(wrapper.text()).toContain('Failed4');
        const rows = rowsOf(wrapper, 'Waiting');
        expect(rows.map(row => row.slice(4, 6))).toEqual([['Being handled', '1'], ['Waiting', '0'], ['To be retried', '2']]);
        expect(rows[1][3]).toBe(`${longContent.slice(0, 80)}…`);
        expect(buttonLabelled(wrapper, 'Cancel message m-0').attributes('disabled')).toBeDefined();
        expect(tooltips(wrapper)).toEqual([
            'View message', 'Already being handled', 'View message', 'Cancel message', 'View message', 'Cancel message',
        ]);
    });

    it('lists what was processed, one that was resent once for each time', async () => {
        answerWith(clockworkApi, {
            done: [processed(), processed({ status: 'FAILED', finishedAt: '2026-12-23T08:00:00Z', error: 'boom' }),
                processed({ messageId: 'm-3', status: 'CANCELLED' })],
        });
        const wrapper = await mountPage(QueuePage);
        await showTab(wrapper, 'Processed');

        expect(wrapper.find('table[aria-label="Waiting"]').exists()).toBe(false);
        expect(rowsOf(wrapper, 'Recently processed').map(row => row.slice(0, 6))).toEqual([
            ['LOG', 'LOW', 'Dec 23, 2026, 4:00:05 AM', 'a note', 'Processed', ''],
            ['LOG', 'LOW', 'Dec 23, 2026, 3:00:00 AM', 'a note', 'Failed', 'boom'],
            ['LOG', 'LOW', 'Dec 23, 2026, 4:00:05 AM', 'a note', 'Cancelled', ''],
        ]);
    });

    it('opens a message to all of its content, and how it stands', async () => {
        answerWith(clockworkApi, {
            waiting: queue({
                nextRetries: [message({ content: longContent, attempts: 2, nextAttemptAt: '2026-12-23T09:01:00Z', error: 'boom', idempotencyKey: 'k-1' })],
            }),
        });
        const wrapper = await mountPage(QueuePage);
        await press(wrapper, 'View message m-1');

        const dialog = dialogTitled('Message');
        expect(dialog.find('[aria-label="Content"]').text()).toContain('the end');
        for (const text of ['m-1', 'Tried 2 times', 'up to 3 times', 'Next attempt Dec 23, 2026, 4:01:00 AM', 'Key k-1', 'boom']) {
            expect(dialog.text().replace(/\s+/g, ' ')).toContain(text);
        }

        await press(dialog, 'Close');
        expect(findDialog('Message')).toBeUndefined();
    });

    it('sends a message, and says when its key was used already', async () => {
        answerWith(clockworkApi);
        clockworkApi.sendMessage.mockResolvedValue({ messageId: 'm', response: 'message received and queued' });
        const wrapper = await mountPage(QueuePage);
        await press(wrapper, 'Send');
        const dialog = dialogTitled('Send Message');
        const typeField = wrapper.findAllComponents({ name: 'FrSelect' }).find(each => each.props('label') === 'Type');
        expect(typeField.props('options')).toEqual(['LOG', 'TEST_HP', 'CALL_URL']);
        expect(buttonLabelled(dialog, 'Send').attributes('disabled')).toBeDefined();

        await typeField.vm.$emit('update:modelValue', 'CALL_URL');
        await flushPromises();
        expect(dialog.text()).toContain('JSON, such as {"url"');
        await typeField.vm.$emit('update:modelValue', 'LOG');
        await type(dialog, 'Content', 'hello');
        expect(dialog.text()).not.toContain('JSON, such as');
        await type(dialog, 'Retries', '11');
        expect(buttonLabelled(dialog, 'Send').attributes('disabled')).toBeDefined();
        await type(dialog, 'Retries', '1');
        await press(dialog, 'Send');
        expect(clockworkApi.sendMessage).toHaveBeenLastCalledWith({ type: 'LOG', content: 'hello', timeoutSeconds: 300, retries: 1 });
        expect(lastMessage()).toEqual({ color: 'success', text: 'Message sent' });
        expect(findDialog('Send Message')).toBeUndefined();

        await press(wrapper, 'Send');
        expect(inputLabelled(dialogTitled('Send Message'), 'Content').element.value).toBe('');
        typeField.vm.$emit('update:modelValue', 'LOG');
        await type(dialogTitled('Send Message'), 'Key', ' k-1 ');
        clockworkApi.sendMessage.mockResolvedValue({ messageId: 'm', response: 'message already received' });
        await press(dialogTitled('Send Message'), 'Send');
        expect(clockworkApi.sendMessage).toHaveBeenLastCalledWith(expect.objectContaining({ content: '', idempotencyKey: 'k-1' }));
        expect(lastMessage().text).toContain('not queued again');
    });

    it('keeps a message the queue has no room for, with the reason', async () => {
        answerWith(clockworkApi);
        clockworkApi.sendMessage.mockRejectedValue(apiError(503, serviceRefusal('Queue full, try again later')));
        const wrapper = await mountPage(QueuePage);
        await press(wrapper, 'Send');
        wrapper.findAllComponents({ name: 'FrSelect' }).find(each => each.props('label') === 'Type').vm.$emit('update:modelValue', 'LOG');
        await type(dialogTitled('Send Message'), 'Content', 'hello');
        await press(dialogTitled('Send Message'), 'Send');

        expect(dialogTitled('Send Message').text()).toContain('Queue full, try again later');
        expect(inputLabelled(dialogTitled('Send Message'), 'Content').element.value).toBe('hello');
    });

    it('cancels a waiting message, after asking', async () => {
        answerWith(clockworkApi, { waiting: queue({ waiting: [message()] }) });
        const wrapper = await mountPage(QueuePage);
        await press(wrapper, 'Cancel message m-1');
        const dialog = dialogTitled('Cancel this message?');
        expect(dialog.text()).toContain('LOG message "a note"');
        expect(clockworkApi.cancelMessage).not.toHaveBeenCalled();

        clockworkApi.cancelMessage.mockRejectedValueOnce(apiError(409, serviceRefusal('Only a waiting message can be cancelled')));
        await press(dialog, 'Cancel message');
        expect(dialogTitled('Cancel this message?').text()).toContain('Only a waiting message can be cancelled');

        await press(dialog, 'Cancel message');
        expect(clockworkApi.cancelMessage).toHaveBeenLastCalledWith('m-1');
        expect(findDialog('Cancel this message?')).toBeUndefined();
    });

    it('resends a failed message, as it was or corrected', async () => {
        answerWith(clockworkApi, { failed: [failedMessage()] });
        const wrapper = await mountPage(QueuePage);
        await showTab(wrapper, 'Failed');
        expect(rowsOf(wrapper, 'Failed')[0].slice(3, 6)).toEqual(['a note', '4', 'IllegalStateException: boom']);
        expect(tooltips(wrapper)).toEqual(['View message', 'Resend', 'Discard']);

        await press(wrapper, 'Resend message m-9');
        const dialog = dialogTitled('Resend Message');
        expect(dialog.text()).toContain('IllegalStateException: boom');
        await press(dialog, 'Resend');
        expect(clockworkApi.resendMessage).toHaveBeenLastCalledWith('m-9', undefined);

        await press(wrapper, 'Resend message m-9');
        await type(dialogTitled('Resend Message'), 'Content', 'fixed');
        await press(dialogTitled('Resend Message'), 'Resend');
        expect(clockworkApi.resendMessage).toHaveBeenLastCalledWith('m-9', 'fixed');
        expect(lastMessage().text).toBe('Message queued again');
    });

    it('discards a failed message, after asking', async () => {
        answerWith(clockworkApi, { failed: [failedMessage()] });
        const wrapper = await mountPage(QueuePage);
        await showTab(wrapper, 'Failed');
        await press(wrapper, 'Discard message m-9');
        await press(dialogTitled('Discard this message?'), 'Discard');

        expect(clockworkApi.discardMessage).toHaveBeenCalledWith('m-9');
        expect(lastMessage().text).toBe('Message discarded');
    });

    it('pauses the queue, and resumes it', async () => {
        answerWith(clockworkApi);
        const wrapper = await mountPage(QueuePage);
        clockworkApi.getQueue.mockResolvedValue(queue({ paused: true }));
        await press(wrapper, 'Pause queue');
        expect(clockworkApi.setQueuePaused).toHaveBeenLastCalledWith(true);
        expect(wrapper.find('.fr-alert').text()).toContain('The queue is paused');

        clockworkApi.setQueuePaused.mockRejectedValue(apiError(null));
        await press(wrapper, 'Resume queue');
        expect(clockworkApi.setQueuePaused).toHaveBeenLastCalledWith(false);
        expect(lastMessage()).toEqual({ color: 'error', text: "Couldn't resume the queue: try again" });
    });
});
