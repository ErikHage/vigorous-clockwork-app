<template>
  <fr-btn icon="mdi-refresh" variant="text" :loading="loading">Refresh</fr-btn>
</template>

<script>
import { FrBtn } from "@feral-auth/vue-components";

/** Loads a page's state now, rather than at its next refresh. */
export default {
  name: 'RefreshButton',

  components: { FrBtn },

  props: { loading: Boolean },
}
</script>
