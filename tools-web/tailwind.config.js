/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        canvas: '#F7F7F4',
        surface: '#FFFFFF',
        stone: '#EFEFE9',
        hairline: '#E4E4DC',
        'hairline-strong': '#CFCFC4',
        ink: '#181A1B',
        muted: '#575B60',
        brand: {
          DEFAULT: '#0F5132',
          hover: '#0B3D26',
          soft: '#EAF4EE',
        },
        emerald: {
          deep: '#0F5132',
          hover: '#0B3D26',
          soft: '#EAF4EE',
        },
        clay: '#B45309',
      },
    },
  },
  plugins: [],
};
