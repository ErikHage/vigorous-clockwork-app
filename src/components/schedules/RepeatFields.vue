<template>
  <fr-stack>
    <fr-select :model-value="modelValue.often" @update:model-value="chooseOften" label="How often" :options="howOften"
               option-label="label" option-value="value" required :error="isCustom ? undefined : error"/>

    <fr-select v-if="modelValue.often === 'minutes'" :model-value="modelValue.minuteStep"
               @update:model-value="minuteStep => change({ minuteStep })" label="Every" :options="minuteSteps"
               option-label="label" option-value="value" required/>

    <fr-grid v-else-if="modelValue.often === 'hours'" :min-item-width="160">
      <fr-select :model-value="modelValue.hourStep" @update:model-value="hourStep => change({ hourStep })" label="Every"
                 :options="hourSteps" option-label="label" option-value="value" required/>
      <fr-text-field :model-value="modelValue.minute" @update:model-value="minute => change({ minute })"
                     label="Minutes past the hour" type="number" :min="0" :max="59" required :error="minuteError"/>
    </fr-grid>

    <fr-text-field v-else-if="isCustom" :model-value="modelValue.cron" @update:model-value="cron => change({ cron })"
                   label="Cron" required :error="error" hint="Minute, hour, day of month, month, day of week"
                   persistent-hint/>

    <template v-else>
      <fr-checkbox-group v-if="modelValue.often === 'weekly'" :model-value="modelValue.weekdays"
                         @update:model-value="weekdays => change({ weekdays })" label="On" :options="weekdays"
                         option-label="label" option-value="value" required
                         :description="modelValue.weekdays.length ? undefined : 'Pick at least one day'"/>
      <fr-grid :min-item-width="160">
        <fr-select v-if="modelValue.often === 'monthly'" :model-value="modelValue.monthDay"
                   @update:model-value="monthDay => change({ monthDay })" label="Day of the month" :options="monthDays"
                   :option-label="day => String(day)" required
                   :hint="modelValue.monthDay > 28 ? 'Skips the months without one' : undefined" persistent-hint/>
        <fr-time-field :model-value="modelValue.time" @update:model-value="time => change({ time })" label="Time"
                       format="ampm" required/>
      </fr-grid>
    </template>
  </fr-stack>
</template>

<script>
import { FrCheckboxGroup, FrGrid, FrSelect, FrStack, FrTextField, FrTimeField } from '@feral-auth/vue-components';
import { cronOf, CUSTOM, HOUR_STEPS, HOW_OFTEN, MINUTE_STEPS, WEEKDAYS } from '@/utils/repeats';

const steps = (numbers, unit) => numbers.map(value => ({ label: value === 1 ? `1 ${unit}` : `${value} ${unit}s`, value }));

/** How often a schedule repeats, in plain choices, or as a cron expression. */
export default {
  name: 'RepeatFields',

  components: { FrCheckboxGroup, FrGrid, FrSelect, FrStack, FrTextField, FrTimeField },

  props: {
    // A repeat, as utils/repeats.js makes them
    modelValue: { type: Object, required: true },
    // What is wrong with the cron it makes
    error: { type: String, default: undefined },
  },

  emits: ['update:modelValue'],

  data() {
    return {
      howOften: HOW_OFTEN,
      minuteSteps: steps(MINUTE_STEPS, 'minute'),
      hourSteps: steps(HOUR_STEPS, 'hour'),
      weekdays: WEEKDAYS,
      monthDays: Array.from({ length: 31 }, (_, index) => index + 1),
    };
  },

  computed: {
    isCustom() {
      return this.modelValue.often === CUSTOM;
    },

    minuteError() {
      return cronOf(this.modelValue) ? undefined : 'A whole number from 0 to 59';
    },
  },

  methods: {
    change(changes) {
      this.$emit('update:modelValue', { ...this.modelValue, ...changes });
    },

    // Custom starts from the cron the fields made, to be adjusted
    chooseOften(often) {
      this.change(often === CUSTOM ? { often, cron: cronOf(this.modelValue) } : { often });
    },
  },
}
</script>
