import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves this repository as a project site under /TellThem/.
export default defineConfig({
  plugins: [react()],
  base: "/TellThem/"
});
