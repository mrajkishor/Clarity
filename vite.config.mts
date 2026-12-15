import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { createRequire } from "module";
import { viteSingleFile } from "vite-plugin-singlefile";
import fs from "fs";
import crypto from "crypto";

// Shared with the Electron app (CommonJS)
const { writeAutosave, writeSavedFile, listHistory, readHistoryFile } = createRequire(import.meta.url)("./desktop/autosave-writer.js");

// Autosave folder for the dev server (see desktop/autosave-writer.js for the layout).
// The desktop app uses the same folder, so both list the same History and files.
// Each still keeps its own data in its own browser storage.
// Override it with the CLARITY_DEV_BACKUP_DIR environment variable.
const BACKUP_DIR = process.env.CLARITY_DEV_BACKUP_DIR || path.resolve("./backups");

function clarityAutosave(): Plugin {
  return {
    name: "clarity-autosave",
    apply: "serve",
    configureServer(server) {
      const sendJson = (res, result) => {
        res.statusCode = result.ok ? 200 : 400;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(result));
      };
      const failed = (error) => ({ ok: false, error: error instanceof Error ? error.message : "Failed" });

      // History flyout: list versions + imports, and read one file
      server.middlewares.use("/__clarity/history", (req, res) => {
        if (req.method !== "GET") {
          res.statusCode = 405;
          res.end();
          return;
        }
        const id = new URL(req.url || "/", "http://localhost").searchParams.get("id");
        try {
          sendJson(res, id ? readHistoryFile(BACKUP_DIR, id) : listHistory(BACKUP_DIR));
        } catch (error) {
          sendJson(res, failed(error));
        }
      });

      // POST { fileName, json }: an autosave, or the copy of an Export
      const receive = (route, write) =>
        server.middlewares.use(route, (req, res) => {
          if (req.method !== "POST") {
            res.statusCode = 405;
            res.end();
            return;
          }
          let body = "";
          req.on("data", (chunk) => (body += chunk));
          req.on("end", () => {
            try {
              const { fileName, json } = JSON.parse(body);
              sendJson(res, write(BACKUP_DIR, fileName, json));
            } catch (error) {
              sendJson(res, failed(error));
            }
          });
        });
      receive("/__clarity/autosave", writeAutosave);
      receive("/__clarity/saved", writeSavedFile);
    },
  };
}

// Gives every build its own offline cache name: the hash of the page it ships
function clarityServiceWorker(): Plugin {
  return {
    name: "clarity-service-worker",
    apply: "build",
    closeBundle() {
      const dist = path.resolve("./dist");
      const sw = path.join(dist, "sw.js");
      const page = path.join(dist, "index.html");
      if (!fs.existsSync(sw) || !fs.existsSync(page)) return;
      const hash = crypto.createHash("sha1").update(fs.readFileSync(page)).digest("hex").slice(0, 10);
      fs.writeFileSync(sw, fs.readFileSync(sw, "utf8").replace("__BUILD__", hash));
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [
    react(),
    viteSingleFile(), // THIS IS THE KEY. Creating single file to ease asset loading in React Native WebView. By default it was required to load via server. Now direct index.html file can be loaded to browser with iife scripts/styles.
    clarityAutosave(),
    clarityServiceWorker(),
  ],
  resolve: {
    alias: {
      "@": path.resolve("./src"),
    },
  },
  build: {
    target: "es2015",
  },
});
