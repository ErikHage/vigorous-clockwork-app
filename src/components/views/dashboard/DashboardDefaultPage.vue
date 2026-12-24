<template>
  <fr-page title="Dashboard">
    <template #actions><refresh-button :loading="refreshing" @click="refreshNow"/></template>
    <fr-stack>
      <load-errors :messages="loadErrors"/>
      <paused-alert/>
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
      </fr-grid>
    </fr-stack>
  </fr-page>
</template>

<script>
import { mapState } from "pinia";
import {
  formatDateTime, FrBtn, FrCard, FrGrid, FrList, FrListItem, FrPage, FrStack, FrText,
} from "@feral-auth/vue-components";
import QueueCounts from "@/components/queue/QueueCounts.vue";
import PausedAlert from "@/components/schedules/PausedAlert.vue";
import LoadErrors from "@/components/utils/LoadErrors.vue";
import RefreshButton from "@/components/utils/RefreshButton.vue";
import { useClockworkStore } from "@/store/clockwork";
import { nextRuns, recentFailures } from "@/utils/clockwork";
import { liveRefresh } from "@/utils/live-refresh";
import { pathTo } from "@/utils/navigation";

const LISTED = 5;

/** The service at a glance: what's waiting, what runs next, and what failed lately. */
export default {
  name: 'DashboardDefaultPage',

  components: {
    FrBtn, FrCard, FrGrid, FrList, FrListItem, FrPage, FrStack, FrText, LoadErrors, PausedAlert, QueueCounts,
    RefreshButton,
  },

  mixins: [liveRefresh(['queue', 'tasks', 'scheduler', 'runs', 'processed'])],

  computed: {
    ...mapState(useClockworkStore, ['queue', 'tasks', 'scheduler', 'runs', 'processed', 'isLoading']),

    next() {
      return this.scheduler.paused ? [] : nextRuns(this.tasks, LISTED);
    },

    failures() {
      return recentFailures(this.runs, this.processed, LISTED);
    },
  },

  methods: { formatDateTime, pathTo },
}
</script>
