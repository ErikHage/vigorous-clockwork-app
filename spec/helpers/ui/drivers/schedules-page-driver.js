import { expectCount, expectDisabled, expectHidden, expectText, expectValue, expectVisible } from './assertions';
import { createRoutedPageDriver } from './routed-page-driver';
import { chooseOption } from './select';
import { rowWith } from './table';
import { says as saysOn } from './toast';

export function createSchedulesPageDriver(page) {
    const row = name => rowWith(page, 'Schedules', name);
    const dialog = title => page.getByRole('dialog', { name: title });
    const addDialog = dialog('Add Schedule');
    const editDialog = dialog('Edit Schedule');
    const press = (name, label) => row(name).getByRole('button', { name: label, exact: true }).click();
    const often = (shown, choice) => chooseOption(page, shown.getByRole('combobox', { name: /^How often/ }), choice);
    const fillCron = async (shown, cron) => {
        await often(shown, 'Custom (cron)');
        await shown.getByLabel(/^Cron/).fill(cron);
    };
    const fillTime = async time => {
        await addDialog.getByRole('textbox', { name: /^Time/ }).fill(time);
        await addDialog.getByRole('textbox', { name: /^Time/ }).press('Enter');
    };

    const says = text => saysOn(page, text);

    const nextRunOf = name => row(name).getByRole('cell').nth(3);
    const stateOf = name => row(name).getByRole('cell').nth(5);
    const headerButton = label => page.getByRole('main').getByRole('button', { name: label, exact: true });
    const everythingIsPaused = page.getByRole('main').getByText('Everything is paused');

    const nextMonth = day => {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth() + 1, day);
    };

    return {
        ...createRoutedPageDriver(page, { title: 'Schedules', path: 'dashboard/schedules' }),

        async startAdding() {
            await page.getByRole('main').getByRole('button', { name: 'Add', exact: true }).click();
            await expectVisible(addDialog, 'opening the Add Schedule dialog');
        },

        async typeCron(cron) {
            await fillCron(addDialog, cron);
        },

        /** Fills the open dialog in with days, all by their short names, and a time, and presses Add. */
        async fillInWeeklyAndAdd({ name, action, days, time }) {
            await addDialog.getByLabel(/^Name/).fill(name);
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^Action/ }), action);
            await often(addDialog, 'Every week');
            for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) {
                await addDialog.getByRole('checkbox', { name: day, exact: true }).setChecked(days.includes(day));
            }
            await fillTime(time);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        async opensAsWeekly(name, days, time) {
            await press(name, `Edit ${name}`);
            const inGroup = editDialog.getByRole('group', { name: /^On/ });

            await expectCount(inGroup.getByRole('checkbox', { checked: true }), days.length, `ticking ${days.join(' and ')} for ${name}`);
            for (const day of days) {
                await expectVisible(inGroup.getByRole('checkbox', { name: day, exact: true, checked: true }), `ticking ${day} for ${name}`);
            }
            await expectValue(editDialog.getByRole('textbox', { name: /^Time/ }), time, `showing the time of ${name}`);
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
            await fillCron(addDialog, cron);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        /** Fills the open dialog in to queue a message of `type`, once a year, and presses Add. */
        async fillInMessageAndAdd({ name, type, content, cron }) {
            await addDialog.getByLabel(/^Name/).fill(name);
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^Action/ }), 'QUEUE_MESSAGE');
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^Type/ }), type);
            await addDialog.getByLabel(/^Content/).fill(content);
            await fillCron(addDialog, cron);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        /** Fills the open dialog in to call `url`, and presses Add. */
        async fillInCallAndAdd({ name, url, cron }) {
            await addDialog.getByLabel(/^Name/).fill(name);
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^Action/ }), 'CALL_URL');
            await addDialog.getByLabel(/^URL/).fill(url);
            await fillCron(addDialog, cron);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        async rejectsCallBecause(reason) {
            await expectVisible(addDialog.getByText(reason), `rejecting the call because "${reason}"`);
        },

        async opensWithMessage(name, content) {
            await press(name, `Edit ${name}`);
            await expectValue(editDialog.getByLabel(/^Content/), content, `showing the message ${name} queues`);
        },

        /** Fills the open dialog in to run after the schedule named `leader`, and presses Add. */
        async fillInFollowerAndAdd({ name, action, leader }) {
            await addDialog.getByLabel(/^Name/).fill(name);
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^Action/ }), action);
            await addDialog.getByRole('button', { name: 'After another', exact: true }).click();
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^After/ }), leader);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        async listsAsAfter(name, leader) {
            await expectVisible(row(name).getByText(`After ${leader}`, { exact: true }), `listing ${name} as running after ${leader}`);
        },

        async stop(name) {
            await press(name, `Stop ${name}`);
            await says(`Stopping ${name}`);
        },

        async wasAdded() {
            await says('Schedule added');
            await expectHidden(addDialog, 'closing the Add Schedule dialog');
        },

        async rejectsCronBecause(reason) {
            await expectVisible(addDialog.getByText(reason), `rejecting the cron because "${reason}"`);
        },

        async fillInOneOffAndAdd({ name, action, day, time }) {
            const date = nextMonth(day);
            const id = [date.getFullYear(), date.getMonth() + 1, day].map(part => String(part).padStart(2, '0')).join('-');

            await addDialog.getByLabel(/^Name/).fill(name);
            await chooseOption(page, addDialog.getByRole('combobox', { name: /^Action/ }), action);
            await addDialog.getByRole('button', { name: 'Once', exact: true }).click();
            await addDialog.getByLabel(/^Date/).click();
            const calendar = page.locator('#schedule-day-menu');
            await calendar.getByRole('button', { name: 'Next month' }).click();
            await calendar.locator(`#schedule-day-day-${id}`).click();
            await fillTime(time);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        async listsOneOff(name, day, time) {
            const month = nextMonth(day).toLocaleString('en-US', { month: 'short' });
            const at = `${month} ${day}, ${nextMonth(day).getFullYear()}, ${time}`;

            await expectVisible(row(name).getByText('Once', { exact: true }), `listing ${name} as running once`);
            await expectText(nextRunOf(name), at, `showing when ${name} runs`);
        },

        async previewsFiveRunsAt(time) {
            const runs = addDialog.getByRole('list', { name: 'Next runs' }).getByRole('listitem');

            await expectCount(runs, 5, 'previewing the next runs');
            await expectCount(runs.filter({ hasText: time }), 5, `previewing the next runs, each at ${time}`);
        },

        /** Opens the Add dialog on a copy, and adds it under `copyName`. */
        async duplicate(name, copyName) {
            await press(name, `Duplicate ${name}`);
            await expectVisible(addDialog, `opening a copy of ${name}`);
            await addDialog.getByLabel(/^Name/).fill(copyName);
            await addDialog.getByRole('button', { name: 'Add' }).click();
        },

        async pauseAll() {
            await headerButton('Pause all').click();
            await expectVisible(everythingIsPaused, 'pausing everything');
        },

        async resumeAll() {
            await headerButton('Resume all').click();
            await expectHidden(everythingIsPaused, 'resuming everything');
        },

        async holdsBack(name) {
            await expectText(stateOf(name), 'Active', `showing ${name} as active still`);
            await expectText(nextRunOf(name), '—', `planning no run of ${name}`);
        },

        /** Up to a few seconds until it's due, and five more for the page to refresh. */
        async comesToBeDone(name) {
            await expectText(stateOf(name), 'Done', `coming to show ${name} as done`, 15_000);
            await expectText(nextRunOf(name), '—', `planning no more runs of ${name}`);
        },

        async rename(name, newName, cron) {
            await press(name, `Edit ${name}`);
            await editDialog.getByLabel(/^Name/).fill(newName);
            await fillCron(editDialog, cron);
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

            await expectText(stateOf(name), state, what);
            await expectText(nextRunOf(name), state === 'Paused' ? '—' : /\d{4}/, `${what}, by its next run`);
        },

        async lastRunIs(name, result) {
            await expectText(row(name).getByRole('cell').nth(4), result, `showing how the last run of ${name} ended`, 12_000);
        },
    };
}
