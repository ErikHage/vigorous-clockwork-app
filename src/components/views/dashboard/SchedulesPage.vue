<template>
  <fr-page title="Schedules" subtitle="Kept in memory: a restart of the service loses them all">
    <template #actions>
      <refresh-button :loading="refreshing" @click="refreshNow"/>
      <fr-btn icon="mdi-plus" @click="openAdd">Add</fr-btn>
    </template>
    <load-errors :messages="loadErrors"/>

    <fr-card padding="none">
      <fr-data-table
          :columns="columns"
          :items="tasks"
          item-value="taskId"
          :loading="isLoading('tasks')"
          :page-size="25"
          label="Schedules"
          empty-text="No schedules"
      >
        <template #cell.cron="{ item }">
          <fr-text variant="body2">{{ describe(item.cron) }}</fr-text>
          <fr-text variant="caption" muted>{{ item.cron }} ({{ item.timeZone }})</fr-text>
        </template>
        <template #cell.nextRunAt="{ item }">{{ formatDateTime(item.nextRunAt) }}</template>
        <template #cell.lastRun="{ item }">
          <result-chip v-if="item.lastRun" :result="item.lastRun.result"/>
          <template v-else>Never run</template>
        </template>
        <template #cell.state="{ item }"><fr-chip v-bind="stateOf(item)" size="small"/></template>
        <template #cell.actions="{ item }">
          <fr-inline gap="small" justify="end">
            <fr-tooltip :text="item.running ? 'Already running' : 'Run now'">
              <fr-icon-btn icon="mdi-play" :label="`Run ${item.name} now`" size="small"
                           :disabled="item.running" @click="run(item)"/>
            </fr-tooltip>
            <fr-tooltip :text="item.enabled ? 'Pause' : 'Resume'">
              <fr-icon-btn :icon="item.enabled ? 'mdi-pause' : 'mdi-play-pause'" size="small"
                           :label="`${item.enabled ? 'Pause' : 'Resume'} ${item.name}`" @click="toggle(item)"/>
            </fr-tooltip>
            <fr-tooltip text="Edit">
              <fr-icon-btn icon="mdi-pencil" :label="`Edit ${item.name}`" size="small" @click="openEdit(item)"/>
            </fr-tooltip>
            <fr-tooltip text="Delete">
              <fr-icon-btn icon="mdi-delete" :label="`Delete ${item.name}`" size="small" @click="openDelete(item)"/>
            </fr-tooltip>
          </fr-inline>
        </template>
      </fr-data-table>
    </fr-card>

    <schedule-dialog :show="editing" :task="selected" :actions="actions" :on-submit="save" :on-cancel="closeDialogs"/>
    <delete-schedule-dialog :show="deleting" :task="selected" :on-submit="remove" :on-cancel="closeDialogs"/>
  </fr-page>
</template>

<script>
import { mapActions, mapState } from "pinia";
import {
  formatDateTime, FrBtn, FrCard, FrChip, FrDataTable, FrIconBtn, FrInline, FrPage, FrText, FrTooltip,
} from "@feral-auth/vue-components";
import DeleteScheduleDialog from "@/components/schedules/DeleteScheduleDialog.vue";
import ScheduleDialog from "@/components/schedules/ScheduleDialog.vue";
import LoadErrors from "@/components/utils/LoadErrors.vue";
import RefreshButton from "@/components/utils/RefreshButton.vue";
import ResultChip from "@/components/utils/ResultChip.vue";
import { useClockworkStore } from "@/store/clockwork";
import { notify } from "@/store/notifications";
import { describeCron } from "@/utils/cron";
import { liveRefresh } from "@/utils/live-refresh";
import { saveFailureMessage } from "@/utils/save-failures";

/** The schedules: added, edited and deleted in dialogs, and run, paused and resumed from their rows. */
export default {
  name: 'SchedulesPage',

  components: {
    DeleteScheduleDialog, FrBtn, FrCard, FrChip, FrDataTable, FrIconBtn, FrInline, FrPage, FrText, FrTooltip,
    LoadErrors, RefreshButton, ResultChip, ScheduleDialog,
  },

  mixins: [liveRefresh(['tasks', 'actions'])],

  data() {
    return {
      columns: [
        { key: 'name', label: 'Name' },
        { key: 'action', label: 'Action' },
        { key: 'cron', label: 'Runs', sortable: false },
        { key: 'nextRunAt', label: 'Next run' },
        { key: 'lastRun', label: 'Last run', sortable: false },
        { key: 'state', label: 'State', sortable: false },
        { key: 'actions', label: 'Actions', sortable: false, align: 'end' },
      ],
      selected: null,
      editing: false,
      deleting: false,
    };
  },

  computed: mapState(useClockworkStore, ['tasks', 'actions', 'isLoading']),

  methods: {
    ...mapActions(useClockworkStore, ['createTask', 'updateTask', 'setEnabled', 'deleteTask', 'runTask']),

    formatDateTime,

    describe(cron) {
      return describeCron(cron).description ?? cron;
    },

    stateOf({ running, enabled }) {
      if (running) {
        return { label: 'Running', color: 'info' };
      }
      return enabled ? { label: 'Active', color: 'success' } : { label: 'Paused', color: 'neutral' };
    },

    openAdd() {
      this.selected = null;
      this.editing = true;
    },

    openEdit(task) {
      this.selected = task;
      this.editing = true;
    },

    openDelete(task) {
      this.selected = task;
      this.deleting = true;
    },

    closeDialogs() {
      this.editing = false;
      this.deleting = false;
    },

    // Rejects with the service's refusal, which the dialog shows, staying open
    async save(settings) {
      if (this.selected) {
        await this.updateTask(this.selected.taskId, settings);
        notify('success', 'Schedule saved');
      } else {
        await this.createTask(settings);
        notify('success', 'Schedule added');
      }
      this.closeDialogs();
      await this.refresh();
    },

    async remove() {
      await this.deleteTask(this.selected.taskId);
      notify('success', 'Schedule deleted');
      this.closeDialogs();
      await this.refresh();
    },

    async run(task) {
      await this.change(() => this.runTask(task.taskId), `Started ${task.name}`, `Couldn't run ${task.name}`);
    },

    async toggle(task) {
      const [done, attempt] = task.enabled ? ['Paused', 'pause'] : ['Resumed', 'resume'];
      await this.change(() => this.setEnabled(task, !task.enabled), `${done} ${task.name}`,
          `Couldn't ${attempt} ${task.name}`);
    },

    // A change made from a row, with no dialog to say why it failed
    async change(make, success, failure) {
      try {
        await make();
        notify('success', success);
      } catch (err) {
        console.error(err);
        notify('error', `${failure}: ${saveFailureMessage(err, 'try again')}`);
      }
      await this.refresh();
    },
  },
}
</script>
