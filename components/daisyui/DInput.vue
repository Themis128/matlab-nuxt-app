<!-- components/daisyui/DInput.vue -->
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
    <div
      v-if="icon"
      class="relative"
    >
      <Icon
        :name="icon"
        class="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-base-content/40"
      />
      <input
        :type="type"
        :placeholder="placeholder"
        :value="modelValue"
        :disabled="disabled"
        :class="[inputClasses, 'pl-10']"
        @input="handleInput"
      >
    </div>
    <input
      v-else
      :type="type"
      :placeholder="placeholder"
      :value="modelValue"
      :disabled="disabled"
      :class="inputClasses"
      @input="handleInput"
    >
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
  label?: string;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  required?: boolean;
  hint?: string;
  error?: string | boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  icon?: string;
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  disabled: false,
  required: false,
  size: 'md',
});

const emit = defineEmits<{
  'update:modelValue': [value: string | number | undefined];
}>();

const handleInput = (event: Event) => {
  const raw = (event.target as HTMLInputElement).value;
  if (props.type === 'number') {
    if (raw === '') {
      emit('update:modelValue', undefined);
      return;
    }
    const n = Number(raw);
    emit('update:modelValue', Number.isNaN(n) ? undefined : n);
    return;
  }
  emit('update:modelValue', raw);
};

const inputClasses = computed(() => [
  'input',
  `input-${props.size}`,
  'w-full',
  {
    'input-error': props.error,
  },
]);
</script>
