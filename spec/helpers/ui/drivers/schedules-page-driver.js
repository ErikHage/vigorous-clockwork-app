import { expectDisabled, expectHidden, expectText, expectVisible } from './assertions';
import { createRoutedPageDriver } from './routed-page-driver';
import { chooseOption } from './select';
import { rowWith } from './table';

export function createSchedulesPageDriver(page) {
    const row = name => rowWith(page, 'Schedules', name);
    const dialog = title => page.getByRole('dialog', { name: title });
    const addDialog = dialog('Add Schedule');
    const editDialog = dialog('Edit Schedule');
    const press = (name, label) => row(name).getByRole('button', { name: label, exact: true }).click();
    const cronIn = shown => shown.getByLabel(/^Cron/);

    const says = async text => expectVisible(
        page.locator('.fr-snackbar-queue__toast').getByRole('status').filter({ hasText: text }), `saying "${text}"`);

    return {
        ...createRoutedPageDriver(page, { title: 'Schedules', path: 'dashboard/schedules' }),

        async startAdding() {
            await page.getByRole('main').getByRole('button', { name: 'Add', exact: true }).click();
            await expectVisible(addDialog, 'opening the Add Schedule dialog');
        },

        async typeCron(cron) {
            await cronIn(addDialog).fill(cron);
        },

        async describesCronAs(description) {
            await expectVisible(addDialog.getByText(description, { exact: true }), `describing the cron as "${description}"`);
        },

        async cannotAdd() {
            await expectDisabled(addDialog.getByRole('button', { name: 'Add' }), 'adding a schedule that is not ready');
        },

        /** Fills the open dialog in and presses Add. What comes of it is another method's to check. */
        async fillInAndAdd({ name, action, cron }) {
            await addDialog.getByLabel(/^Name/).fill(name);
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^Action/ }), action);
            await cronIn(addDialog).fill(cron);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        async wasAdded() {
            await says('Schedule added');
            await expectHidden(addDialog, 'closing the Add Schedule dialog');
        },

        async addWasRefusedBecause(reason) {
            await expectVisible(addDialog.getByText(reason), `refusing the schedule because "${reason}"`);
        },

        async rename(name, newName, cron) {
            await press(name, `Edit ${name}`);
            await editDialog.getByLabel(/^Name/).fill(newName);
            await cronIn(editDialog).fill(cron);
            await editDialog.getByRole('button', { name: 'Save' }).click();
            await expectHidden(editDialog, 'closing the Edit Schedule dialog');
        },

        async deleteSchedule(name) {
            await press(name, `Delete ${name}`);
            const asking = dialog('Delete this schedule?');
            await expectVisible(asking.getByText(name), `asking before deleting ${name}`);
            await asking.getByRole('button', { name: 'Delete' }).click();
            await says('Schedule deleted');
        },

        async pause(name) {
            await press(name, `Pause ${name}`);
        },

        async resume(name) {
            await press(name, `Resume ${name}`);
        },

        async run(name) {
            await press(name, `Run ${name} now`);
            await says(`Started ${name}`);
        },

        /** Hovers over the action, as named for this schedule, and reads its tooltip. */
        async explains(name, label, hint) {
            await row(name).getByRole('button', { name: label, exact: true }).hover();
            await expectVisible(page.getByRole('tooltip', { name: hint, exact: true }), `explaining "${label}" as "${hint}"`);
        },

        async lists(name) {
            await expectVisible(row(name), `listing ${name}`);
        },

        /** Without a step that loads the page again: it does so itself, five seconds after its last answer. */
        async comesToList(name) {
            await expectVisible(row(name), `coming to list ${name} by itself`, 12_000);
        },

        async listsWithCron(name, cron) {
            await expectVisible(row(name).getByText(cron), `listing ${name} with the cron ${cron}`);
        },

        /** Only right after a step that removed it: before that, an empty page would pass too. */
        async noLongerLists(name) {
            await expectHidden(row(name), `no longer listing ${name}`);
        },

        async stateIs(name, state) {
            const what = `showing ${name} as ${state}`;

            await expectText(row(name).getByRole('cell').nth(5), state, what);
            await expectText(row(name).getByRole('cell').nth(3), state === 'Paused' ? '—' : /\d{4}/, `${what}, by its next run`);
        },

        async lastRunIs(name, result) {
            await expectText(row(name).getByRole('cell').nth(4), result, `showing how the last run of ${name} ended`);
        },
    };
}
