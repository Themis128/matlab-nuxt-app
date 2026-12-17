/**
 * UI Composable
 * Provides UI-related utilities and state management
 */

interface UILocale {
  code: string;
  name: string;
  nativeName: string;
}

interface _UIState {
  currentLocale: string;
  availableLocales: UILocale[];
  localeLoading: boolean;
  theme: 'light' | 'dark' | 'system';
  sidebarOpen: boolean;
  notifications: {
    enabled: boolean;
    sound: boolean;
    desktop: boolean;
  };
}

export function useUI() {
  // Reactive state
  const currentLocale = ref('en');
  const localeLoading = ref(false);
  // Theme preference is owned by @nuxtjs/color-mode (SSR-correct, persisted,
  // system-watch reactive) — delegating keeps every consumer on one truth
  // instead of the per-call refs that previously split the DOM state.
  const colorMode = useColorMode();
  const theme = computed<'light' | 'dark' | 'system'>(
    () => (colorMode.preference as 'light' | 'dark' | 'system') || 'system'
  );
  const sidebarOpen = ref(false);

  // Available locales
  const availableLocales = ref<UILocale[]>([
    { code: 'en', name: 'English', nativeName: 'English' },
    { code: 'fr', name: 'French', nativeName: 'Français' },
    { code: 'es', name: 'Spanish', nativeName: 'Español' },
    { code: 'de', name: 'German', nativeName: 'Deutsch' },
    { code: 'it', name: 'Italian', nativeName: 'Italiano' },
    { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
    { code: 'el', name: 'Greek', nativeName: 'Ελληνικά' },
  ]);

  // Current locale info
  const currentLocaleInfo = computed(
    () =>
      availableLocales.value.find((locale: UILocale) => locale.code === currentLocale.value) ||
      availableLocales.value[0]
  );

  /**
   * Set the current locale
   */
  const setLocale = async (localeCode: string) => {
    if (localeLoading.value) return;

    localeLoading.value = true;
    try {
      // Validate locale exists
      const localeExists = availableLocales.value.some(
        (locale: UILocale) => locale.code === localeCode
      );
      if (!localeExists) {
        throw new Error(`Locale '${localeCode}' not available`);
      }

      // Update locale
      currentLocale.value = localeCode;

      // Persist to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('ui-locale', localeCode);
        document.documentElement.lang = localeCode;
      }

      // Here you would typically update the i18n instance
      // For now, we'll just emit an event or call a callback
      console.log(`Locale changed to: ${localeCode}`);
    } catch (_error) {
      console.error('Failed to set locale:', _error);
      throw _error;
    } finally {
      localeLoading.value = false;
    }
  };

  /**
   * Initialize locale from localStorage or browser preference
   */
  const initializeLocale = async () => {
    if (typeof window === 'undefined') return;

    // Try to get from localStorage first
    const savedLocale = localStorage.getItem('ui-locale');
    if (savedLocale) {
      try {
        await setLocale(savedLocale);
        return;
      } catch (_error) {
        console.warn('Saved locale invalid, falling back to browser preference');
      }
    }

    // Fall back to browser language
    const browserLang = navigator.language.split('-')[0];
    const supportedLocale = availableLocales.value.find(
      (locale: UILocale) => locale.code === browserLang
    );

    if (supportedLocale) {
      await setLocale(supportedLocale.code);
    } else {
      // Default to English
      await setLocale('en');
    }
  };

  // color-mode resolves 'system' against the OS preference reactively and
  // maintains data-theme + the dark class on <html> itself.
  const resolvedTheme = computed(() => colorMode.value as 'light' | 'dark');

  /**
   * Set theme
   */
  const setTheme = (newTheme: 'light' | 'dark' | 'system') => {
    // Single write — color-mode persists (nuxt-color-mode key), applies
    // data-theme/class reactively, and tracks OS changes for 'system'.
    colorMode.preference = newTheme;

    if (typeof window !== 'undefined') {
      // Reflect the override in <meta name="color-scheme"> so CSS color-scheme
      // (and native UI) follows it; 'light dark' means "follow the system".
      let colorSchemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
      if (!colorSchemeMeta) {
        colorSchemeMeta = document.createElement('meta');
        colorSchemeMeta.setAttribute('name', 'color-scheme');
        document.head.appendChild(colorSchemeMeta);
      }
      colorSchemeMeta.setAttribute('content', newTheme === 'system' ? 'light dark' : newTheme);
    }
  };

  /**
   * Toggle sidebar
   */
  const toggleSidebar = () => {
    sidebarOpen.value = !sidebarOpen.value;
  };

  /**
   * Initialize UI state
   */
  const initialize = async () => {
    await initializeLocale();

    // One-time migration: the pre-unification theme key. color-mode's own
    // storage is authoritative afterwards.
    if (typeof window !== 'undefined') {
      const legacyTheme = localStorage.getItem('ui-theme') as 'light' | 'dark' | 'system' | null;
      if (legacyTheme) {
        if (!localStorage.getItem('nuxt-color-mode')) {
          setTheme(legacyTheme);
        }
        localStorage.removeItem('ui-theme');
      }
    }
  };

  // Initialize on first use
  onMounted(() => {
    initialize();
  });

  return {
    // Locale
    currentLocale: readonly(currentLocale),
    availableLocales: readonly(availableLocales),
    currentLocaleInfo,
    localeLoading: readonly(localeLoading),
    setLocale,
    initializeLocale,

    // Theme
    theme: readonly(theme),
    resolvedTheme,
    setTheme,

    // Preferences (for backward compatibility)
    preferences: computed(() => ({
      theme: theme.value,
      animations: true,
      compactMode: false,
      autoRefresh: false,
      language: currentLocale.value,
    })),

    // Sidebar
    sidebarOpen: readonly(sidebarOpen),
    toggleSidebar,

    // Additional methods for backward compatibility
    setLanguage: setLocale,
    setCurrency: () => {},
    setNotificationSettings: () => {},
    setPriceRange: () => {},
    setScreenSizeFilter: () => {},
    setBatteryFilter: () => {},
    setRamFilters: () => {},
    setStorageFilters: () => {},
    toggleBrandFilter: () => {},
    resetPreferences: () => {
      setTheme('system');
      currentLocale.value = 'en';
    },

    // Initialization
    initialize,
  };
}
