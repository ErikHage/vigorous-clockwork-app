import { expectVisible } from './assertions';

/** The app says `text` in a toast. */
export const says = (page, text) => expectVisible(
    page.locator('.fr-snackbar-queue__toast').getByRole('status').filter({ hasText: text }), `saying "${text}"`);
