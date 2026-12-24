<template>
  <fr-page title="Dashboard">
    <template #actions><refresh-button :loading="refreshing" @click="refreshNow"/></template>
    <fr-stack>
      <load-errors :messages="loadErrors"/>
      <paused-alert/>
      <queue-paused-alert/>
      <queue-counts :queue="queue"/>
      <fr-grid :min-item-width="360">
        <fr-card title="Next runs" :heading-level="2">
          <fr-list v-if="next.length" aria-label="Next runs">
            <fr-list-item v-for="task in next" :key="task.taskId" :title="task.name" :subtitle="task.action"
                          :detail="formatDateTime(task.nextRunAt)"/>
          </fr-list>
          <fr-text v-else muted>{{ isLoading('tasks') ? 'Loading' : scheduler.paused ? 'None while everything is paused' : 'Nothing is scheduled' }}</fr-text>
          <template #actions><fr-btn label="All schedules" :to="pathTo('schedules')"/></template>
        </fr-card>
        <fr-card title="Recent failures" :heading-level="2">
          <fr-list v-if="failures.length" aria-label="Recent failures">
            <fr-list-item v-for="failure in failures" :key="failure.key" :title="failure.title"
                          :subtitle="failure.error" :detail="formatDateTime(failure.at)"/>
          </fr-list>
          <fr-text v-else muted>{{ isLoading('runs') || isLoading('processed') ? 'Loading' : 'None' }}</fr-text>
          <template #actions><fr-btn label="All runs" :to="pathTo('runs')"/></template>
        </fr-card>
        <fr-card title="Since the service started" :heading-level="2">
          <fr-list v-if="metrics" aria-label="Since the service started">
            <fr-list-item v-for="total in totals" :key="total.title" v-bind="total"/>
          </fr-list>
          <fr-text v-else muted>{{ isLoading('metrics') ? 'Loading' : 'Unknown' }}</fr-text>
        </fr-card>
        <!-- The other feral apps show theirs on the login page, which this one doesn't have yet -->
        <fr-image :src="getAssetPath('ai-robin.jpg')" :alt="mascot" :width="280"/>
      </fr-grid>
    </fr-stack>
  </fr-page>
</template>

<script>
import { mapState } from "pinia";
import {
  formatDateTime, FrBtn, FrCard, FrGrid, FrImage, FrList, FrListItem, FrPage, FrStack, FrText,
} from "@feral-auth/vue-components";
import QueueCounts from "@/components/queue/QueueCounts.vue";
import QueuePausedAlert from "@/components/queue/QueuePausedAlert.vue";
import PausedAlert from "@/components/schedules/PausedAlert.vue";
import LoadErrors from "@/components/utils/LoadErrors.vue";
import RefreshButton from "@/components/utils/RefreshButton.vue";
import { useClockworkStore } from "@/store/clockwork";
import { getAssetPath } from "@/utils/assets";
import { nextRuns, percentage, recentFailures, waitLength } from "@/utils/clockwork";
import { liveRefresh } from "@/utils/live-refresh";
import { pathTo } from "@/utils/navigation";

const LISTED = 5;
const MASCOT = 'A robin in a waistcoat and spectacles, holding up a pocket watch';

/** The service at a glance: what's waiting, what runs next, what failed lately, and how much has. */
export default {
  name: 'DashboardDefaultPage',

  components: {
    FrBtn, FrCard, FrGrid, FrImage, FrList, FrListItem, FrPage, FrStack, FrText, LoadErrors, PausedAlert,
    QueueCounts, QueuePausedAlert, RefreshButton,
  },

  mixins: [liveRefresh(['queue', 'tasks', 'scheduler', 'runs', 'processed', 'metrics'])],

  computed: {
    ...mapState(useClockworkStore, ['queue', 'tasks', 'scheduler', 'runs', 'processed', 'metrics', 'isLoading']),

    next() {
      return this.scheduler.paused ? [] : nextRuns(this.tasks, LISTED);
    },

    failures() {
      return recentFailures(this.runs, this.processed, LISTED);
    },

    totals() {
      const { queue, runs } = this.metrics;
      const share = ({ totalFailed, failureRate }) => `${totalFailed.toLocaleString()} failed`
          + (totalFailed > 0 ? ` (${percentage(failureRate)})` : '');
      return [
        { title: 'Messages', subtitle: share(queue), detail: `${queue.totalProcessed.toLocaleString()} processed` },
        { title: 'Runs', subtitle: share(runs), detail: `${runs.totalSucceeded.toLocaleString()} succeeded` },
        { title: 'Longest wait now', subtitle: 'Of the messages in the queue', detail: waitLength(queue.oldestWaitingSeconds) },
      ];
    },
  },

  data: () => ({ mascot: MASCOT }),

  methods: { formatDateTime, getAssetPath, pathTo },
}
</script>
