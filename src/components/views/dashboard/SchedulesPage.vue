<template>
  <fr-page title="Schedules" subtitle="Kept in memory: a restart of the service loses them all">
    <template #actions>
      <refresh-button :loading="refreshing" @click="refreshNow"/>
      <fr-btn variant="text" :icon="scheduler.paused ? 'mdi-play-pause' : 'mdi-pause'" @click="toggleAll">
        {{ scheduler.paused ? 'Resume all' : 'Pause all' }}
      </fr-btn>
      <fr-btn icon="mdi-plus" @click="openAdd">Add</fr-btn>
    </template>
    <load-errors :messages="loadErrors"/>
    <paused-alert class="my-2"/>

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
          <template v-if="item.runAt">
            <fr-text variant="body2">Once</fr-text>
            <fr-text variant="caption" muted>{{ formatDateTime(item.runAt) }}</fr-text>
          </template>
          <fr-text v-else-if="item.runAfter" variant="body2">After {{ nameOf(item.runAfter) }}</fr-text>
          <template v-else>
            <fr-text variant="body2">{{ describe(item.cron) }}</fr-text>
            <fr-text variant="caption" muted>{{ item.cron }} ({{ item.timeZone }})</fr-text>
          </template>
        </template>
        <template #cell.nextRunAt="{ item }">{{ formatDateTime(scheduler.paused ? null : item.nextRunAt) }}</template>
        <template #cell.lastRun="{ item }">
          <result-chip v-if="item.lastRun" :result="item.lastRun.result"/>
          <template v-else>Never run</template>
        </template>
        <template #cell.state="{ item }"><fr-chip v-bind="stateOf(item)" size="small"/></template>
        <template #cell.actions="{ item }">
          <fr-inline gap="small" justify="end">
            <fr-tooltip v-if="item.running" text="Stop">
              <fr-icon-btn icon="mdi-stop" :label="`Stop ${item.name}`" size="small" @click="stop(item)"/>
            </fr-tooltip>
            <fr-tooltip v-else text="Run now">
              <fr-icon-btn icon="mdi-play" :label="`Run ${item.name} now`" size="small" @click="run(item)"/>
            </fr-tooltip>
            <fr-tooltip :text="toggleHint(item)">
              <fr-icon-btn :icon="item.enabled ? 'mdi-pause' : 'mdi-play-pause'" size="small"
                           :disabled="!item.enabled && isPastOneOff(item)"
                           :label="`${item.enabled ? 'Pause' : 'Resume'} ${item.name}`" @click="toggle(item)"/>
            </fr-tooltip>
            <fr-tooltip text="Edit">
              <fr-icon-btn icon="mdi-pencil" :label="`Edit ${item.name}`" size="small" @click="openEdit(item)"/>
            </fr-tooltip>
            <fr-tooltip text="Duplicate">
              <fr-icon-btn icon="mdi-content-copy" :label="`Duplicate ${item.name}`" size="small" @click="openCopy(item)"/>
            </fr-tooltip>
            <fr-tooltip text="Delete">
              <fr-icon-btn icon="mdi-delete" :label="`Delete ${item.name}`" size="small" @click="openDelete(item)"/>
            </fr-tooltip>
          </fr-inline>
        </template>
      </fr-data-table>
    </fr-card>

    <schedule-dialog :show="editing" :task="selected" :copy-of="copied" :actions="actions" :leaders="leaders"
                     :preview="previewRuns" :on-submit="save" :on-cancel="closeDialogs"/>
    <confirm-dialog :show="deleting" title="Delete this schedule?" confirm-text="Delete" failure="Couldn't delete. Try again."
                    :text="`${selected?.name} won't run again. Its past runs stay in the list. This can't be undone.`"
                    :on-submit="remove" :on-cancel="closeDialogs"/>
  </fr-page>
</template>

<script>
import { mapActions, mapState } from "pinia";
import {
  formatDateTime, FrBtn, FrCard, FrChip, FrDataTable, FrIconBtn, FrInline, FrPage, FrText, FrTooltip,
} from "@feral-auth/vue-components";
import PausedAlert from "@/components/schedules/PausedAlert.vue";
import ScheduleDialog from "@/components/schedules/ScheduleDialog.vue";
import ConfirmDialog from "@/components/utils/ConfirmDialog.vue";
import LoadErrors from "@/components/utils/LoadErrors.vue";
import RefreshButton from "@/components/utils/RefreshButton.vue";
import ResultChip from "@/components/utils/ResultChip.vue";
import { useClockworkStore } from "@/store/clockwork";
import { notify } from "@/store/notifications";
import { describeCron } from "@/utils/cron";
import { liveRefresh } from "@/utils/live-refresh";
import { saveFailureMessage } from "@/utils/save-failures";
import { isPastOneOff, possibleLeaders, stateOf } from "@/utils/schedules";

/** The schedules: added, edited and deleted in dialogs, and run, stopped, paused and resumed from their rows. */
export default {
  name: 'SchedulesPage',

  components: {
    ConfirmDialog, FrBtn, FrCard, FrChip, FrDataTable, FrIconBtn, FrInline, FrPage, FrText, FrTooltip,
    LoadErrors, PausedAlert, RefreshButton, ResultChip, ScheduleDialog,
  },

  mixins: [liveRefresh(['tasks', 'actions', 'scheduler'])],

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
      // The schedule a dialog is for, or the one being copied
      selected: null,
      copied: null,
      editing: false,
      deleting: false,
    };
  },

  computed: {
    ...mapState(useClockworkStore, ['tasks', 'actions', 'scheduler', 'isLoading']),

    leaders() {
      return possibleLeaders(this.tasks, this.selected);
    },
  },

  methods: {
    ...mapActions(useClockworkStore, [
      'createTask', 'updateTask', 'setEnabled', 'deleteTask', 'runTask', 'stopTask', 'setPaused', 'previewRuns',
    ]),

    formatDateTime,
    isPastOneOff,
    stateOf,

    describe(cron) {
      return describeCron(cron).description ?? cron;
    },

    nameOf(taskId) {
      return this.tasks.find(task => task.taskId === taskId)?.name ?? 'another';
    },

    toggleHint(task) {
      if (task.enabled) {
        return 'Pause';
      }
      return isPastOneOff(task) ? 'Its time has passed: edit it to choose another' : 'Resume';
    },

    openAdd() {
      this.openCopy(null);
    },

    openCopy(task) {
      this.selected = null;
      this.copied = task;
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

    async stop(task) {
      await this.change(() => this.stopTask(task.taskId), `Stopping ${task.name}`, `Couldn't stop ${task.name}`);
    },

    async toggle(task) {
      const [done, attempt] = task.enabled ? ['Paused', 'pause'] : ['Resumed', 'resume'];
      await this.change(() => this.setEnabled(task, !task.enabled), `${done} ${task.name}`,
          `Couldn't ${attempt} ${task.name}`);
    },

    async toggleAll() {
      const paused = !this.scheduler.paused;
      await this.change(() => this.setPaused(paused), paused ? 'Paused everything' : 'Resumed everything',
          `Couldn't ${paused ? 'pause' : 'resume'} everything`);
    },

    // A change made from a row or the page's header, with no dialog to say why it failed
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
