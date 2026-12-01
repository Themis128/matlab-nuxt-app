/**
 * daisyUI Plugin
 *
 * Integrates daisyUI theme management with Nuxt color mode
 * Follows DAISYUI_MIGRATION_GUIDE.md patterns
 * Ensures daisyUI themes are properly applied using data-theme attribute
 */
import type { Plugin } from 'nuxt/app';
const daisyuiPlugin: Plugin = defineNuxtPlugin(() => {
  if (import.meta.server) return;

  const colorMode = useColorMode();

  // Function to apply daisyUI theme - using data-theme attribute as per guide
  // 'system' is a preference, not a theme — data-theme must hold the resolved
  // value ('light'|'dark') or no [data-theme=...] selector ever matches.
  const applyDaisyUITheme = (theme: string) => {
    const html = document.documentElement;
    const resolved =
      theme === 'system'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme;

    // Set data-theme attribute (DaisyUI way)
    html.setAttribute('data-theme', resolved);

    // Also maintain dark class for compatibility
    if (resolved === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  };

  // Apply initial theme
  applyDaisyUITheme(colorMode.value);

  // Watch for color mode changes
  watch(
    () => colorMode.value,
    (newTheme) => {
      applyDaisyUITheme(newTheme);
    },
    { immediate: true }
  );

  // Listen for system theme changes
  if (typeof window !== 'undefined') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      if (colorMode.preference === 'system') {
        applyDaisyUITheme(e.matches ? 'dark' : 'light');
      }
    };

    // Modern browsers
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    } else {
      // Fallback for older browsers
      mediaQuery.addListener(handleSystemThemeChange);
    }
  }
});

export default daisyuiPlugin;
