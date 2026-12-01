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

// CSP nonces are applied by server/plugins/csp-nonce.ts — a Nitro
// render:html hook that stamps the per-request nonce onto every script tag
// in the final document. A previous server-only useHead script here caused
// a head-teleport hydration mismatch (SSR head had a node the client's
// first render did not), so the bridge was removed.

// data-theme on <html> is maintained by @nuxtjs/color-mode itself via the
// `dataValue: 'theme'` option — it binds data-theme to the resolved
// colorMode.value (never 'system'), incl. SSR and system-change updates.
</script>
