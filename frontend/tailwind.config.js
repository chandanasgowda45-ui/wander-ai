/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        travel: {
          sky: '#00b0ff',        // HSL 199, 89%, 48% (Vibrant Sky Blue)
          skyDark: '#0081cb',
          trail: '#10b981',      // HSL 142, 71%, 45% (Vibrant Trail Green)
          navy: '#0b1329',       // HSL 222, 47%, 11% (Deep Midnight Navy)
          navyDark: '#050a14'
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif']
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        glassLight: '0 4px 16px 0 rgba(255, 255, 255, 0.05)'
      }
    },
  },
  plugins: [],
}
