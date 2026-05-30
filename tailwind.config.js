/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brutalSage: "var(--bg-sage)",
        brutalYellow: "var(--bg-yellow)",
        brutalCream: "var(--bg-cream)",
        brutalMint: "var(--bg-mint)",
        brutalCardBg: "var(--bg-card)",
        brutalMatrix: "var(--matrix-green)",
        pureBlack: "var(--pure-black)",
      },
      boxShadow: {
        brutalFlat: "4px 4px 0px 0px var(--shadow-color)",
        brutalHover: "2px 2px 0px 0px var(--shadow-color)",
        brutalHeavy: "8px 8px 0px 0px var(--shadow-color)",
      },
      borderWidth: {
        brutal: "3px",
      }
    },
  },
  plugins: [],
}