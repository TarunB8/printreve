import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ivory: {
          DEFAULT: "#F7F5F0",
          50: "#FAF9F6",
          100: "#F7F5F0",
          200: "#EFECE4",
          300: "#E9E4DA",
        },
        charcoal: {
          DEFAULT: "#171717",
          50: "#333333",
          100: "#262626",
          200: "#1E1E1E",
          300: "#171717",
        },
        brand: {
          orange: "#D97745",
          "orange-hover": "#C25E2D",
          "orange-light": "#FBECE4",
          beige: "#E9E4DA",
        },
        void: "#06070a",
        ink: "#0d0f14",
        film: "#e9edf5",
        regolith: "#c9ccd3",
        dust: "#8b909b",
        dtfCyan: "#35e0ff",
        dtfMagenta: "#ff3d9a",
        dtfYellow: "#ffd23d",
      },
      fontFamily: {
        sans: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
        display: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-playfair)', 'Georgia', 'serif'],
        michroma: ['var(--font-michroma)', 'Eurostile', 'Arial Black', 'sans-serif'],
        manrope: ['var(--font-manrope)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-ibm-mono)', 'ui-monospace', 'Menlo', 'monospace'],
      },
      boxShadow: {
        'luxury': '0 4px 20px -2px rgba(23, 23, 23, 0.04)',
        'luxury-hover': '0 12px 30px -4px rgba(23, 23, 23, 0.08)',
        'accent-glow': '0 0 25px -4px rgba(217, 119, 69, 0.35)',
      },
    },
  },
  plugins: [],
};
export default config;
