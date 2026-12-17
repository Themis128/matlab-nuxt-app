<template>
  <button
    type="button"
    class="btn btn-ghost btn-sm btn-circle relative"
    :aria-label="ariaLabel"
    :title="ariaLabel"
    @click="toggleTheme"
  >
    <MoonIcon
      v-if="isDarkMode"
      class="h-5 w-5"
    />
    <SunIcon
      v-else
      class="h-5 w-5"
    />
    <span
      v-if="currentTheme === 'system'"
      class="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-primary"
      aria-hidden="true"
    />
  </button>
</template>

<script setup lang="ts">
import { MoonIcon, SunIcon } from '@heroicons/vue/24/outline';
import { computed, onMounted, ref, watchEffect } from 'vue';

// Theme state
const currentTheme = ref('system');
const isDarkMode = ref(false);

const ariaLabel = computed(() => {
  const mode = currentTheme.value;
  const resolved = isDarkMode.value ? 'dark' : 'light';
  return mode === 'system'
    ? `Theme: system (${resolved}). Activate to switch theme.`
    : `Theme: ${mode}. Activate to switch theme.`;
});

// 'system' is a preference, not a theme — [data-theme='light'|'dark'] selectors
// match only resolved values, so resolve before writing.
const applyThemeToDocument = (theme: string) => {
  if (typeof window === 'undefined') return; // Skip on server

  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;

  document.documentElement.setAttribute('data-theme', resolved);

  if (resolved === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
};

// Nuxt 4: Use unified UI composable (auto-imported)
const { theme, preferences, setTheme } = useUI();

// Initialize theme on client-side only
const initializeTheme = async () => {
  if (typeof window === 'undefined') return;

  try {
    const storeTheme = preferences.value.theme;
    const resolvedTheme = theme.value;

    currentTheme.value = storeTheme;
    isDarkMode.value = resolvedTheme === 'dark';
    applyThemeToDocument(resolvedTheme);

    watchEffect(() => {
      const newStoreTheme = preferences.value.theme;
      const newResolvedTheme = theme.value;

      currentTheme.value = newStoreTheme;
      isDarkMode.value = newResolvedTheme === 'dark';
      applyThemeToDocument(newResolvedTheme);
    });

    // Expose toggleTheme to window for testing
    if (typeof window !== 'undefined') {
      (window as any).__toggleTheme = toggleTheme;
    }
  } catch {
    const logger = useSentryLogger();
    logger.warn('Theme composable not available, using fallback theme detection', {
      component: 'ThemeToggle',
    });
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    currentTheme.value = 'system';
    isDarkMode.value = prefersDark;
    applyThemeToDocument(prefersDark ? 'dark' : 'light');
  }
};

const toggleTheme = async () => {
  if (typeof window === 'undefined') return;

  try {
    const currentStoreTheme = preferences.value.theme;

    // Cycle through themes: light → dark → system → light
    let newTheme: 'light' | 'dark' | 'system';
    if (currentStoreTheme === 'light') {
      newTheme = 'dark';
    } else if (currentStoreTheme === 'dark') {
      newTheme = 'system';
    } else {
      newTheme = 'light';
    }

    setTheme(newTheme);

    const resolvedTheme = theme.value;
    applyThemeToDocument(resolvedTheme);

    currentTheme.value = newTheme;
    isDarkMode.value = resolvedTheme === 'dark';
  } catch {
    // Fallback: toggle light/dark directly on the DOM
    const newIsDark = !document.documentElement.classList.contains('dark');

    if (newIsDark) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }

    isDarkMode.value = newIsDark;
    currentTheme.value = newIsDark ? 'dark' : 'light';
  }
};

onMounted(() => {
  initializeTheme();
});
</script>
