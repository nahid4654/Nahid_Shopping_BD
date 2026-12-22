import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-jakarta)', 'var(--font-hind)', 'sans-serif'],
        serifBn: ['var(--font-noto-serif-bn)', 'var(--font-hind)', 'serif'],
      },
      colors: {
        paper: '#FAF9F6',
        borderWarm: '#E7E5E4',
        slateMidnight: '#0B1220',
      },
    },
  },
  plugins: [],
};

export default config;
