<template>
  <fr-stack>
    <fr-grid v-for="row in rows" :key="row[0].name" :min-item-width="120">
      <template v-for="setting in row" :key="setting.name">
        <fr-select v-if="setting.kind === 'CHOICE'" :model-value="modelValue[setting.name]"
                   @update:model-value="value => change(setting.name, value)" :label="labelOf(setting)"
                   :options="setting.choices" :option-label="choice => choice" :required="setting.required"/>
        <fr-textarea v-else-if="isLong(setting)" :model-value="modelValue[setting.name]"
                     @update:model-value="value => change(setting.name, value)" :label="labelOf(setting)" :rows="2"
                     :required="setting.required" :hint="setting.description" :error="errorOf(setting)"/>
        <fr-text-field v-else :model-value="modelValue[setting.name]"
                       @update:model-value="value => change(setting.name, value)" :label="labelOf(setting)"
                       :type="setting.kind === 'NUMBER' ? 'number' : 'text'"
                       :required="setting.required || setting.kind === 'NUMBER'" :hint="setting.description"
                       :error="errorOf(setting)"/>
      </template>
    </fr-grid>
  </fr-stack>
</template>

<script>
import { FrGrid, FrSelect, FrStack, FrTextarea, FrTextField } from '@feral-auth/vue-components';
import { labelOf, rowsOf, valueError } from '@/utils/action-settings';

// The most a one-line field takes. An address can be this long, but is one line all the same
const LONG = 2_000;

/** A field for each setting the chosen action takes, made from the service's description of it. */
export default {
  name: 'ActionSettings',

  components: { FrGrid, FrSelect, FrStack, FrTextarea, FrTextField },

  props: {
    // The values, by the settings' names
    modelValue: { type: Object, required: true },
    // As the service describes them (utils/action-settings.js)
    definitions: { type: Array, required: true },
  },

  emits: ['update:modelValue'],

  computed: {
    rows() {
      return rowsOf(this.definitions);
    },
  },

  methods: {
    labelOf,

    isLong: ({ kind, max }) => kind === 'TEXT' && max > LONG,

    // A required one left empty is said by the field itself
    errorOf(setting) {
      const error = valueError(setting, this.modelValue[setting.name]);
      return error === 'Required' ? undefined : error;
    },

    change(name, value) {
      this.$emit('update:modelValue', { ...this.modelValue, [name]: value });
    },
  },
}
</script>
