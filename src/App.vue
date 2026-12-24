<template>
  <!-- The side drawer, and the toolbar with the theme menu. The drawer reads "Feral" over the
       app's name. There is no sign-on yet, so every page is in this frame and there is no user
       menu (FUTURE_WORK.md) -->
  <fr-app-shell
      title="Feral"
      subtitle="Vigorous Clockwork"
      storage-prefix="vigorous-clockwork"
      :sections="sections"
      :active-view="activeView"
  >
    <router-view/>
  </fr-app-shell>
</template>

<script>
import { FrAppShell } from "@feral-auth/vue-components";
import { activeViewFor, sectionsFor } from "@/utils/navigation";

export default {
  name: 'App',

  components: { FrAppShell },

  computed: {
    sections() {
      return sectionsFor();
    },

    activeView() {
      return activeViewFor(this.$route.path);
    },
  },
}
</script>
