import { flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createMemoryHistory, createRouter } from 'vue-router';

import { mountWithPlugins } from './mount';

/** Mounts a page and waits for its first load. Its dialogs render into document.body. */
export async function mountPage(page) {
    const pinia = createPinia();
    setActivePinia(pinia);
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:all(.*)*', component: page }] });
    const wrapper = mountWithPlugins(page, { global: { plugins: [pinia, router] }, attachTo: document.body });
    await flushPromises();
    return wrapper;
}

/** What each row of the table labelled `label` reads, cell by cell. */
export const rowsOf = (wrapper, label) => wrapper.find(`table[aria-label="${label}"]`).findAll('tbody tr')
    .map(row => row.findAll('td').map(cell => cell.text()));
