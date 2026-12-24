import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

// Each part of the repo runs somewhere different, so each gets that place's
// globals: the app in the browser, the unit suite in Vitest's jsdom, the UI
// suite and the configs in Node, with the UI suite's page.evaluate callbacks
// in the browser
export default [
    {
        ignores: ['dist/', 'coverage/', 'test-results/', 'playwright-report/'],
    },
    js.configs.recommended,
    ...pluginVue.configs['flat/essential'],
    {
        rules: {
            // `const { left, ...rest } = thing` leaves `left` out on purpose
            'no-unused-vars': ['error', { ignoreRestSiblings: true }],
            // Vuetify's data tables name their slots after columns, as in
            // v-slot:item.actions; the dot isn't a modifier
            'vue/valid-v-slot': ['error', { allowModifiers: true }],
        },
    },
    {
        files: ['src/**'],
        languageOptions: {
            globals: { ...globals.browser },
        },
    },
    {
        files: ['spec/unit/**', 'spec/helpers/*.js', 'spec/setup.js'],
        languageOptions: {
            globals: { ...globals.browser, ...globals.node, ...globals.vitest },
        },
    },
    {
        files: ['spec/ui/**', 'spec/helpers/ui/**', '*.config.js', '*.config.mjs'],
        languageOptions: {
            globals: { ...globals.node, ...globals.browser },
        },
    },
];
