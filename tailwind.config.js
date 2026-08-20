/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        ink: '#1A1A1A',
        mute: '#8A8A8A',
        accent: '#C084FC',
        bubble: '#F4D4EA',
        send: '#2A2A2A',
        chip: '#E9E9EB',
      },
    },
  },
  plugins: [],
};
