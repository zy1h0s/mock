/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./frontend/index.html",
    "./frontend/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#000000',
        secondary: '#333333',
        border: '#CCCCCC',
        disabled: '#999999',
        hover: '#F5F5F5',
      },
    },
  },
  plugins: [],
}
