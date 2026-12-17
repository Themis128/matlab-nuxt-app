<template>
  <section class="border-b border-base-300 bg-base-100 py-12 sm:py-16">
    <div class="container mx-auto px-4 sm:px-6 lg:px-8">
      <div class="mb-10 text-center">
        <div
          v-if="badge"
          class="mb-4 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary"
        >
          <Icon
            v-if="badgeIcon"
            :name="badgeIcon"
            class="h-4 w-4"
          />
          {{ badge }}
        </div>

        <h1 class="mb-4 text-3xl font-bold text-base-content sm:text-4xl">
          <slot name="title">
            {{ title }}
          </slot>
        </h1>

        <p
          v-if="description"
          class="mx-auto max-w-2xl text-lg text-base-content/60"
        >
          {{ description }}
        </p>
        <p
          v-else
          class="mx-auto max-w-2xl text-lg text-base-content/60"
        >
          <slot name="description" />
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
  // Kept for backward compatibility — variants no longer change the visuals,
  // the calm single treatment is intentional.
  variant?: 'default' | 'purple' | 'blue' | 'green';
}

withDefaults(defineProps<Props>(), {
  title: undefined,
  description: undefined,
  badge: undefined,
  badgeIcon: undefined,
  variant: 'default',
});
</script>
