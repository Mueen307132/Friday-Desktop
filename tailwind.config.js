module.exports = {
  content: ['./src/renderer/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          xlight: '#D1DDE8',
          light: '#E7EEf6',
          DEFAULT: '#009949',
          dark: '#084225',
        },
        white: '#ffffff',
        fade: 'rgba(0, 0, 0, 0.5)',
        red: {
          DEFAULT: '#f26664',
          light: '#FFB2B1',
        },
        gray: {
          light: '#f9fafb',
          DEFAULT: '#f1f1f1',
          dark: '#8E99A5',
          lighter: '#5d5e61',
        },
      },
    },
  },
  variants: {},
  plugins: [],
};
