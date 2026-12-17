<template>
  <div
    :class="[
      'card border border-base-300 bg-base-100 shadow-sm transition-colors duration-200',
      hoverColorClass,
      $attrs.class,
    ]"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
interface Props {
  hoverColor?:
    | 'primary'
    | 'secondary'
    | 'accent'
    | 'info'
    | 'success'
    | 'warning'
    | 'error'
    | 'purple'
    | 'blue'
    | 'green'
    | 'orange';
}

const props = withDefaults(defineProps<Props>(), {
  hoverColor: 'primary',
});

// Semantic colors only — the legacy rainbow names map to their nearest
// semantic equivalent so existing consumers stay valid without off-brand
// purple/orange accents leaking back in.
const hoverColorMap = {
  primary: 'hover:border-primary/50',
  secondary: 'hover:border-secondary/50',
  accent: 'hover:border-accent/50',
  info: 'hover:border-info/50',
  success: 'hover:border-success/50',
  warning: 'hover:border-warning/50',
  error: 'hover:border-error/50',
  purple: 'hover:border-primary/50',
  blue: 'hover:border-info/50',
  green: 'hover:border-success/50',
  orange: 'hover:border-warning/50',
};

const hoverColorClass = hoverColorMap[props.hoverColor];
</script>
