<template>
  <div class="mb-8 flex items-center justify-between px-3 py-4">
    <div class="flex items-center gap-3">
      <div
        class="flex h-8 w-8 items-center justify-center rounded-lg bg-primary"
      >
        <span class="text-sm font-bold text-primary-content">M</span>
      </div>
      <div
        v-if="open"
        class="transition-opacity duration-200"
      >
        <h1 class="text-lg font-bold text-gray-900 dark:text-white">
          Mobile Price
        </h1>
        <p class="text-xs text-base-content/50 dark:text-base-content/40">
          Intelligence
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  open: boolean;
}

defineProps<Props>();
</script>
