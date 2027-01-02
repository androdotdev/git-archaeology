declare global {
  interface Window {
    notes: string[];
    swings: number;
  }
}
import { chromium } from "playwright";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
try {
  const p = await browser.newPage({
    viewport: { width: 1380, height: 970 },
    deviceScaleFactor: 0.5,
  });
  p.setDefaultTimeout(6000);
  p.on("pageerror", console.error);
  await p.addInitScript(() => {
    // Exercise the SVG fallback even on WebGL-capable machines.
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
    window.notes = [];
    window.swings = 0;
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.classList.contains("swing")) window.swings++;
      return animate.apply(this, args);
    };
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...args) {
      window.notes.push(this.context.state);
      return start.apply(this, args);
    };
  });
  await p.goto("http://127.0.0.1:5173");
  await p.waitForSelector("form");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/tmp/git-web.png" });
  await p.fill("input", "chalk/chalk");
  await p.getByText("Start digging").click();

  await p.screenshot({ path: "/tmp/mine.png" });
  for (let i = 0; i < 5; i++) {
    await p.waitForSelector(".results:not([inert]) .rock");
    const tool = i === 0 ? "shovel.svg" : "pickaxe.svg";
    if (
      !(
        await p.locator(".rock").evaluate((el) => getComputedStyle(el).cursor)
      ).includes(tool)
    )
      throw Error(tool);
    if (i === 0) await p.getByLabel("Mute sound").click();
    const before = await p.evaluate(() => window.notes.length);
    await p.locator(".rock").click();
    await p.waitForFunction((n) => window.swings > n, i * 3);
    await p.waitForSelector(".results:not([inert])");
    if (i === 0) {
      if (await p.evaluate(() => window.notes.length))
        throw Error("mute failed");
      await p.getByLabel("Enable sound").click();
    }
    await p.locator(".rock").click();
    await p.waitForSelector(".results:not([inert])");
    await p.getByText("Mine block", { exact: false }).click();
    await p.waitForSelector(".debris i");
    if (i === 0) await p.screenshot({ path: "/tmp/burst.png" });
    await p.waitForSelector(".stage article:only-child");
    if (
      !(await p.evaluate(
        (n) => window.notes.slice(n).includes("running"),
        before,
      ))
    )
      throw Error("no audio on " + i);
    if (i === 0) {
      await p.setViewportSize({ width: 375, height: 800 });
      await p
        .locator("article")
        .evaluate((el) =>
          Promise.all(el.getAnimations().map((a) => a.finished)),
        );
      await p.screenshot({ path: "/tmp/reveal.png", fullPage: true });
    }
    if (i === 1) {
      await p.getByText("Climb up").click();
      await p.getByText("Dig deeper").click();
      await p.waitForSelector(".stage article");
    }
    await p.waitForSelector(".results:not([inert]) .stage article");
    await p.locator(".controls .gold").click();
    await p.waitForSelector(".results[inert]");
    await p.waitForSelector(".results:not([inert])");
  }
  await p.waitForSelector(".rock");
  for (let n = 0; n < 3; n++) await p.locator(".rock").click();
  await p.waitForSelector(".recap");
  await p.waitForSelector(".persona .trait");
  const download = p.waitForEvent("download", { timeout: 30000 });
  await p.getByText("Save image").click();
  await (await download).saveAs("/tmp/bedrock.png");
  await p.getByText("Climb up").click();
  await p.getByText("Skip to bedrock").click();
  await p.waitForSelector(".recap");
  await p.getByText("New dig").click();
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.fill("input", "chalk/chalk");
  await p.getByText("Start digging").click();
  for (let j = 0; j < 3; j++) await p.locator(".rock").click();
  await p.getByText("Dig deeper").click();
  if (await p.locator(".debris,.results[inert]").count())
    throw Error("reduced motion");
  await p.getByText("New dig").click();
  await p.setViewportSize({ width: 375, height: 850 });
  await p.screenshot({ path: "/tmp/git-mobile.png" });
  await p.fill("input", "github.com/octocat/Hello-World");
  await p.getByText("Start digging").click();
  await p.waitForFunction(
    () =>
      !!document.querySelector(".report") ||
      document.querySelector("[role=status]")?.textContent?.includes("GitHub"),
    null,
    { timeout: 20000 },
  );
  await p.waitForSelector(".report");
  console.log("Live dig passed");
} finally {
  await browser.close();
}
