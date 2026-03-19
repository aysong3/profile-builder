/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/**/*.{js,ts,jsx,tsx,html}'],
  theme: {
    extend: {
      colors: {
        // Primary backgrounds
        navy: {
          900: '#141824', // Deepest dark (sidebar, inputs)
          800: '#1a1f2e', // Primary background
          700: '#1e2538', // Table rows / dialogs
          600: '#242a3d', // Hover state
          500: '#2a3148', // Lighter elements
        },
        // Accent colors
        accent: {
          teal: '#00bcd4',    // Primary accent
          green: '#4caf50',   // Action buttons, checkmarks
          red: '#f44336',     // Destructive actions
        },
        // Text colors
        text: {
          primary: '#ffffff',
          secondary: '#9ca3af',
          muted: '#6b7280',
        },
        // Border colors
        border: {
          default: '#374151',
          focused: '#00bcd4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
