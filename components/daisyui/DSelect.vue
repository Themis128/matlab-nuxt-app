<!-- components/daisyui/DSelect.vue -->
<template>
  <div class="fieldset w-full">
    <legend
      v-if="label"
      class="fieldset-legend"
    >
      {{ label }}<span
        v-if="required"
        class="text-error"
      > *</span>
    </legend>
    <select
      :value="modelValue"
      :disabled="disabled"
      :class="selectClasses"
      @change="$emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option
        v-if="placeholder"
        disabled
        :selected="!modelValue"
      >
        {{ placeholder }}
      </option>
      <option
        v-for="(option, index) in options"
        :key="getOptionKey(option, index)"
        :value="getOptionValue(option)"
      >
        {{ getOptionLabel(option) }}
      </option>
    </select>
    <p
      v-if="hint || error"
      :class="['label', { 'text-error': error }]"
    >
      {{ error || hint }}
    </p>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue: string | number | null | undefined;
  options: any[];
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  hint?: string;
  error?: string | boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  optionLabel?: string | ((option: any) => string);
  optionValue?: string | ((option: any) => string | number);
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
  required: false,
  size: 'md',
  optionLabel: 'label',
  optionValue: 'value',
});

defineEmits<{
  'update:modelValue': [value: string | number | null];
}>();

const selectClasses = computed(() => [
  'select',
  `select-${props.size}`,
  'w-full',
  {
    'select-error': props.error,
  },
]);

const getOptionLabel = (option: any): string => {
  if (typeof props.optionLabel === 'function') {
    return props.optionLabel(option);
  }
  return option[props.optionLabel] || String(option);
};

const getOptionValue = (option: any): string | number | null => {
  if (typeof props.optionValue === 'function') {
    return props.optionValue(option);
  }
  // `option[key] ?? option` is wrong for {value: null} options — `null ??`
  // falls through and returns the whole object, which DOM reflects as
  // "[object Object]" (and SSR can't serialize it → hydration mismatch).
  if (option !== null && typeof option === 'object' && props.optionValue in option) {
    return option[props.optionValue];
  }
  return option;
};

const getOptionKey = (option: any, index: number): string | number => {
  const value = getOptionValue(option);
  // Null/undefined are valid option values but cannot identify a vnode key.
  return value === null || value === undefined ? `option-${index}` : value;
};
</script>
