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
  assert.equal(await page.getByRole("main").count(), 1);
  await page.evaluate(() => document.fonts.ready);
  await page.context().setOffline(true);
  for (const width of [1360, 375]) {
    await page.setViewportSize({ width, height: 860 });
    await page
      .locator(".popular")
      .screenshot({ path: "/tmp/pop" + width + ".png" });
    const slugs = new Set<string>();
    for (let round = 0; round < 5; round++) {
      const group = await page
        .locator(".picks button")
        .evaluateAll((nodes) =>
          nodes.map((el) => el.getAttribute("title") ?? ""),
        );
      assert.equal(group.length, 6);
      group.forEach((slug) => slugs.add(slug));
      await page.getByRole("button", { name: "Shuffle" }).click();
    }
    assert.equal(slugs.size, 30);
    const visible = await page
      .locator(".picks button")
      .evaluateAll((nodes) =>
        nodes.map((el) => el.getAttribute("title") ?? ""),
      );
    const hidden = [...slugs].find((slug) => !visible.includes(slug));
    assert.ok(hidden);
    await page.fill(
      "input",
      "https://github.com/" + hidden.toUpperCase() + ".git/?tab=readme",
    );
    await page.getByText("Start digging").click();
    assert.equal(await page.locator(".report h2").innerText(), hidden);
    await page.getByText("New dig").click();

    for (const btn of await page.locator(".picks button").all()) {
      const slug = await btn.getAttribute("title");
      await btn.click();
      assert.equal(await page.locator(".report h2").innerText(), slug);
      assert.equal(await page.locator(".depth button").count(), 5);
      await page.getByText("New dig").click();
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByText("2026 Expedition").click();
  assert.equal(new URL(page.url()).searchParams.get("year"), "2026");
  assert.equal(await page.locator(".archive button").count(), 4);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".archive button").first().click();
  await page.getByText("Skip to bedrock").click();
  await page.locator(".persona").getByText(/2026/).waitFor();
  await page.getByText("New dig").click();
  await page.fill("input", "https://github.com/androdotdev/RELAY.git");
  await page.getByText("Start digging").click();
  await page
    .locator(".report")
    .getByText(/2026 dig/)
    .waitFor();
  await page.getByText("New dig").click();
  await page.getByText("Full history").click();
  await page.waitForSelector(".picks button");
  assert.equal(calls, 0);
  console.log("All cached digs opened offline");
} finally {
  await browser.close();
}
