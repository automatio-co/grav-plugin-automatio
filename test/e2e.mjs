// Works the plugin in a real Grav 2 with a real browser. See .github/workflows/tests.yml.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { checkDesk, saveTemplateDraft } from "../automatio-php/testing/desk-check.mjs";

const base = "http://127.0.0.1:8080";
const browser = await chromium.launch();

async function signIn(name) {
  const page = await (await browser.newContext({ viewport: { width: 1360, height: 900 } })).newPage();
  await page.goto(`${base}/admin/login`);
  await page.locator('input[type="password"]').waitFor();
  await page.locator('form input[type="text"]').first().fill(name);
  await page.locator('input[type="password"]').fill("Test-password-1");
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((url) => !url.pathname.includes("login"));
  return page;
}

let page;
try {
  page = await signIn("boss");
  await page.goto(`${base}/admin/plugins/automatio`);
  await page.getByText("Where drafts go").first().waitFor();
  assert.ok(!(await page.content()).includes("test-key"), "The key is sent to the browser");
  await page.screenshot({ path: "shots/settings.png" });

  await page.getByRole("link", { name: "Research" }).first().click();
  await page.locator(".automatio-desk__text").waitFor();
  const saved = await checkDesk(page, { shot: "shots/panel.png" });
  const marked = (await saveTemplateDraft(page)).message.match(/\/heat-pumps[a-z0-9-]*-\d+/)[0];
  await page.getByRole("button", { name: "New question" }).first().waitFor();
  const route = saved.message.match(/\/heat-pumps-in-short-\d+/)[0];

  const file = readFileSync(`/tmp/grav/user/pages${route}/default.md`, "utf8");
  assert.match(file, /published: false/);
  assert.match(file, /A heat pump moves heat/);
  assert.equal((await page.request.get(base + route)).status(), 404, "The draft is public");
  await page.goto(`${base}/admin/pages/edit${route}`);
  await page.getByText("moves heat instead").first().waitFor();
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "shots/draft.png" });

  // Template code in an answer stays text, also on a site that runs Twig in pages.
  const draft = `/tmp/grav/user/pages${marked}/default.md`;
  const text = readFileSync(draft, "utf8");
  assert.match(text, /twig: false/);
  writeFileSync(draft, text.replace("published: false", "published: true"));
  execFileSync("php", ["bin/grav", "clearcache"], { cwd: "/tmp/grav" });
  const answer = await page.request.get(base + marked);
  const shown = await answer.text();
  assert.equal(answer.status(), 200);
  assert.ok(shown.includes("{{ 7*7 }}"), `Twig ran in the answer: ${shown.match(/Marks:.*$/m)?.[0]}`);

  // An account that may only read pages sees no entry and is refused.
  const reader = await signIn("reader");
  await reader.waitForTimeout(2500);
  assert.equal(await reader.getByRole("link", { name: "Research" }).count(), 0);
  const refused = await reader.evaluate(async () => {
    const response = await fetch("/api/v1/automatio/desk", {
      method: "POST",
      headers: { "content-type": "application/json", "X-API-Token": window.__GRAV_API_TOKEN },
      body: JSON.stringify({ do: "read", text: "https://example.com" }),
    });
    return response.status;
  });
  assert.equal(refused, 403);
  assert.equal((await page.request.post(`${base}/api/v1/automatio/desk`, { data: { do: "read", text: "https://example.com" }, headers: { cookie: "" } })).status(), 401);
  console.log("The plugin works in Grav.");
} catch (error) {
  await page?.screenshot({ path: "shots/error.png" });
  throw error;
} finally {
  await browser.close();
}
