/**
 * Theme Management - Light/Dark Mode Toggle
 * Persists preference to localStorage
 */

class ThemeManager {
  constructor() {
    this.THEME_KEY = 'helm-editor-theme';
    this.DARK_THEME = 'dark';
    this.LIGHT_THEME = 'light';
    this.init();
  }

  init() {
    // Check localStorage for saved preference
    const savedTheme = localStorage.getItem(this.THEME_KEY);
    
    // Check system preference if no saved theme
    let preferredTheme = savedTheme;
    if (!preferredTheme) {
      preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches 
        ? this.DARK_THEME 
        : this.LIGHT_THEME;
    }
    
    this.setTheme(preferredTheme);
    this.setupToggleButton();
    this.watchSystemTheme();
  }

  setTheme(theme) {
    if (theme === this.DARK_THEME) {
      document.documentElement.setAttribute('data-theme', 'dark');
      this.updateToggleButton(true);
    } else {
      document.documentElement.removeAttribute('data-theme');
      this.updateToggleButton(false);
    }
    
    localStorage.setItem(this.THEME_KEY, theme);
  }

  getCurrentTheme() {
    return document.documentElement.getAttribute('data-theme') || this.LIGHT_THEME;
  }

  toggleTheme() {
    const currentTheme = this.getCurrentTheme();
    const newTheme = currentTheme === this.LIGHT_THEME ? this.DARK_THEME : this.LIGHT_THEME;
    this.setTheme(newTheme);
  }

  setupToggleButton() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.toggleTheme());
      this.updateToggleButton(this.getCurrentTheme() === this.DARK_THEME);
    }
  }

  updateToggleButton(isDark) {
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.textContent = isDark ? '☀️ Light' : '🌙 Dark';
    }
  }

  watchSystemTheme() {
    // Watch for system theme changes
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', (e) => {
      // Only apply if user hasn't manually set a theme
      if (!localStorage.getItem(this.THEME_KEY)) {
        this.setTheme(e.matches ? this.DARK_THEME : this.LIGHT_THEME);
      }
    });
  }
}

// Initialize theme manager on page load
let themeManager;
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    themeManager = new ThemeManager();
  });
} else {
  themeManager = new ThemeManager();
}
