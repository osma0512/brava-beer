export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff9e6',
          100: '#fff0b8',
          200: '#ffe480',
          300: '#ffd747',
          400: '#f4b400',
          500: '#d08e00',
          600: '#a36e00',
          700: '#775200',
          800: '#4d3600',
          900: '#2f2200'
        },
        surface: '#101418',
        panel: '#161b24',
        border: '#2a3242'
      },
      boxShadow: {
        soft: '0 20px 60px rgba(16,20,24,0.12)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
