/** Design tokens shared by all three role dashboards */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        canvas: '#F7F8FA',
        ink: { DEFAULT: '#111827', soft: '#4B5563', muted: '#9CA3AF' },
        navy: { DEFAULT: '#0F172A', 600: '#1E293B' },
        line: '#E5E7EB',
        brand: { DEFAULT: '#2563EB', soft: '#EFF4FF' },
        ok: { DEFAULT: '#16A34A', soft: '#ECFDF3' },
        warn: { DEFAULT: '#EA7A12', soft: '#FFF4E5' },
        danger: { DEFAULT: '#DC2626', soft: '#FEF2F2' },
      },
      borderRadius: { xl: '14px', '2xl': '18px' },
      boxShadow: { card: '0 1px 2px rgba(16,24,40,0.04)' },
    },
  },
  plugins: [],
};
