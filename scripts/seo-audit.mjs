import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const appDir = path.join(root, "src", "app");
const findings = [];

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(fullPath)));
    else files.push(fullPath);
  }
  return files;
}

const files = await walk(appDir);
const pageFiles = files.filter((file) => file.endsWith("page.tsx"));
const layoutFiles = new Set(files.filter((file) => file.endsWith("layout.tsx")));
const sitemapSource = await readFile(path.join(appDir, "sitemap.ts"), "utf8");
const publicRoutes = new Set([
  "/",
  "/blog",
  "/caption",
  "/pricing",
  "/privacy",
  "/roman-urdu-caption-generator",
  "/terms",
]);

for (const pageFile of pageFiles) {
  const relative = path.relative(appDir, pageFile);
  const route =
    relative === "page.tsx"
      ? "/"
      : `/${relative.replace(/\/page\.tsx$/, "").replace(/\\/g, "/")}`;
  if (!publicRoutes.has(route)) continue;

  const source = await readFile(pageFile, "utf8");
  const localLayout = path.join(path.dirname(pageFile), "layout.tsx");
  const metadataSource = layoutFiles.has(localLayout)
    ? await readFile(localLayout, "utf8")
    : source;
  if (route !== "/" && !metadataSource.includes("canonical:")) {
    findings.push({ severity: "error", route, message: "Missing route-specific canonical metadata." });
  }
  if (!metadataSource.includes("description:")) {
    findings.push({ severity: "warning", route, message: "Missing route-specific meta description." });
  }
  if (!sitemapSource.includes(`\${SITE_URL}${route}`)) {
    findings.push({ severity: "warning", route, message: "Public route is not explicitly present in sitemap source." });
  }
}

const llms = await readFile(path.join(root, "public", "llms.txt"), "utf8");
if (/ApexStack|apexstack\.ai/i.test(llms)) {
  findings.push({ severity: "error", route: "/llms.txt", message: "Stale pre-rebrand ApexStack identity found." });
}

const summary = {
  checkedAt: new Date().toISOString(),
  pageCount: pageFiles.length,
  errors: findings.filter((item) => item.severity === "error").length,
  warnings: findings.filter((item) => item.severity === "warning").length,
  findings,
};

console.log(JSON.stringify(summary, null, 2));
if (summary.errors > 0) process.exitCode = 1;
