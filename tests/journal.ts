import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({
    deviceScaleFactor: 0.65,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(4500);
  page.on("pageerror", console.error);
  await page.goto("http://127.0.0.1:5173");
  const click = (s: string) => page.locator(s).first().click();
  await click(".daily-link");
  await page.getByRole("dialog", { name: "Daily mystery" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "/tmp/daily.jpg" });
  for (let i = 0; i < 5 && (await page.locator(".daily .option").count()); i++)
    await click(".daily .option:enabled");
  await page.waitForSelector(".daily .copy");
  await page.keyboard.press("Escape");
  await page.fill("input", "chalk/chalk");
  await page.getByText("Start digging").click();
  await click(".prediction summary");
  await click(".prediction button");
  for (let i = 0; i < 3; i++) await click(".rock");
  await page.waitForSelector("article .aside");
  await page.getByText("Skip to bedrock").click();
  await page.waitForSelector(".bonus");
  await page.reload();
  await page.setViewportSize({ width: 375, height: 810 });
  await click('[title="Field journal"]');
  assert.equal(await page.locator(".numbers b").first().innerText(), "1");
  await page.screenshot({ path: "/tmp/journal.jpg" });
  await page.getByText("Combos", { exact: true }).click();
  assert.equal(await page.locator(".album button:not(.unknown)").count(), 1);
  await page.keyboard.press("Escape");
  await click(".daily-link");
  await page.getByRole("dialog", { name: "Daily mystery" }).waitFor();
  await page.waitForSelector(".daily .copy");
  await click(".daily .gold");
  assert.equal(await page.locator(".depth button").count(), 5);
  console.log("Journal, mystery, predictions, combos and persistence passed");
} finally {
  await browser.close();
}
