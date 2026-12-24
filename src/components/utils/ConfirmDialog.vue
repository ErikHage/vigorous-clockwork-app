<template>
  <fr-confirmation-dialog
      :model-value="show"
      @update:model-value="() => {}"
      :title="title"
      :confirm-text="confirmText"
      :cancel-text="cancelText"
      confirm-color="danger"
      :confirm-loading="working"
      :auto-close="false"
      size="small"
      @cancel="onCancel"
      @confirm="confirm"
  >
    <fr-stack>
      <fr-alert v-if="error" color="danger" :text="error"/>
      <fr-text>{{ text }}</fr-text>
    </fr-stack>
  </fr-confirmation-dialog>
</template>

<script>
import { FrAlert, FrConfirmationDialog, FrStack, FrText } from "@feral-auth/vue-components";
import { saveFailureMessage } from "@/utils/save-failures";

/** Asks before something that can't be undone. If it fails, the dialog stays open and says why. */
export default {
  name: 'ConfirmDialog',

  components: { FrAlert, FrConfirmationDialog, FrStack, FrText },

  props: {
    show: Boolean,
    // The question
    title: { type: String, required: true },
    // What it does, naming what it does it to
    text: { type: String, required: true },
    confirmText: { type: String, required: true },
    cancelText: { type: String, default: 'Cancel' },
    // Said when it fails for no reason the service gives
    failure: { type: String, required: true },
    // Does it; resolves once done, or rejects to keep the dialog open
    onSubmit: { type: Function, required: true },
    onCancel: { type: Function, required: true },
  },

  data() {
    return { working: false, error: '' };
  },

  watch: {
    show(isShown) {
      if (isShown) {
        this.error = '';
      }
    },
  },

  methods: {
    async confirm() {
      this.error = '';
      this.working = true;
      try {
        await this.onSubmit();
      } catch (err) {
        this.error = saveFailureMessage(err, this.failure);
      } finally {
        this.working = false;
      }
    },
  },
}
</script>
