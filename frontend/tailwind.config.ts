import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        poppins: ["Poppins", "sans-serif"],
        "dm-sans": ["DM Sans", "sans-serif"],
      },
      colors: {
        // Trustoken Purple Theme
        primary: {
          50: "#faf5ff",
          100: "#f3e8ff",
          200: "#ede9fe",
          300: "#ddd6fe",
          400: "#c084fc",
          500: "#a78bfa",
          600: "#9333ea",
          700: "#7e22ce",
          800: "#6d28d9", // Primary
          900: "#581c87",
        },
        // Light background for clean design
        background: "#f7f4fc",
        // Near-black text
        foreground: "#171022",
        // Secondary light lavender
        secondary: "#ede9fe",
        // Accent
        accent: "#a78bfa",
      },
      borderRadius: {
        custom: "0.75rem",
      },
      boxShadow: {
        "primary-sm": "0 1px 2px 0 rgba(109, 40, 217, 0.1)",
        "primary-md": "0 4px 6px -1px rgba(109, 40, 217, 0.1)",
        "primary-lg": "0 10px 15px -3px rgba(109, 40, 217, 0.15)",
      },
      animation: {
        shimmer: "shimmer 2s infinite",
        "fade-in": "fadeIn 0.5s ease-in",
        "slide-up": "slideUp 0.5s ease-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
