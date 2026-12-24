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

    const isProcessed = async ({ messageId }) => (await messageStatus(messageId)).body?.status === 'PROCESSED';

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
            // The service takes from the queue every five seconds
            await expectEventually(() => isProcessed(sent), 'it to be processed', `sending message ${sent.messageId}`, 15_000);
            return sent;
        },

        /**
         * A message that will wait for a few seconds. The service empties the queue every five, so
         * this sends one just after it has: once another message, sent first, has been processed.
         */
        async leavesWaiting(message) {
            await this.processes({ type: 'LOG', content: 'to see when the queue is emptied' });
            return send(message);
        },
    };
}
