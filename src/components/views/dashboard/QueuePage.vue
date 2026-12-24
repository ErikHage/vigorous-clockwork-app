<template>
  <fr-page title="Queue">
    <template #actions><refresh-button :loading="refreshing" @click="refreshNow"/></template>
    <fr-stack>
      <load-errors :messages="loadErrors"/>
      <queue-counts :queue="queue"/>

      <fr-tabs v-model="tab" :options="tabs" label="Messages">
        <template #default>
          <fr-stack v-if="tab === 'waiting'">
            <fr-text variant="body2" muted>The next 100, in the order they'll be handled</fr-text>
            <fr-data-table
                :columns="waitingColumns"
                :items="queue.waiting"
                item-value="messageId"
                :loading="isLoading('queue')"
                label="Waiting"
                empty-text="Nothing is waiting"
            >
              <template #cell.receivedAt="{ item }">{{ formatDateTime(item.receivedAt, { seconds: true }) }}</template>
              <template #cell.content="{ item }">{{ summaryOf(item.content) }}</template>
              <template #cell.actions="{ item }">
                <fr-tooltip text="View message">
                  <fr-icon-btn icon="mdi-eye" :label="`View message ${item.messageId}`" size="small" @click="opened = item"/>
                </fr-tooltip>
              </template>
            </fr-data-table>
          </fr-stack>
          <fr-stack v-else>
            <fr-text variant="body2" muted>The last 200, newest first</fr-text>
            <fr-data-table
                :columns="processedColumns"
                :items="processed"
                item-value="messageId"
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
        </template>
      </fr-tabs>
    </fr-stack>

    <message-dialog :message="opened" :on-close="() => { opened = null; }"/>
  </fr-page>
</template>

<script>
import { mapState } from "pinia";
import {
  formatDateTime, FrDataTable, FrIconBtn, FrPage, FrStack, FrTabs, FrText, FrTooltip,
} from "@feral-auth/vue-components";
import MessageDialog from "@/components/queue/MessageDialog.vue";
import QueueCounts from "@/components/queue/QueueCounts.vue";
import LoadErrors from "@/components/utils/LoadErrors.vue";
import RefreshButton from "@/components/utils/RefreshButton.vue";
import ResultChip from "@/components/utils/ResultChip.vue";
import { useClockworkStore } from "@/store/clockwork";
import { summaryOf } from "@/utils/clockwork";
import { liveRefresh } from "@/utils/live-refresh";

const type = { key: 'type', label: 'Type' };
const priority = { key: 'priority', label: 'Priority' };
const content = { key: 'content', label: 'Content', sortable: false };
const actions = { key: 'actions', label: 'Actions', sortable: false, align: 'end' };

/** What's waiting in the queue, and what came out of it lately, a tab for each. A message opens to its whole content. */
export default {
  name: 'QueuePage',

  components: {
    FrDataTable, FrIconBtn, FrPage, FrStack, FrTabs, FrText, FrTooltip, LoadErrors, MessageDialog,
    QueueCounts, RefreshButton, ResultChip,
  },

  mixins: [liveRefresh(['queue', 'processed'])],

  data() {
    return {
      tab: 'waiting',
      tabs: [{ label: 'Waiting', value: 'waiting' }, { label: 'Processed', value: 'processed' }],
      waitingColumns: [type, priority, { key: 'receivedAt', label: 'Received' }, content, actions],
      processedColumns: [
        type, priority, { key: 'finishedAt', label: 'Finished' }, content,
        { key: 'status', label: 'Result' }, { key: 'error', label: 'Error', sortable: false }, actions,
      ],
      // The message whose dialog is open, as it was when it was opened
      opened: null,
    };
  },

  computed: mapState(useClockworkStore, ['queue', 'processed', 'isLoading']),

  methods: { formatDateTime, summaryOf },
}
</script>
