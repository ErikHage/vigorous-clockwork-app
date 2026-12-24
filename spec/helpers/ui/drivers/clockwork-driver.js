import { expectEventually, expectThat } from './assertions';
import { createTask, enqueue, listRuns, messageStatus, runTask } from '../support/service-client';
import { status } from '../support/status-codes';

/** Not a page: arranges what a test isn't about, straight through the service. */
export function createClockworkDriver() {
    const answered = (reply, expected, what) => {
        expectThat(reply.status === expected, `status ${expected}`, reply.error ?? `${reply.status} ${JSON.stringify(reply.body)}`, what);
        return reply.body;
    };

    async function send(message) {
        const { messageId } = answered(await enqueue(message), status.accepted, 'sending a message');
        return { ...message, messageId };
    }

    const comesTo = (sent, expected, what) => expectEventually(async () => {
        const { body } = await messageStatus(sent.messageId);
        return body?.status === expected && body.attempts > 0;
    }, `it to come to ${expected}`, `${what} ${sent.messageId}`, 15_000);

    return {
        async hasSchedule(settings) {
            answered(await createTask(settings), status.created, `adding ${settings.name}`);
        },

        async hasOneOffDueSoon(settings) {
            const runAt = new Date(Date.now() + 3_000).toISOString();
            answered(await createTask({ ...settings, runAt }), status.created, `adding ${settings.name}`);
        },

        async hasRun(settings) {
            const { name } = settings;
            const { taskId } = answered(await createTask(settings), status.created, `adding ${name}`);
            answered(await runTask(taskId), status.accepted, `running ${name}`);
            await expectEventually(async () => (await listRuns()).body.runs.some(run => run.taskId === taskId),
                'a finished run', `running ${name}`);
        },

        async processes(message) {
            const sent = await send(message);
            await comesTo(sent, 'PROCESSED', 'processing message');
            return sent;
        },

        async failsForGood(content) {
            const sent = await send({ type: 'TEST_FAIL', content, retries: 0 });
            await comesTo(sent, 'FAILED', 'failing message');
            return sent;
        },

        /** One that has failed, and waits ten seconds before it's tried again: long enough to be looked at. */
        async leavesToBeRetried(content) {
            const sent = await send({ type: 'TEST_FAIL', content, retries: 10 });
            await comesTo(sent, 'QUEUED', 'waiting to retry message');
            return sent;
        },
    };
}
