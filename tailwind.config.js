/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Consolas', 'Monaco', 'monospace'],
      },
      colors: {
        brand: {
          DEFAULT: '#0F5132',
          hover: '#0B3D26',
          light: '#ECFDF5',
        },
        paper: {
          canvas: '#F6F5F1',
          subtle: '#FAF9F6',
          line: '#E6E3DC',
          strong: '#D3CEC3',
        },
        // Paleta Corporativa Ejecutiva
        corp: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
      },
    },
  },
  plugins: [],
}
