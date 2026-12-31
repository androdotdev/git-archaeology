import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    viewport: { width: 880, height: 900 },
    deviceScaleFactor: 0.7,
  });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 150));
  });
  p.setDefaultTimeout(12000);
  await p.goto("http://127.0.0.1:5173");
  await p.locator(".samples").getByText("chalk", { exact: true }).click();
  for (let i = 0; i < 5; i++) {
    await p.waitForSelector(
      ".results:not([inert]) .mineral canvas:not([hidden])",
    );
    if (i === 0) await p.screenshot({ path: "/tmp/scene0.png" });
    else
      await p.locator(".rock").screenshot({ path: "/tmp/scene" + i + ".png" });
    for (let n = 0; n < 3; n++) {
      await p.locator(".rock").click();
      await p.waitForSelector(".results:not([inert])");
      if (n === 1 && i === 0)
        await p.locator(".rock").screenshot({ path: "/tmp/crack.png" });
      if (n < 2)
        assert.ok(
          (await p.locator(".controls").innerText()).includes(n + 1 + "/3"),
        );
    }
    await p.waitForSelector("article");
    await p.locator(".controls .gold").click();
  }
  await p.waitForSelector(".recap");
  console.log("All five 3D layers passed");
} finally {
  await b.close();
}
