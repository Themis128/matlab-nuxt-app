<template>
  <!--
    DaisyUI best practice: data-theme is applied to <html> by plugin
    This wrapper uses semantic DaisyUI classes for consistent theming
  -->
  <div class="min-h-screen bg-base-100">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
    <!-- DaisyUI Toast Container -->
    <DToastContainer />
  </div>
</template>

<script setup lang="ts">
/**
 * App.vue - Root component with DaisyUI theme integration
 *
 * DaisyUI theme is applied via:
 * - @nuxtjs/color-mode dataValue (applies data-theme to <html> element)
 * - Theme switching is handled by @nuxtjs/color-mode module
 *
 * According to DaisyUI documentation:
 * - data-theme should be on the root HTML element (handled by @nuxtjs/color-mode dataValue)
 * - Use semantic color classes: bg-base-100, bg-base-200, text-base-content
 * - Components automatically adapt to the current theme
 */

// CSP nonce bridge: server/middleware/security-headers.ts generates a
// per-request nonce and stores it on event.context.cspNonce, but Nuxt only
// applies a nonce to its bootstrap/payload scripts when it finds one in the
// rendered <head> (extractCspNonce). Injecting an empty nonced script tag
// server-side is the documented way to propagate it — without this every
// inline script is CSP-blocked and hydration breaks.
if (import.meta.server) {
  const nonce = useRequestEvent()?.context?.cspNonce as string | undefined;
  if (nonce) {
    useHead({
      script: [{ innerHTML: '', nonce, tagPosition: 'head' as const }],
    });
  }
}

// data-theme on <html> is maintained by @nuxtjs/color-mode itself via the
// `dataValue: 'theme'` option — it binds data-theme to the resolved
// colorMode.value (never 'system'), incl. SSR and system-change updates.
</script>
