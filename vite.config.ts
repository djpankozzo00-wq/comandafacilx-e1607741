import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const MENU_PHOTO_FUNCTION_ROUTE = "/.netlify/functions/extract-menu-photo";
const MENU_PHOTO_FUNCTION_MODULE = "/netlify/functions/extract-menu-photo.ts";

// Netlify Functions only run on Netlify. This exposes the same handler on the local dev server,
// reading GEMINI_API_KEY from the project's .env files so photo import works in the preview.
const netlifyFunctionsDevPlugin = (): Plugin => ({
  name: "netlify-functions-dev",
  configureServer(server) {
    server.middlewares.use(MENU_PHOTO_FUNCTION_ROUTE, async (req, res, next) => {
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);

        const { GEMINI_API_KEY } = loadEnv("development", process.cwd(), "");
        process.env.GEMINI_API_KEY ??= GEMINI_API_KEY;

        const mod = await server.ssrLoadModule(MENU_PHOTO_FUNCTION_MODULE);
        const request = new Request(`http://localhost${req.url ?? ""}`, {
          method: req.method,
          headers: { "content-type": req.headers["content-type"] ?? "application/json" },
          body: req.method === "GET" || req.method === "HEAD" ? undefined : Buffer.concat(chunks),
        });
        const response: Response = await mod.default(request);

        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(Buffer.from(await response.arrayBuffer()));
      } catch (error) {
        next(error);
      }
    });
  },
});

export default defineConfig({
  server: {
    host: "0.0.0.0",
    port: 5000,
    allowedHosts: true,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), netlifyFunctionsDevPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
