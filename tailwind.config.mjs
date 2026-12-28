/** @type {import('tailwindcss').Config} */
const config = {
  content: ["./src/pages/**/*.js", "./src/components/**/*.js"],
  theme: {
    extend: {
      colors: {
        board: "#24382f",
        paper: "#fbf7ea",
        ink: "#22302a",
        margin: "#c8553d",
        chalk: "#f3d36b",
      },
      fontFamily: { chalk: ["var(--font-chalk)", "cursive"] },
    },
  },
  plugins: [],
};

export default config;
