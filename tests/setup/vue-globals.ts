/**
 * Setup Vue globals for Vitest tests
 * Ensures Vue reactivity functions are available globally
 */
import { ref, computed, readonly, reactive, watch, onMounted, onUnmounted } from 'vue';

// Make Vue reactivity functions available globally for auto-imports
(globalThis as any).ref = ref;
(globalThis as any).computed = computed;
(globalThis as any).readonly = readonly;
(globalThis as any).reactive = reactive;
(globalThis as any).watch = watch;
(globalThis as any).onMounted = onMounted;
(globalThis as any).onUnmounted = onUnmounted;

// Nuxt auto-imports used by composables/components under test
(globalThis as any).useI18n = () => ({
  t: (key: string) => key,
  te: () => false,
  locale: ref('en'),
});
(globalThis as any).useRoute = () => ({
  path: '/',
  params: {},
  query: {},
  hash: '',
});
(globalThis as any).useSeoMeta = () => {};
(globalThis as any).useHead = () => {};
(globalThis as any).useSentryLogger = () => ({
  trace: () => {},
  debug: () => {},
  info: () => {},
  warn: () => {},
  logError: () => {},
  fatal: () => {},
  fmt: (s: string) => s,
  printf: (s: string) => s,
});
if (typeof (globalThis as any).performance?.now !== 'function') {
  (globalThis as any).performance = { ...(globalThis as any).performance, now: () => Date.now() };
}

// Nuxt/Nitro defines process.dev at runtime; vitest runs plain Node where
// it's undefined, which silently disables dev-gated warnings in stores.
if (typeof process !== 'undefined' && (process as any).dev === undefined) {
  (process as any).dev = true;
}

// Mock import.meta.client for client-side code
// Note: import.meta is a special object that may not be easily modifiable
// We try to set it, but it may not work in all cases
try {
  Object.defineProperty(import.meta, 'client', {
    value: true,
    writable: true,
    configurable: true,
  });
} catch (_e) {
  // If we can't modify import.meta.client, that's okay
  // Some tests may need to handle this differently
}
