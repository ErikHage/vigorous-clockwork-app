import { expectHidden, expectText, expectVisible } from './assertions';
import { createRoutedPageDriver } from './routed-page-driver';
import { chooseOption } from './select';
import { rowWith } from './table';

export function createRunsPageDriver(page) {
    const row = name => rowWith(page, 'Runs', name).first();
    const details = name => row(name).getByRole('cell').nth(7);

    return {
        ...createRoutedPageDriver(page, { title: 'Runs', path: 'dashboard/runs' }),

        async lists(name, result, started) {
            await expectVisible(row(name), `listing a run of ${name}`);
            await expectText(row(name).getByRole('cell').nth(2), started, `showing how the run of ${name} was started`);
            await expectText(row(name).getByRole('cell').nth(5), result, `showing how the run of ${name} ended`);
        },

        async givesTheReason(name, error) {
            await expectVisible(details(name).getByText(error, { exact: true }), `showing why the run of ${name} failed`);
        },

        async saysWhatItDid(name, output) {
            await expectVisible(details(name).getByText(output, { exact: true }), `showing what the run of ${name} did`);
        },

        async filterBySchedule(name) {
            await chooseOption(page, page.getByRole('combobox', { name: 'Schedule' }), name);
        },

        async filterByResult(result) {
            await page.getByRole('group', { name: 'Result' }).getByRole('button', { name: result, exact: true }).click();
        },

        /** After a filter, with a run that is still listed checked first. */
        async leavesOut(name) {
            await expectHidden(row(name), `leaving out the runs of ${name}`);
        },
    };
}
