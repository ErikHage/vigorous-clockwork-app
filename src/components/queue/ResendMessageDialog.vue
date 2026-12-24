<template>
  <fr-dialog
      :model-value="message !== null"
      @update:model-value="() => {}"
      title="Resend Message"
      :subtitle="message?.type"
      persistent
      confirm-text="Resend"
      :confirm-loading="sending"
      @cancel="onCancel"
      @confirm="resend"
  >
    <fr-stack>
      <fr-alert v-if="resendError" color="danger" :text="resendError"/>
      <fr-text variant="body2" muted break-words>It failed with: {{ message?.error }}</fr-text>
      <fr-textarea v-model="content" label="Content" :rows="4"
                   hint="Correct it here if that's what was wrong" persistent-hint/>
    </fr-stack>
  </fr-dialog>
</template>

<script>
import { FrAlert, FrDialog, FrStack, FrText, FrTextarea } from "@feral-auth/vue-components";
import { saveFailureMessage } from "@/utils/save-failures";

/** Puts a failed message back on the queue, as it was or corrected. Open while there is one. */
export default {
  name: 'ResendMessageDialog',

  components: { FrAlert, FrDialog, FrStack, FrText, FrTextarea },

  props: {
    message: { type: Object, default: null },
    // Given the new content, or undefined if it's unchanged; resolves once queued, or rejects to stay open
    onSubmit: { type: Function, required: true },
    onCancel: { type: Function, required: true },
  },

  data() {
    return { content: '', sending: false, resendError: '' };
  },

  watch: {
    message(message) {
      if (message) {
        this.content = message.content;
        this.resendError = '';
      }
    },
  },

  methods: {
    async resend() {
      const content = this.content ?? '';
      this.resendError = '';
      this.sending = true;
      try {
        await this.onSubmit(content === this.message.content ? undefined : content);
      } catch (err) {
        this.resendError = saveFailureMessage(err, "Couldn't resend. Try again.");
      } finally {
        this.sending = false;
      }
    },
  },
}
</script>
