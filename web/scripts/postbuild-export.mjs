import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve(process.cwd(), "out");

function flattenNestedSegmentDirs(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;

    if (entry.name.startsWith("__next.")) {
      const files = [];
      const walk = (cur, relPrefix) => {
        for (const item of fs.readdirSync(cur, { withFileTypes: true })) {
          const itemPath = path.join(cur, item.name);
          const nextParts = [...relPrefix, item.name];
          if (item.isDirectory()) {
            walk(itemPath, nextParts);
          } else {
            files.push({ src: itemPath, parts: nextParts });
          }
        }
      };
      walk(full, []);
      for (const f of files) {
        const flatName = `${entry.name}.${f.parts.join(".")}`;
        const dest = path.join(dir, flatName);
        fs.copyFileSync(f.src, dest);
      }
      fs.rmSync(full, { recursive: true, force: true });
    } else if (entry.name !== "_next" && entry.name !== "wasm") {
      flattenNestedSegmentDirs(full);
    }
  }
}

if (fs.existsSync(outDir)) {
  flattenNestedSegmentDirs(outDir);

  const nested404 = path.join(outDir, "404", "index.html");
  const root404 = path.join(outDir, "404.html");
  if (fs.existsSync(nested404) && !fs.existsSync(root404)) {
    fs.copyFileSync(nested404, root404);
  }

  const swOut = path.join(outDir, "sw.js");
  if (fs.existsSync(swOut)) {
    const buildId = Date.now().toString(36);
    const swContent = fs.readFileSync(swOut, "utf8").replace("__BUILD_ID__", buildId);
    fs.writeFileSync(swOut, swContent, "utf8");
    console.log(`[postbuild-export] Stamped sw.js cache build ID: ${buildId}`);
  }
  console.log("[postbuild-export] Normalized Next.js static export segments and 404.html");
}
