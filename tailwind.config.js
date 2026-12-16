/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#4D1685',
          dark: '#3A1066',
          light: '#F3EAFB',
          muted: '#22A983',
        },
        /** Doctor portal medical identity — same purple/turquoise pair, isolated from admin chrome tokens. */
        medical: {
          DEFAULT: '#4D1685',
          dark: '#3A1066',
          soft: '#F3EAFB',
          accent: '#22A983',
        },
        primary: {
          DEFAULT: '#4D1685',
          dark: '#3A1066',
          light: '#F3EAFB',
        },
        accent: {
          DEFAULT: '#22A983',
          dark: '#1B8770',
          light: '#E6F7F3',
        },
        success: '#22A983',
        danger: '#DC2626',
        warning: '#D97706',
        info: '#4D1685',
        border: '#E6E1EE',
        surface: '#FFFFFF',
        app: {
          bg: '#F6F4F9',
          text: '#1F1630',
          muted: '#6B7280',
        },
      },
      fontFamily: {
        cairo: ['Cairo', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(77, 22, 133, 0.04), 0 1px 3px rgba(31, 22, 48, 0.06)',
        float: '0 10px 28px rgba(77, 22, 133, 0.10)',
      },
    },
  },
  plugins: [],
}
