import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  base: "./",
  build: {
    outDir: mode === "qa" ? "dist-qa" : "dist",
    rolldownOptions: { input: mode === "qa" ? ["index.html", "mail-test/index.html"] : "index.html" },
  },
  plugins: mode === "qa" ? [] : [{
    name: "exclude-qa-from-release",
    apply: "build",
    generateBundle(_, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type !== "chunk") continue;
        const leak = item.moduleIds.find(id => /\/(?:mail-test\/|tests\/|works\/lantern\/email\/render\.js$)/.test(id.replaceAll("\\", "/")));
        if (leak) this.error("QA module in production build: " + leak);
      }
    },
  }],
  optimizeDeps: { entries: ["index.html", "tests/fixtures/gallery.html"] },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
}));
