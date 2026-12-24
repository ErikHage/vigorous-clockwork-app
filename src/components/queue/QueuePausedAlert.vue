<template>
  <fr-alert v-if="queue.paused" color="warning" title="The queue is paused">
    Messages are still taken in, but none are handled until it's resumed.
  </fr-alert>
</template>

<script>
import { mapState } from "pinia";
import { FrAlert } from "@feral-auth/vue-components";
import { useClockworkStore } from "@/store/clockwork";

/** Says so while the queue is paused. Its page must load the `queue` part. */
export default {
  name: 'QueuePausedAlert',

  components: { FrAlert },

  computed: mapState(useClockworkStore, ['queue']),
}
</script>
