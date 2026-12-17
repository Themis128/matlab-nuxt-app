<template>
  <span
    class="inline-flex items-center gap-2"
    aria-label="Cloudless"
  >
    <svg
      :width="size"
      :height="Math.round(size * 0.875)"
      viewBox="0 0 32 28"
      xmlns="http://www.w3.org/2000/svg"
      class="shrink-0 text-primary"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          :id="`${uid}-body`"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop
            offset="0%"
            stop-color="currentColor"
          />
          <stop
            offset="55%"
            stop-color="currentColor"
            stop-opacity="0.92"
          />
          <stop
            offset="100%"
            stop-color="currentColor"
            stop-opacity="0.72"
          />
        </linearGradient>
        <radialGradient
          :id="`${uid}-spec`"
          cx="45%"
          cy="20%"
          r="42%"
        >
          <stop
            offset="0%"
            stop-color="#fff"
            stop-opacity="0.55"
          />
          <stop
            offset="60%"
            stop-color="#fff"
            stop-opacity="0.18"
          />
          <stop
            offset="100%"
            stop-color="#fff"
            stop-opacity="0"
          />
        </radialGradient>
        <linearGradient
          :id="`${uid}-rim`"
          x1="0"
          y1="1"
          x2="0"
          y2="0.6"
        >
          <stop
            offset="0%"
            stop-color="#000"
            stop-opacity="0.18"
          />
          <stop
            offset="100%"
            stop-color="#000"
            stop-opacity="0"
          />
        </linearGradient>
      </defs>
      <path
        d="M6 22 A6 6 0 0 1 6 10 A4 4 0 0 1 10.5 7 A7 7 0 0 1 23 5.2 A6 6 0 0 1 28.5 14 A5 5 0 0 1 26 22 Z"
        :fill="`url(#${uid}-body)`"
      />
      <path
        d="M6 22 A6 6 0 0 1 6 10 A4 4 0 0 1 10.5 7 A7 7 0 0 1 23 5.2 A6 6 0 0 1 28.5 14 A5 5 0 0 1 26 22 Z"
        :fill="`url(#${uid}-rim)`"
      />
      <path
        d="M6 22 A6 6 0 0 1 6 10 A4 4 0 0 1 10.5 7 A7 7 0 0 1 23 5.2 A6 6 0 0 1 28.5 14 A5 5 0 0 1 26 22 Z"
        :fill="`url(#${uid}-spec)`"
      />
      <ellipse
        cx="13.5"
        cy="7.6"
        rx="2.6"
        ry="1.0"
        fill="#fff"
        opacity="0.5"
      />
    </svg>
    <span
      v-if="wordmark"
      class="font-semibold tracking-tight text-base-content"
    >
      cloudless<span class="text-primary">.gr</span>
    </span>
  </span>
</template>

<script setup lang="ts">
interface Props {
  size?: number;
  wordmark?: boolean;
}

withDefaults(defineProps<Props>(), {
  size: 26,
  wordmark: false,
});

// Unique gradient IDs per instance — duplicate IDs across inline SVGs
// break fill references when several logos render on one page.
const uid = `cm-${Math.random().toString(36).slice(2, 8)}`;
</script>
