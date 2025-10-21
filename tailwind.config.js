/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          900: '#08223F',
          800: '#0A2A4E',
          700: '#0F2D52',
          600: '#123A66',
          500: '#1C4F80',
        },
        status: {
          danger:  '#B71C1C',
          warning: '#F59E0B',
          success: '#4CAF50',
          info:    '#3B82F6',
        },
        neutral: {
          50:  '#F9FAFB',
          400: '#9CA3AF',
          600: '#4B5563',
          900: '#111827',
        },
      },
    },
  },
  plugins: [],
};


