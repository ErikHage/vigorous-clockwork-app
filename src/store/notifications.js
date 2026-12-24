import { useToast } from '@feral-auth/vue-components';

/**
 * What the app has to say about an action the user took, shown as toasts, one after another, by
 * FrAppShell. A page that couldn't load says so on the page instead, since a toast goes.
 */
export const appToast = useToast();

const messageTimeout = 3000;

/** `type` is success, error, warning or info. */
export function notify(type, text) {
    appToast.show(text, { color: type, timeout: messageTimeout });
}
