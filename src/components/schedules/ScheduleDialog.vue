<template>
  <!-- Open while show is: the page closes it, on a save or onCancel. The listener makes show the
       one source, so Cancel alone doesn't close it -->
  <fr-dialog
      :model-value="show"
      @update:model-value="() => {}"
      :title="isEditMode ? 'Edit Schedule' : 'Add Schedule'"
      size="large"
      persistent
      :confirm-text="isEditMode ? 'Save' : 'Add'"
      :confirm-disabled="!canSave"
      :confirm-loading="saving"
      @cancel="onCancel"
      @confirm="save"
  >
    <fr-stack>
      <fr-alert v-if="saveError" color="danger" :text="saveError"/>
      <!-- Side by side, so that it fits a laptop's screen without scrolling; one column on a phone -->
      <fr-grid :min-item-width="280" :max-columns="2">
        <fr-stack>
          <fr-text-field v-model="form.name" label="Name" required :error="nameError"/>
          <fr-select v-model="form.action" label="Action" :options="actions" :option-label="action => action" required/>
          <fr-segmented-control v-model="form.once" :options="kinds" aria-label="Repeats or once"/>

          <template v-if="form.once">
            <fr-grid :min-item-width="160">
              <fr-date-field id="schedule-day" v-model="form.day" label="Date" required :error="timeError"/>
              <fr-time-field v-model="form.time" label="Time" format="ampm" required/>
            </fr-grid>
            <fr-text variant="body2" muted>In your time zone, {{ browserZone }}</fr-text>
          </template>
          <template v-else>
            <repeat-fields v-model="form.repeat" :error="cronError"/>
            <fr-text v-if="cronNote" class="cron-note" variant="body2" muted>{{ cronNote }}</fr-text>
            <fr-autocomplete v-model="form.timeZone" label="Time zone" :options="zones" :option-label="zone => zone" required/>
          </template>
        </fr-stack>

        <fr-stack>
          <fr-grid :min-item-width="120">
            <fr-text-field v-model="form.timeoutSeconds" label="Time limit" type="number" suffix="seconds" required
                           :error="timeoutError"/>
            <fr-text-field v-model="form.retries" label="Retries" type="number" required :error="retriesError"
                           hint="After a failure" persistent-hint/>
          </fr-grid>
          <fr-toggle-switch v-model="form.enabled" label="Enabled" description="A paused schedule runs only by hand"/>
          <!-- Last, as it comes and goes while the choices change -->
          <div v-if="!form.once && nextRuns.length">
            <fr-text variant="body2" muted>Next runs</fr-text>
            <fr-list size="small" aria-label="Next five runs">
              <fr-list-item v-for="at in nextRuns" :key="at" :title="formatRunIn(previewed.timeZone, at)"/>
            </fr-list>
          </div>
        </fr-stack>
      </fr-grid>
    </fr-stack>
  </fr-dialog>
</template>

<script>
import {
  FrAlert, FrAutocomplete, FrDateField, FrDialog, FrGrid, FrList, FrListItem, FrSegmentedControl, FrSelect, FrStack,
  FrText, FrTextField, FrTimeField, FrToggleSwitch,
} from '@feral-auth/vue-components';
import { DEFAULT_TIME_ZONE, describeCron, timeZones } from '@/utils/cron';
import RepeatFields from '@/components/schedules/RepeatFields.vue';
import { cronOf, CUSTOM, repeatOf } from '@/utils/repeats';
import { saveFailureMessage } from '@/utils/save-failures';
import { dayAndTime, formatRunIn, instantOf, isPastOneOff } from '@/utils/schedules';

const MAX_NAME = 100;
const MAX_TIMEOUT = 86_400;
const MAX_RETRIES = 10;
const PREVIEW_DELAY_MS = 300;

// The service's own limits
function wholeNumberError(value, min, max) {
  const number = Number(value);
  return value !== '' && value !== null && Number.isInteger(number) && number >= min && number <= max
    ? undefined : `A whole number from ${min} to ${max}`;
}

/**
 * Adds a schedule, edits one, or adds a copy of one. It says what the choices or the cron expression mean
 * as they're made, and when it would next run. A save the service refuses keeps the dialog open with its reason.
 */
export default {
  name: 'ScheduleDialog',

  components: {
    FrAlert, FrAutocomplete, FrDateField, FrDialog, FrGrid, FrList, FrListItem, FrSegmentedControl, FrSelect, FrStack,
    FrText, FrTextField, FrTimeField, FrToggleSwitch, RepeatFields,
  },

  props: {
    show: Boolean,
    // The schedule to edit, or null to add one
    task: { type: Object, default: null },
    // When adding, a schedule to start from
    copyOf: { type: Object, default: null },
    // The names of what a schedule can run
    actions: { type: Array, default: () => [] },
    // Given a cron and a time zone, resolves to its next runs, or rejects with the service's refusal
    preview: { type: Function, required: true },
    // Saves the settings; resolves once saved, or rejects to keep the dialog open
    onSubmit: { type: Function, required: true },
    onCancel: { type: Function, required: true },
  },

  data() {
    return {
      form: this.startingForm(),
      saving: false,
      saveError: '',
      // The last preview answered: for what, and its runs or why it was refused
      previewed: { cron: null, timeZone: null, runs: [], error: undefined },
      zones: timeZones(),
      browserZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      kinds: [{ label: 'Repeats', value: false }, { label: 'Once', value: true }],
    };
  },

  watch: {
    // Each opening starts from the schedule, or an empty one
    show(isShown) {
      if (isShown) {
        this.form = this.startingForm();
        this.saveError = '';
      }
    },

    previewKey() {
      clearTimeout(this.previewTimer);
      if (this.previewKey) {
        this.previewTimer = setTimeout(() => this.loadPreview(), PREVIEW_DELAY_MS);
      }
    },
  },

  beforeUnmount() {
    clearTimeout(this.previewTimer);
  },

  computed: {
    isEditMode() {
      return this.task !== null;
    },

    name() {
      return (this.form.name ?? '').trim();
    },

    nameError() {
      return this.name.length > MAX_NAME ? `At most ${MAX_NAME} characters` : undefined;
    },

    cron() {
      return describeCron(this.trimmedCron);
    },

    // A typed cron in plain English; the plain choices as a cron
    cronNote() {
      return this.form.repeat.often === CUSTOM || !this.trimmedCron ? this.cron.description : `As a cron: ${this.trimmedCron}`;
    },

    trimmedCron() {
      return cronOf(this.form.repeat);
    },

    // Changes when there is something new to preview; empty when there is nothing
    previewKey() {
      const ready = this.show && !this.form.once && !this.cron.error && this.form.timeZone;
      return ready ? `${this.trimmedCron} ${this.form.timeZone}` : '';
    },

    isPreviewCurrent() {
      return !this.cron.error && this.previewed.cron === this.trimmedCron && this.previewed.timeZone === this.form.timeZone;
    },

    nextRuns() {
      return this.isPreviewCurrent ? this.previewed.runs : [];
    },

    // Nothing to complain of until there is a cron. A field that keeps it from being made says so itself
    cronError() {
      return this.trimmedCron ? this.cron.error ?? (this.isPreviewCurrent ? this.previewed.error : undefined) : undefined;
    },

    runAt() {
      return instantOf(this.form.day, this.form.time);
    },

    // A paused one may keep a time that has gone, so that it can still be renamed
    timeError() {
      return this.form.enabled && isPastOneOff({ runAt: this.runAt }) ? 'That time has passed' : undefined;
    },

    timeoutError() {
      return wholeNumberError(this.form.timeoutSeconds, 1, MAX_TIMEOUT);
    },

    retriesError() {
      return wholeNumberError(this.form.retries, 0, MAX_RETRIES);
    },

    canSave() {
      const timed = this.form.once
        ? this.runAt !== null && !this.timeError
        : Boolean(this.trimmedCron) && !this.cronError && Boolean(this.form.timeZone);
      return timed && this.name !== '' && !this.nameError && Boolean(this.form.action) && !this.timeoutError
        && !this.retriesError;
    },
  },

  methods: {
    formatRunIn,

    startingForm() {
      if (this.task || !this.copyOf) {
        return this.formFor(this.task ?? {});
      }
      const copy = this.formFor(this.copyOf);
      copy.name = `${copy.name.slice(0, MAX_NAME - ' copy'.length)} copy`;
      // A one-off that has run is paused, with a time that has gone: neither is worth copying
      return isPastOneOff(this.copyOf) ? { ...copy, day: null, time: null, enabled: true } : copy;
    },

    formFor(task) {
      return {
        name: task.name ?? '',
        action: task.action ?? null,
        once: Boolean(task.runAt),
        repeat: repeatOf(task.cron),
        timeZone: task.timeZone ?? DEFAULT_TIME_ZONE,
        ...(task.runAt ? dayAndTime(task.runAt) : { day: null, time: null }),
        timeoutSeconds: task.timeoutSeconds ?? 300,
        retries: task.retries ?? 0,
        enabled: task.enabled ?? true,
      };
    },

    async loadPreview() {
      const asked = { key: this.previewKey, cron: this.trimmedCron, timeZone: this.form.timeZone };
      let answer;
      try {
        answer = { runs: await this.preview(asked.cron, asked.timeZone), error: undefined };
      } catch (err) {
        // Only a refusal says something of the cron. Failing otherwise costs the preview, not the save
        answer = { runs: [], error: err.status === 400 ? saveFailureMessage(err) : undefined };
      }
      if (asked.key === this.previewKey) {
        this.previewed = { cron: asked.cron, timeZone: asked.timeZone, ...answer };
      }
    },

    settings() {
      const { action, once, timeZone, timeoutSeconds, retries, enabled } = this.form;
      return {
        name: this.name,
        action,
        ...(once ? { runAt: this.unchangedRunAt() ?? this.runAt } : { cron: this.trimmedCron, timeZone }),
        timeoutSeconds: Number(timeoutSeconds),
        retries: Number(retries),
        enabled,
      };
    },

    // The fields hold no seconds, so an edit that leaves them alone sends the time as it was
    unchangedRunAt() {
      const { runAt } = this.task ?? {};
      return runAt && instantOf(...Object.values(dayAndTime(runAt))) === this.runAt ? runAt : null;
    },

    async save() {
      this.saveError = '';
      this.saving = true;
      try {
        await this.onSubmit(this.settings());
      } catch (err) {
        this.saveError = saveFailureMessage(err);
      } finally {
        this.saving = false;
      }
    },
  },
}
</script>
