<template>
  <section :class="['py-12 sm:py-16', backgroundClass]">
    <div class="container mx-auto px-4 sm:px-6 lg:px-8">
      <div
        v-if="title || $slots.title || $slots.badge"
        class="mb-10 text-center"
      >
        <div
          v-if="badge || $slots.badge"
          class="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary"
        >
          <Icon
            v-if="badgeIcon"
            :name="badgeIcon"
            class="h-4 w-4"
          />
          <slot name="badge">
            {{ badge }}
          </slot>
        </div>

        <h2
          v-if="title || $slots.title"
          class="mb-4 text-2xl font-bold text-base-content sm:text-3xl"
        >
          <slot name="title">
            {{ title }}
          </slot>
        </h2>

        <p
          v-if="description || $slots.description"
          class="mx-auto max-w-2xl text-lg text-base-content/60"
        >
          <slot name="description">
            {{ description }}
          </slot>
        </p>
      </div>

      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
interface Props {
  title?: string;
  description?: string;
  badge?: string;
  badgeIcon?: string;
  variant?: 'default' | 'light' | 'dark';
  // Kept for backward compatibility — decorative gradients were removed.
  showGradient?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: undefined,
  description: undefined,
  badge: undefined,
  badgeIcon: undefined,
  variant: 'default',
  showGradient: true,
});

const backgroundClassMap = {
  default: 'bg-base-100',
  light: 'bg-base-100',
  dark: 'bg-base-200',
};

const backgroundClass = backgroundClassMap[props.variant];
</script>
