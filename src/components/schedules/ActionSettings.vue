<template>
  <fr-stack>
    <template v-for="setting in definitions" :key="setting.name">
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
  </fr-stack>
</template>

<script>
import { FrSelect, FrStack, FrTextarea, FrTextField } from '@feral-auth/vue-components';
import { valueError } from '@/utils/action-settings';

const LONG = 1_000;

/** A field for each setting the chosen action takes, made from the service's description of it. */
export default {
  name: 'ActionSettings',

  components: { FrSelect, FrStack, FrTextarea, FrTextField },

  props: {
    // The values, by the settings' names
    modelValue: { type: Object, required: true },
    // As the service describes them (utils/action-settings.js)
    definitions: { type: Array, required: true },
  },

  emits: ['update:modelValue'],

  methods: {
    labelOf: ({ name }) => name[0].toUpperCase() + name.slice(1),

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
