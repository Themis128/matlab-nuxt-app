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

type ThemePreference = 'light' | 'dark' | 'system';

// Theme state
const currentTheme = ref<ThemePreference>('system');
const isDarkMode = ref(false);

const options = [
  { value: 'light' as const, label: 'Light', icon: SunIcon },
  { value: 'dark' as const, label: 'Dark', icon: MoonIcon },
  { value: 'system' as const, label: 'System', icon: ComputerDesktopIcon },
];

// DOM application is owned by @nuxtjs/color-mode through useUI — this
// component only reads state and writes the preference.
const { theme, preferences, setTheme } = useUI();

const selectTheme = (newTheme: ThemePreference) => {
  if (typeof window === 'undefined') return;

  setTheme(newTheme);
  currentTheme.value = newTheme;
  isDarkMode.value = theme.value === 'dark';

  // Close the dropdown (DaisyUI dropdowns close on focus loss)
  if (typeof document !== 'undefined') {
    (document.activeElement as HTMLElement | null)?.blur?.();
  }
};

// Kept for existing tests/e2e hooks: cycles light → dark → system.
const toggleTheme = async () => {
  const order: ThemePreference[] = ['light', 'dark', 'system'];
  const currentIndex = order.indexOf(currentTheme.value);
  const next = order[(currentIndex + 1) % order.length] ?? 'system';
  selectTheme(next);
};

// Initialize theme on client-side only
const initializeTheme = async () => {
  if (typeof window === 'undefined') return;

  try {
    currentTheme.value = preferences.value.theme;
    isDarkMode.value = theme.value === 'dark';

    watchEffect(() => {
      currentTheme.value = preferences.value.theme;
      isDarkMode.value = theme.value === 'dark';
    });

    // Expose toggleTheme to window for testing
    if (typeof window !== 'undefined') {
      (window as any).__toggleTheme = toggleTheme;
    }
  } catch {
    const logger = useSentryLogger();
    logger.warn('Theme composable not available, using system theme detection', {
      component: 'ThemeToggle',
    });
    currentTheme.value = 'system';
    isDarkMode.value = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
};

onMounted(() => {
  initializeTheme();
});
</script>
