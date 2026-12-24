/** The row of the table labelled `label` with a cell that reads exactly `text`. */
export const rowWith = (page, label, text) => page.getByRole('table', { name: label, exact: true }).getByRole('row')
    .filter({ has: page.getByRole('cell', { name: text, exact: true }) });
