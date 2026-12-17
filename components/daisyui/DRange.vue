<!-- components/daisyui/DRange.vue -->
<template>
  <div class="fieldset w-full">
    <legend
      v-if="label"
      class="fieldset-legend"
    >
      {{ label }}
    </legend>
    <input
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="modelValue"
      :class="rangeClasses"
      :disabled="disabled"
      @input="handleInput"
    >
    <p
      v-if="hint || showValues"
      class="label"
    >
      {{ hint || `${min} - ${max}` }}
    </p>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue: number | number[];
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  hint?: string;
  disabled?: boolean;
  showValues?: boolean;
  color?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error' | 'info';
}

const props = withDefaults(defineProps<Props>(), {
  min: 0,
  max: 100,
  step: 1,
  disabled: false,
  showValues: false,
  color: 'primary',
});

const emit = defineEmits<{
  'update:modelValue': [value: number | number[]];
}>();

const rangeClasses = computed(() => ['range', `range-${props.color}`]);

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement;
  emit('update:modelValue', Number(target.value));
};
</script>
