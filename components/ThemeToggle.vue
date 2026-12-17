<template>
  <div class="dropdown dropdown-end">
    <button
      type="button"
      tabindex="0"
      class="btn btn-ghost btn-sm gap-1.5"
      :aria-label="`Theme: ${currentTheme}. Open theme menu.`"
      title="Change theme"
    >
      <MoonIcon
        v-if="isDarkMode"
        class="h-5 w-5"
      />
      <SunIcon
        v-else
        class="h-5 w-5"
      />
      <span class="hidden text-sm font-medium capitalize sm:inline">{{ currentTheme }}</span>
      <ChevronDownIcon class="h-3 w-3 opacity-60" />
    </button>
    <ul
      tabindex="0"
      class="dropdown-content menu z-50 w-36 rounded-box border border-base-300 bg-base-100 p-1.5 shadow-lg"
    >
      <li
        v-for="option in options"
        :key="option.value"
      >
        <button
          type="button"
          class="flex items-center gap-2"
          :class="{ 'bg-primary/10 font-semibold text-primary': currentTheme === option.value }"
          @click="selectTheme(option.value)"
        >
          <component
            :is="option.icon"
            class="h-4 w-4"
          />
          <span class="flex-1 text-left">{{ option.label }}</span>
          <CheckIcon
            v-if="currentTheme === option.value"
            class="h-4 w-4"
          />
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import {
  CheckIcon,
  ChevronDownIcon,
  ComputerDesktopIcon,
  MoonIcon,
  SunIcon,
} from '@heroicons/vue/24/outline';
import { onMounted, ref, watchEffect } from 'vue';

// Theme state
const currentTheme = ref('system');
const isDarkMode = ref(false);

const options = [
  { value: 'light' as const, label: 'Light', icon: SunIcon },
  { value: 'dark' as const, label: 'Dark', icon: MoonIcon },
  { value: 'system' as const, label: 'System', icon: ComputerDesktopIcon },
];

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

const selectTheme = (newTheme: 'light' | 'dark' | 'system') => {
  if (typeof window === 'undefined') return;

  try {
    setTheme(newTheme);
    const resolvedTheme = theme.value;
    applyThemeToDocument(resolvedTheme);
    currentTheme.value = newTheme;
    isDarkMode.value = resolvedTheme === 'dark';
  } catch {
    // Fallback: apply directly to the DOM
    applyThemeToDocument(newTheme);
    const resolved =
      newTheme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : newTheme;
    currentTheme.value = newTheme;
    isDarkMode.value = resolved === 'dark';
  }

  // Close the dropdown (DaisyUI dropdowns close on focus loss)
  if (typeof document !== 'undefined') {
    (document.activeElement as HTMLElement | null)?.blur?.();
  }
};

// Kept for existing tests/e2e hooks: cycles light → dark → system.
const toggleTheme = async () => {
  const order: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system'];
  const next = order[(order.indexOf(currentTheme.value as never) + 1) % order.length];
  selectTheme(next);
};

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

onMounted(() => {
  initializeTheme();
});
</script>
