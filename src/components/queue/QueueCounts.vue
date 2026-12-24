<template>
  <fr-grid :min-item-width="180">
    <fr-card v-for="count in counts" :key="count.label">
      <fr-text variant="body2" muted>{{ count.label }}</fr-text>
      <fr-text variant="h4" as="div" tabular>{{ orDash(count.value?.toLocaleString()) }}</fr-text>
    </fr-card>
  </fr-grid>
</template>

<script>
import { FrCard, FrGrid, FrText, orDash } from "@feral-auth/vue-components";

/** How many messages wait at each priority, and how many there is room for. A dash until loaded. */
export default {
  name: 'QueueCounts',

  components: { FrCard, FrGrid, FrText },

  props: { queue: { type: Object, required: true } },

  computed: {
    counts() {
      return [
        { label: 'High priority waiting', value: this.queue.highPriority },
        { label: 'Low priority waiting', value: this.queue.lowPriority },
        { label: 'Capacity', value: this.queue.capacity },
      ];
    },
  },

  methods: { orDash },
}
</script>
