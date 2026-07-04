/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#111513",
        cloud: "#f3f5f1",
        paper: "#fffefb",
        line: "#dce0d8",
        saffron: "#c9a45a",
        coral: "#b9634c",
        pine: "#245a4d",
        denim: "#3e638c"
      },
      boxShadow: {
        soft: "0 18px 50px rgba(17, 21, 19, 0.10)",
        elevated: "0 24px 70px rgba(17, 21, 19, 0.16)"
      },
      fontFamily: {
        display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
