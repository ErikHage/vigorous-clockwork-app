<template>
  <fr-confirmation-dialog
      :model-value="show"
      @update:model-value="() => {}"
      title="Delete this schedule?"
      confirm-text="Delete"
      confirm-color="danger"
      :confirm-loading="deleting"
      :auto-close="false"
      size="small"
      @cancel="onCancel"
      @confirm="confirm"
  >
    <fr-stack>
      <fr-alert v-if="deleteError" color="danger" :text="deleteError"/>
      <fr-text>{{ task?.name }} won't run again. Its past runs stay in the list. This can't be undone.</fr-text>
    </fr-stack>
  </fr-confirmation-dialog>
</template>

<script>
import { FrAlert, FrConfirmationDialog, FrStack, FrText } from "@feral-auth/vue-components";
import { saveFailureMessage } from "@/utils/save-failures";

/** Asks before a schedule is deleted, naming it. A delete that fails keeps the dialog open, and says why. */
export default {
  name: 'DeleteScheduleDialog',

  components: { FrAlert, FrConfirmationDialog, FrStack, FrText },

  props: {
    show: Boolean,
    task: { type: Object, default: null },
    // Deletes the schedule; resolves once deleted, or rejects to keep the dialog open
    onSubmit: { type: Function, required: true },
    onCancel: { type: Function, required: true },
  },

  data() {
    return { deleting: false, deleteError: '' };
  },

  watch: {
    show(isShown) {
      if (isShown) {
        this.deleteError = '';
      }
    },
  },

  methods: {
    async confirm() {
      this.deleteError = '';
      this.deleting = true;
      try {
        await this.onSubmit();
      } catch (err) {
        this.deleteError = saveFailureMessage(err, "Couldn't delete. Try again.");
      } finally {
        this.deleting = false;
      }
    },
  },
}
</script>
