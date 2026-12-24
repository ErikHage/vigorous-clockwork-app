<template>
  <fr-page title="Runs" subtitle="The last 200 finished runs, since the service started">
    <template #actions><refresh-button :loading="refreshing" @click="refreshNow"/></template>
    <load-errors :messages="loadErrors"/>

    <fr-card padding="none">
      <fr-data-table
          :columns="columns"
          :items="shown"
          item-value="key"
          :loading="isLoading('runs')"
          :page-size="25"
          label="Runs"
          :empty-text="runs.length ? 'No runs match' : 'No runs yet'"
      >
        <template #top>
          <fr-inline wrap>
            <fr-select v-model="taskId" label="Schedule" :options="schedules" :width="280" clearable/>
            <fr-segmented-control v-model="result" :options="results" aria-label="Result"/>
          </fr-inline>
        </template>
        <template #cell.trigger="{ item }">{{ triggers[item.trigger] }}</template>
        <template #cell.startedAt="{ item }">{{ formatDateTime(item.startedAt, { seconds: true }) }}</template>
        <template #cell.length="{ item }">{{ runLength(item) }}</template>
        <template #cell.result="{ item }"><result-chip :result="item.result"/></template>
        <template #cell.details="{ item }">
          <fr-text v-if="item.error" variant="body2" break-words>{{ item.error }}</fr-text>
          <fr-text v-if="item.output" variant="body2" :muted="Boolean(item.error)" break-words>{{ item.output }}</fr-text>
        </template>
      </fr-data-table>
    </fr-card>
  </fr-page>
</template>

<script>
import { mapState } from "pinia";
import {
  formatDateTime, FrCard, FrDataTable, FrInline, FrPage, FrSegmentedControl, FrSelect, FrText,
} from "@feral-auth/vue-components";
import LoadErrors from "@/components/utils/LoadErrors.vue";
import RefreshButton from "@/components/utils/RefreshButton.vue";
import ResultChip from "@/components/utils/ResultChip.vue";
import { useClockworkStore } from "@/store/clockwork";
import { runLength } from "@/utils/clockwork";
import { liveRefresh } from "@/utils/live-refresh";

/** The recent runs of every schedule, deleted ones included, newest first, by schedule and result. */
export default {
  name: 'RunsPage',

  components: {
    FrCard, FrDataTable, FrInline, FrPage, FrSegmentedControl, FrSelect, FrText, LoadErrors, RefreshButton, ResultChip,
  },

  mixins: [liveRefresh(['runs'])],

  data() {
    return {
      columns: [
        { key: 'taskName', label: 'Schedule' },
        { key: 'action', label: 'Action' },
        { key: 'trigger', label: 'Started' },
        { key: 'startedAt', label: 'At' },
        { key: 'length', label: 'Took', sortable: false, align: 'end' },
        { key: 'result', label: 'Result' },
        { key: 'attempts', label: 'Attempts', align: 'end' },
        { key: 'details', label: 'Details', sortable: false },
      ],
      results: [
        { label: 'All', value: 'ALL' },
        { label: 'Succeeded', value: 'SUCCEEDED' },
        { label: 'Failed', value: 'FAILED' },
        { label: 'Stopped', value: 'STOPPED' },
      ],
      triggers: { MANUAL: 'By hand', SCHEDULE: 'On schedule', AFTER_TASK: 'After another' },
      taskId: null,
      result: 'ALL',
    };
  },

  computed: {
    ...mapState(useClockworkStore, ['runs', 'isLoading']),

    // Each schedule with a run listed, by the name it had at its latest
    schedules() {
      const names = new Map();
      this.runs.forEach(run => names.has(run.taskId) || names.set(run.taskId, run.taskName));
      return [...names].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
    },

    shown() {
      return this.runs
        .filter(run => (!this.taskId || run.taskId === this.taskId) && (this.result === 'ALL' || run.result === this.result))
        // A schedule never overlaps itself, so this tells its runs apart
        .map(run => ({ ...run, key: `${run.taskId} ${run.startedAt}` }));
    },
  },

  methods: { formatDateTime, runLength },
}
</script>
