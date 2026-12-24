<template>
  <fr-grid :min-item-width="150">
    <fr-card v-for="count in counts" :key="count.label">
      <fr-text variant="body2" muted>{{ count.label }}</fr-text>
      <fr-text variant="h4" as="div" tabular>{{ orDash(count.value?.toLocaleString()) }}</fr-text>
    </fr-card>
  </fr-grid>
</template>

<script>
import { FrCard, FrGrid, FrText, orDash } from "@feral-auth/vue-components";

/** How many messages there are of each kind, and how many there is room for. A dash until loaded. */
export default {
  name: 'QueueCounts',

  components: { FrCard, FrGrid, FrText },

  props: { queue: { type: Object, required: true } },

  computed: {
    counts() {
      return [
        { label: 'High priority waiting', value: this.queue.highPriority },
        { label: 'Low priority waiting', value: this.queue.lowPriority },
        { label: 'To be retried', value: this.queue.retrying },
        { label: 'Failed', value: this.queue.failed },
        { label: 'Capacity', value: this.queue.capacity },
      ];
    },
  },

  methods: { orDash },
}
</script>
