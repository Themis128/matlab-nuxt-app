import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import ThemeToggle from '../ThemeToggle.vue';

// Mock composables
vi.mock('#app', () => ({
  useColorMode: () => ({
    value: 'light',
    preference: 'light',
  }),
}));

// Mock useUI composable (used by ThemeToggle)
vi.stubGlobal('useUI', () => ({
  theme: { value: 'light' },
  preferences: { value: { theme: 'light' } },
  setTheme: vi.fn(),
}));

describe('ThemeToggle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render theme toggle button', () => {
    const wrapper = mount(ThemeToggle, {
      global: {
        stubs: {
          SunIcon: true,
          MoonIcon: true,
        },
      },
    });

    const button = wrapper.find('button[title="Change theme"]');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toContain('Open theme menu');
  });

  it('should have correct accessibility attributes', () => {
    const wrapper = mount(ThemeToggle, {
      global: {
        stubs: {
          SunIcon: true,
          MoonIcon: true,
        },
      },
    });

    const button = wrapper.find('button[title="Change theme"]');
    expect(button.attributes('aria-label')).toContain('Open theme menu');
    expect(button.attributes('tabindex')).toBe('0');
    // Dropdown menu offers the three explicit modes
    const labels = wrapper.findAll('.dropdown-content button span').map((el) => el.text());
    expect(labels).toEqual(['Light', 'Dark', 'System']);
  });

  it('should be a Vue instance', () => {
    const wrapper = mount(ThemeToggle, {
      global: {
        stubs: {
          SunIcon: true,
          MoonIcon: true,
        },
      },
    });

    expect(wrapper.vm).toBeTruthy();
  });
});
