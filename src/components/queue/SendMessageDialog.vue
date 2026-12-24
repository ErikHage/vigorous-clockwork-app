<template>
  <fr-dialog
      :model-value="show"
      @update:model-value="() => {}"
      title="Send Message"
      persistent
      confirm-text="Send"
      :confirm-disabled="!canSend"
      :confirm-loading="sending"
      @cancel="onCancel"
      @confirm="send"
  >
    <fr-stack>
      <fr-alert v-if="sendError" color="danger" :text="sendError"/>
      <fr-select v-model="form.type" label="Type" :options="types" :option-label="type => type" required/>
      <fr-textarea v-model="form.content" label="Content" :rows="3" :hint="contentHint" persistent-hint/>
      <fr-grid :min-item-width="160">
        <fr-text-field v-model="form.timeoutSeconds" label="Time limit" type="number" suffix="seconds" required
                       :error="timeoutError"/>
        <fr-text-field v-model="form.retries" label="Retries" type="number" required :error="retriesError"
                       hint="After a failure" persistent-hint/>
      </fr-grid>
      <fr-text-field v-model="form.key" label="Key" :error="keyError" persistent-hint
                     hint="Optional. Sent again with the same key, a message is queued only once"/>
    </fr-stack>
  </fr-dialog>
</template>

<script>
import { FrAlert, FrDialog, FrGrid, FrSelect, FrStack, FrTextarea, FrTextField } from "@feral-auth/vue-components";
import { wholeNumberError } from "@/utils/numbers";
import { saveFailureMessage } from "@/utils/save-failures";

const MAX_KEY = 200;

// What the types that need more than plain text take
const CONTENT_HINTS = {
  CALL_URL: 'JSON, such as {"url": "https://example.com"}. It can also have method, body, expectedStatus and expectedText',
};

const emptyForm = () => ({ type: null, content: '', timeoutSeconds: 300, retries: 3, key: '' });

/** Sends a message by hand. One the service refuses keeps the dialog open with its reason. */
export default {
  name: 'SendMessageDialog',

  components: { FrAlert, FrDialog, FrGrid, FrSelect, FrStack, FrTextarea, FrTextField },

  props: {
    show: Boolean,
    // The types of message the service handles
    types: { type: Array, required: true },
    // Sends the message; resolves once queued, or rejects to keep the dialog open
    onSubmit: { type: Function, required: true },
    onCancel: { type: Function, required: true },
  },

  data() {
    return { form: emptyForm(), sending: false, sendError: '' };
  },

  watch: {
    show(isShown) {
      if (isShown) {
        this.form = emptyForm();
        this.sendError = '';
      }
    },
  },

  computed: {
    contentHint() {
      return CONTENT_HINTS[this.form.type];
    },

    timeoutError() {
      return wholeNumberError(this.form.timeoutSeconds, 1, 86_400);
    },

    retriesError() {
      return wholeNumberError(this.form.retries, 0, 10);
    },

    key() {
      return (this.form.key ?? '').trim();
    },

    keyError() {
      return this.key.length > MAX_KEY ? `At most ${MAX_KEY} characters` : undefined;
    },

    canSend() {
      return Boolean(this.form.type) && !this.timeoutError && !this.retriesError && !this.keyError;
    },
  },

  methods: {
    async send() {
      const { type, content, timeoutSeconds, retries } = this.form;
      this.sendError = '';
      this.sending = true;
      try {
        await this.onSubmit({
          type, content: content ?? '', timeoutSeconds: Number(timeoutSeconds), retries: Number(retries),
          ...(this.key ? { idempotencyKey: this.key } : {}),
        });
      } catch (err) {
        this.sendError = saveFailureMessage(err, "Couldn't send. Try again.");
      } finally {
        this.sending = false;
      }
    },
  },
}
</script>
