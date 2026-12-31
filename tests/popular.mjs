import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const page = await browser.newPage({ deviceScaleFactor: 0.5 });
  let calls = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/dig")) calls++;
  });
  await page.goto("http://127.0.0.1:5173");
  await page.waitForSelector(".picks button");
  await page.evaluate(() => document.fonts.ready);
  await page.context().setOffline(true);
  for (const width of [1360, 375]) {
    await page.setViewportSize({ width, height: 860 });
    await page
      .locator(".popular")
      .screenshot({ path: "/tmp/pop" + width + ".png" });
    assert.equal(await page.locator(".picks button").count(), 3);
    for (const btn of await page.locator(".picks button").all()) {
      const slug = await btn.getAttribute("title");
      await btn.click();
      assert.equal(await page.locator(".report h2").innerText(), slug);
      assert.equal(await page.locator(".depth button").count(), 5);
      await page.getByText("New dig").click();
    }
  }
  assert.equal(calls, 0);
  console.log("All cached digs opened offline");
} finally {
  await browser.close();
}
