import { useClockworkStore } from "@/store/clockwork";

export const REFRESH_MS = 5_000;

/**
 * A mixin for a page that shows parts of the service's state: loads them when it opens, then again
 * five seconds after each answer, until it's left. A hidden tab loads nothing, and loads at once
 * when it's shown again. `refresh()` loads them now.
 */
export function liveRefresh(names) {
    return {
        data: () => ({ refreshing: false }),

        computed: {
            loadErrors() {
                return useClockworkStore().errorsOf(names);
            },
        },

        methods: {
            /** For the Refresh button, which shows that it's working. */
            async refreshNow() {
                this.refreshing = true;
                await this.refresh();
                this.refreshing = false;
            },

            async refresh() {
                clearTimeout(this.refreshTimer);
                await useClockworkStore().load(names);
                this.scheduleRefresh();
            },

            scheduleRefresh() {
                // Two loads may have been going at once: keep one timer
                clearTimeout(this.refreshTimer);
                if (!this.left && !document.hidden) {
                    this.refreshTimer = setTimeout(() => this.refresh(), REFRESH_MS);
                }
            },

            onVisibilityChange() {
                if (document.hidden) {
                    clearTimeout(this.refreshTimer);
                } else {
                    this.refresh();
                }
            },
        },

        mounted() {
            document.addEventListener('visibilitychange', this.onVisibilityChange);
            this.refresh();
        },

        beforeUnmount() {
            this.left = true;
            clearTimeout(this.refreshTimer);
            document.removeEventListener('visibilitychange', this.onVisibilityChange);
        },
    };
}
