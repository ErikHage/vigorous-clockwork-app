<template>
  <fr-dialog
      :model-value="message !== null"
      @update:model-value="open => open || onClose()"
      title="Message"
      :subtitle="message?.type"
      closable
      scrollable
  >
    <fr-stack v-if="message">
      <fr-copy-field :text="message.messageId"/>
      <fr-text variant="body2" muted>Received {{ formatDateTime(message.receivedAt, { seconds: true }) }}</fr-text>
      <fr-text v-if="message.finishedAt" variant="body2" muted>
        Finished {{ formatDateTime(message.finishedAt, { seconds: true }) }}
      </fr-text>
      <fr-alert v-if="message.error" color="danger" :text="message.error"/>
      <fr-code-block label="Content" copyable :max-height="400">{{ message.content }}</fr-code-block>
    </fr-stack>
  </fr-dialog>
</template>

<script>
import {
  formatDateTime, FrAlert, FrCodeBlock, FrCopyField, FrDialog, FrStack, FrText,
} from "@feral-auth/vue-components";

/** One message, waiting or finished, with the whole of its content. Open while there is one. */
export default {
  name: 'MessageDialog',

  components: { FrAlert, FrCodeBlock, FrCopyField, FrDialog, FrStack, FrText },

  props: {
    message: { type: Object, default: null },
    onClose: { type: Function, required: true },
  },

  methods: { formatDateTime },
}
</script>
