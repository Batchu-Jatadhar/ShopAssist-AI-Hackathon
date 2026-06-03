import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        violetAccent: "#7c6af7",
      },
      boxShadow: {
        premium: "0 25px 70px rgba(40,52,83,0.15)",
      },
    },
  },
  plugins: [],
};

export default config;
