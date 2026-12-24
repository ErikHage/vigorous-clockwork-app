<template>
  <fr-chip :label="look.label" :color="look.color" size="small"/>
</template>

<script>
import { FrChip } from "@feral-auth/vue-components";

const looks = {
  SUCCEEDED: { label: 'Succeeded', color: 'success' },
  PROCESSED: { label: 'Processed', color: 'success' },
  FAILED: { label: 'Failed', color: 'danger' },
  STOPPED: { label: 'Stopped', color: 'warning' },
  CANCELLED: { label: 'Cancelled', color: 'neutral' },
};

/** How a run or a message ended, as the service names it. */
export default {
  name: 'ResultChip',

  components: { FrChip },

  props: { result: { type: String, required: true } },

  computed: {
    look() {
      return looks[this.result] ?? { label: this.result, color: 'neutral' };
    },
  },
}
</script>
