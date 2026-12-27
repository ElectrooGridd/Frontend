/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        // Redesign faces, shared with The Grid so the two products read as siblings.
        display: ['Gabarito', 'ui-rounded', 'Avenir Next', 'system-ui', 'sans-serif'],
        body: ['Reddit Sans', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: 'oklch(0.52 0.095 184 / <alpha-value>)',
        success: '#22C55E',
        warning: '#F59E0B',
        danger: '#EF4444',
        background: '#F9FAFB',
        card: '#FFFFFF',
        'text-primary': '#111827',
        'text-secondary': '#6B7280',

        // ---- Redesign tokens ----
        // Current: Electro Grid's own colour. Action, focus, live state.
        current: {
          950: 'oklch(0.20 0.04 190 / <alpha-value>)',
          900: 'oklch(0.28 0.055 188 / <alpha-value>)',
          800: 'oklch(0.36 0.07 186 / <alpha-value>)',
          700: 'oklch(0.44 0.085 185 / <alpha-value>)',
          600: 'oklch(0.52 0.095 184 / <alpha-value>)',
          500: 'oklch(0.62 0.11 183 / <alpha-value>)',
          300: 'oklch(0.82 0.09 182 / <alpha-value>)',
          200: 'oklch(0.90 0.06 182 / <alpha-value>)',
          100: 'oklch(0.95 0.035 182 / <alpha-value>)',
          50: 'oklch(0.975 0.018 182 / <alpha-value>)',
        },
        // Navy: the family colour, taken from the logo and shared with The Grid.
        navy: {
          950: 'oklch(0.20 0.06 240 / <alpha-value>)',
          900: 'oklch(0.26 0.075 240 / <alpha-value>)',
          800: 'oklch(0.33 0.09 240 / <alpha-value>)',
          700: 'oklch(0.42 0.10 240 / <alpha-value>)',
          300: 'oklch(0.78 0.07 240 / <alpha-value>)',
          200: 'oklch(0.87 0.045 240 / <alpha-value>)',
          100: 'oklch(0.935 0.028 240 / <alpha-value>)',
        },
        // Sun: energy readouts (units, kWh). Never an action colour here.
        sun: {
          800: 'oklch(0.46 0.11 65 / <alpha-value>)',
          700: 'oklch(0.55 0.13 70 / <alpha-value>)',
          500: 'oklch(0.78 0.15 80 / <alpha-value>)',
          200: 'oklch(0.91 0.08 85 / <alpha-value>)',
          100: 'oklch(0.955 0.05 88 / <alpha-value>)',
        },
        // Clay: failed, overdue, error.
        clay: {
          800: 'oklch(0.42 0.15 30 / <alpha-value>)',
          700: 'oklch(0.52 0.17 30 / <alpha-value>)',
          200: 'oklch(0.90 0.06 30 / <alpha-value>)',
          100: 'oklch(0.95 0.035 30 / <alpha-value>)',
          50: 'oklch(0.975 0.018 30 / <alpha-value>)',
        },
        // Leaf: delivered, all clear.
        leaf: {
          800: 'oklch(0.40 0.11 155 / <alpha-value>)',
          700: 'oklch(0.50 0.13 155 / <alpha-value>)',
          100: 'oklch(0.95 0.045 155 / <alpha-value>)',
        },
        // Ink: neutrals. Dark end tinted to the navy, light end cooled toward current.
        ink: {
          950: 'oklch(0.17 0.02 240 / <alpha-value>)',
          900: 'oklch(0.23 0.02 240 / <alpha-value>)',
          700: 'oklch(0.38 0.016 240 / <alpha-value>)',
          500: 'oklch(0.52 0.014 235 / <alpha-value>)',
          400: 'oklch(0.65 0.012 225 / <alpha-value>)',
          300: 'oklch(0.80 0.010 200 / <alpha-value>)',
          200: 'oklch(0.89 0.008 195 / <alpha-value>)',
          100: 'oklch(0.945 0.007 190 / <alpha-value>)',
        },
        canvas: 'oklch(0.98 0.006 185 / <alpha-value>)',
        surface: 'oklch(0.997 0.003 185 / <alpha-value>)',
      },
      borderRadius: {
        card: '12px',
        'card-lg': '20px',
      },
      boxShadow: {
        soft: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
        'soft-md': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
        raised: '0 1px 2px oklch(0.2 0.02 240 / 0.06), 0 18px 40px -20px oklch(0.2 0.06 240 / 0.35)',
      },
      spacing: {
        4.5: '18px',
      },
    },
  },
  plugins: [],
}
