<template>
  <!-- Open while show is: the page closes it, on a save or onCancel. The listener makes show the
       one source, so Cancel alone doesn't close it -->
  <fr-dialog
      :model-value="show"
      @update:model-value="() => {}"
      :title="isEditMode ? 'Edit Schedule' : 'Add Schedule'"
      size="small"
      persistent
      :confirm-text="isEditMode ? 'Save' : 'Add'"
      :confirm-disabled="!canSave"
      :confirm-loading="saving"
      @cancel="onCancel"
      @confirm="save"
  >
    <fr-stack>
      <fr-alert v-if="saveError" color="danger" :text="saveError"/>
      <fr-text-field v-model="form.name" label="Name" required :error="nameError"/>
      <fr-select v-model="form.action" label="Action" :options="actions" :option-label="action => action" required/>
      <fr-text-field v-model="form.cron" label="Cron" required :error="cronError"/>
      <fr-text v-if="cron.description" class="cron-description" variant="body2" muted>{{ cron.description }}</fr-text>
      <fr-autocomplete v-model="form.timeZone" label="Time zone" :options="zones" :option-label="zone => zone" required/>
      <fr-toggle-switch v-model="form.enabled" label="Enabled" description="A paused schedule runs only by hand"/>
    </fr-stack>
  </fr-dialog>
</template>

<script>
import {
  FrAlert, FrAutocomplete, FrDialog, FrSelect, FrStack, FrText, FrTextField, FrToggleSwitch,
} from '@feral-auth/vue-components';
import { DEFAULT_TIME_ZONE, describeCron, timeZones } from '@/utils/cron';
import { saveFailureMessage } from '@/utils/save-failures';

const MAX_NAME = 100;

/**
 * Adds a schedule, or edits one. It says what the cron expression means as it's typed. A save the
 * service refuses keeps the dialog open with its reason.
 */
export default {
  name: 'ScheduleDialog',

  components: {
    FrAlert, FrAutocomplete, FrDialog, FrSelect, FrStack, FrText, FrTextField, FrToggleSwitch,
  },

  props: {
    show: Boolean,
    // The schedule to edit, or null to add one
    task: { type: Object, default: null },
    // The names of what a schedule can run
    actions: { type: Array, default: () => [] },
    // Saves the settings; resolves once saved, or rejects to keep the dialog open
    onSubmit: { type: Function, required: true },
    onCancel: { type: Function, required: true },
  },

  data() {
    return {
      form: this.formFor(this.task),
      saving: false,
      saveError: '',
      zones: timeZones(),
    };
  },

  watch: {
    // Each opening starts from the schedule, or an empty one
    show(isShown) {
      if (isShown) {
        this.form = this.formFor(this.task);
        this.saveError = '';
      }
    },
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
      return describeCron(this.form.cron);
    },

    // Nothing to complain of until something is typed
    cronError() {
      return this.form.cron ? this.cron.error : undefined;
    },

    canSave() {
      return this.name !== '' && !this.nameError && Boolean(this.form.action) && !this.cron.error
        && Boolean(this.form.timeZone);
    },
  },

  methods: {
    formFor(task) {
      const { name = '', action = null, cron = '', timeZone = DEFAULT_TIME_ZONE, enabled = true } = task ?? {};
      return { name, action, cron, timeZone, enabled };
    },

    async save() {
      this.saveError = '';
      this.saving = true;
      try {
        await this.onSubmit({ ...this.form, name: this.name, cron: this.form.cron.trim() });
      } catch (err) {
        this.saveError = saveFailureMessage(err);
      } finally {
        this.saving = false;
      }
    },
  },
}
</script>
