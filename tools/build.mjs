// Writes admin-next/pages/automatio.js from the panel in lib/automatio/resources and tools/page.js.
import { readFileSync, writeFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
writeFileSync(
  new URL("../admin-next/pages/automatio.js", import.meta.url),
  `// Made by tools/build.mjs. Change tools/page.js or the panel in automatio-co/automatio-php.
const TAG = window.__GRAV_PAGE_TAG || "grav-automatio--page";
const CSS = ${JSON.stringify(read("lib/automatio/resources/desk.css"))};
${read("lib/automatio/resources/desk.js")}
${read("tools/page.js")}`
);
