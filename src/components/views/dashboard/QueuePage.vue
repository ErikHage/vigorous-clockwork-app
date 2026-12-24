<template>
  <fr-page title="Queue" subtitle="Kept in memory: a restart of the service loses what is waiting">
    <template #actions>
      <refresh-button :loading="refreshing" @click="refreshNow"/>
      <fr-btn variant="text" :icon="queue.paused ? 'mdi-play-pause' : 'mdi-pause'" @click="togglePaused">
        {{ queue.paused ? 'Resume queue' : 'Pause queue' }}
      </fr-btn>
      <fr-btn icon="mdi-send" @click="sending = true">Send</fr-btn>
    </template>
    <fr-stack>
      <load-errors :messages="loadErrors"/>
      <queue-paused-alert/>
      <queue-counts :queue="queue"/>

      <fr-tabs v-model="tab" :options="tabs" label="Messages">
        <template #default>
          <fr-stack v-if="tab === 'waiting'">
            <fr-text variant="body2" muted>The next 100, in the order they'll be handled, and the next 100 to be retried</fr-text>
            <fr-data-table
                :columns="waitingColumns"
                :items="unfinished"
                item-value="messageId"
                :loading="isLoading('queue')"
                label="Waiting"
                empty-text="Nothing is waiting"
            >
              <template #cell.receivedAt="{ item }">{{ formatDateTime(item.receivedAt, { seconds: true }) }}</template>
              <template #cell.content="{ item }">{{ summaryOf(item.content) }}</template>
              <template #cell.state="{ item }"><fr-chip v-bind="item.state" size="small"/></template>
              <template #cell.actions="{ item }">
                <fr-inline gap="small" justify="end">
                  <fr-tooltip text="View message">
                    <fr-icon-btn icon="mdi-eye" :label="`View message ${item.messageId}`" size="small" @click="opened = item"/>
                  </fr-tooltip>
                  <fr-tooltip :text="item.status === 'PROCESSING' ? 'Already being handled' : 'Cancel message'">
                    <fr-icon-btn icon="mdi-cancel" :label="`Cancel message ${item.messageId}`" size="small"
                                 :disabled="item.status === 'PROCESSING'" @click="ask('cancel', item)"/>
                  </fr-tooltip>
                </fr-inline>
              </template>
            </fr-data-table>
          </fr-stack>
          <fr-stack v-else-if="tab === 'processed'">
            <fr-text variant="body2" muted>The last 200 finished with, newest first</fr-text>
            <fr-data-table
                :columns="processedColumns"
                :items="finished"
                item-value="key"
                :loading="isLoading('processed')"
                label="Recently processed"
                empty-text="Nothing processed yet"
            >
              <template #cell.finishedAt="{ item }">{{ formatDateTime(item.finishedAt, { seconds: true }) }}</template>
              <template #cell.content="{ item }">{{ summaryOf(item.content) }}</template>
              <template #cell.status="{ item }"><result-chip :result="item.status"/></template>
              <template #cell.error="{ item }"><fr-text variant="body2" break-words>{{ item.error }}</fr-text></template>
              <template #cell.actions="{ item }">
                <fr-tooltip text="View message">
                  <fr-icon-btn icon="mdi-eye" :label="`View message ${item.messageId}`" size="small" @click="opened = item"/>
                </fr-tooltip>
              </template>
            </fr-data-table>
          </fr-stack>
          <fr-stack v-else>
            <fr-text variant="body2" muted>Failed on every attempt, newest first. Each stays here until it's resent or discarded</fr-text>
            <fr-data-table
                :columns="failedColumns"
                :items="failed"
                item-value="messageId"
                :loading="isLoading('failed')"
                label="Failed"
                empty-text="Nothing has failed"
            >
              <template #cell.finishedAt="{ item }">{{ formatDateTime(item.finishedAt, { seconds: true }) }}</template>
              <template #cell.content="{ item }">{{ summaryOf(item.content) }}</template>
              <template #cell.error="{ item }"><fr-text variant="body2" break-words>{{ item.error }}</fr-text></template>
              <template #cell.actions="{ item }">
                <fr-inline gap="small" justify="end">
                  <fr-tooltip text="View message">
                    <fr-icon-btn icon="mdi-eye" :label="`View message ${item.messageId}`" size="small" @click="opened = item"/>
                  </fr-tooltip>
                  <fr-tooltip text="Resend">
                    <fr-icon-btn icon="mdi-send" :label="`Resend message ${item.messageId}`" size="small" @click="resending = item"/>
                  </fr-tooltip>
                  <fr-tooltip text="Discard">
                    <fr-icon-btn icon="mdi-delete" :label="`Discard message ${item.messageId}`" size="small" @click="ask('discard', item)"/>
                  </fr-tooltip>
                </fr-inline>
              </template>
            </fr-data-table>
          </fr-stack>
        </template>
      </fr-tabs>
    </fr-stack>

    <message-dialog :message="opened" :on-close="() => { opened = null; }"/>
    <send-message-dialog :show="sending" :types="types" :on-submit="send" :on-cancel="() => { sending = false; }"/>
    <resend-message-dialog :message="resending" :on-submit="resend" :on-cancel="() => { resending = null; }"/>
    <confirm-dialog :show="asking" v-bind="question" :on-submit="confirm" :on-cancel="() => { asking = false; }"/>
  </fr-page>
</template>

<script>
import { mapActions, mapState } from "pinia";
import {
  formatDateTime, FrBtn, FrChip, FrDataTable, FrIconBtn, FrInline, FrPage, FrStack, FrTabs, FrText, FrTooltip,
} from "@feral-auth/vue-components";
import MessageDialog from "@/components/queue/MessageDialog.vue";
import QueueCounts from "@/components/queue/QueueCounts.vue";
import QueuePausedAlert from "@/components/queue/QueuePausedAlert.vue";
import ResendMessageDialog from "@/components/queue/ResendMessageDialog.vue";
import SendMessageDialog from "@/components/queue/SendMessageDialog.vue";
import ConfirmDialog from "@/components/utils/ConfirmDialog.vue";
import LoadErrors from "@/components/utils/LoadErrors.vue";
import RefreshButton from "@/components/utils/RefreshButton.vue";
import ResultChip from "@/components/utils/ResultChip.vue";
import { useClockworkStore } from "@/store/clockwork";
import { notify } from "@/store/notifications";
import { summaryOf, unfinished } from "@/utils/clockwork";
import { liveRefresh } from "@/utils/live-refresh";
import { saveFailureMessage } from "@/utils/save-failures";

const type = { key: 'type', label: 'Type' };
const priority = { key: 'priority', label: 'Priority' };
const finishedAt = { key: 'finishedAt', label: 'Finished' };
const content = { key: 'content', label: 'Content', sortable: false };
const error = { key: 'error', label: 'Error', sortable: false };
const attempts = { key: 'attempts', label: 'Attempts', align: 'end' };
const actions = { key: 'actions', label: 'Actions', sortable: false, align: 'end' };

// What is asked before a message is dropped
const questions = {
  cancel: {
    title: 'Cancel this message?', confirmText: 'Cancel message', cancelText: 'Keep it', failure: "Couldn't cancel. Try again.",
    does: "won't be handled",
  },
  discard: {
    title: 'Discard this message?', confirmText: 'Discard', cancelText: 'Keep it', failure: "Couldn't discard. Try again.",
    does: 'leaves the failed list',
  },
};

/**
 * What's waiting in the queue, what came out of it lately, and what failed, a tab for each. A message opens
 * to its whole content, and can be sent, cancelled while it waits, and resent or discarded once it has failed.
 */
export default {
  name: 'QueuePage',

  components: {
    ConfirmDialog, FrBtn, FrChip, FrDataTable, FrIconBtn, FrInline, FrPage, FrStack, FrTabs, FrText, FrTooltip,
    LoadErrors, MessageDialog, QueueCounts, QueuePausedAlert, RefreshButton, ResendMessageDialog, ResultChip,
    SendMessageDialog,
  },

  mixins: [liveRefresh(['queue', 'processed', 'failed', 'actions'])],

  data() {
    return {
      tab: 'waiting',
      tabs: [
        { label: 'Waiting', value: 'waiting' }, { label: 'Processed', value: 'processed' }, { label: 'Failed', value: 'failed' },
      ],
      waitingColumns: [
        type, priority, { key: 'receivedAt', label: 'Received' }, content, { key: 'state', label: 'State', sortable: false },
        attempts, actions,
      ],
      processedColumns: [type, priority, finishedAt, content, { key: 'status', label: 'Result' }, error, actions],
      failedColumns: [type, priority, finishedAt, content, attempts, error, actions],
      // The message whose dialog is open, as it was when it was opened
      opened: null,
      sending: false,
      resending: null,
      // Whether the question is open, which it is, and the message it's about. Kept once shut, as it fades out
      asking: false,
      asked: { what: 'cancel', message: null },
    };
  },

  computed: {
    ...mapState(useClockworkStore, ['queue', 'processed', 'failed', 'actions', 'isLoading']),

    unfinished() {
      return unfinished(this.queue);
    },

    // A message that was resent is listed once for each time it finished
    finished() {
      return this.processed.map(message => ({ ...message, key: `${message.messageId} ${message.finishedAt}` }));
    },

    // The service lists them as what a schedule can queue
    types() {
      const queues = this.actions.find(({ name }) => name === 'QUEUE_MESSAGE');
      return queues?.settings.find(({ name }) => name === 'type')?.choices ?? [];
    },

    question() {
      const { what, message } = this.asked;
      const { does, ...question } = questions[what];
      const name = message ? `${message.type} message "${summaryOf(message.content)}"` : '';
      return { ...question, text: `The ${name} ${does}. This can't be undone.` };
    },
  },

  methods: {
    ...mapActions(useClockworkStore, ['sendMessage', 'cancelMessage', 'resendMessage', 'discardMessage', 'setQueuePaused']),

    formatDateTime,
    summaryOf,

    ask(what, message) {
      this.asked = { what, message };
      this.asking = true;
    },

    // These three reject with the service's refusal, which their dialogs show, staying open
    async send(message) {
      const { response } = await this.sendMessage(message);
      notify('success', response === 'message already received' ? 'Already sent with that key: not queued again' : 'Message sent');
      this.sending = false;
      await this.refresh();
    },

    async resend(content) {
      await this.resendMessage(this.resending.messageId, content);
      notify('success', 'Message queued again');
      this.resending = null;
      await this.refresh();
    },

    async confirm() {
      const { what, message } = this.asked;
      await (what === 'cancel' ? this.cancelMessage(message.messageId) : this.discardMessage(message.messageId));
      notify('success', what === 'cancel' ? 'Message cancelled' : 'Message discarded');
      this.asking = false;
      await this.refresh();
    },

    async togglePaused() {
      const paused = !this.queue.paused;
      try {
        await this.setQueuePaused(paused);
        notify('success', paused ? 'Queue paused' : 'Queue resumed');
      } catch (err) {
        console.error(err);
        notify('error', `Couldn't ${paused ? 'pause' : 'resume'} the queue: ${saveFailureMessage(err, 'try again')}`);
      }
      await this.refresh();
    },
  },
}
</script>
