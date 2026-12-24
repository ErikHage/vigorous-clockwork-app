<template>
  <fr-alert v-if="scheduler.paused" color="warning" title="Everything is paused">
    Nothing runs on schedule until it's resumed. Repeating schedules miss their runs; one-offs wait.
  </fr-alert>
</template>

<script>
import { mapState } from "pinia";
import { FrAlert } from "@feral-auth/vue-components";
import { useClockworkStore } from "@/store/clockwork";

/** Says so while every schedule is paused. Its page must load the `scheduler` part. */
export default {
  name: 'PausedAlert',

  components: { FrAlert },

  computed: mapState(useClockworkStore, ['scheduler']),
}
</script>
