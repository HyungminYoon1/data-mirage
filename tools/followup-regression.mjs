// Run each check from the app root in a fresh Playwright browser context.
import assert from "node:assert/strict";

export const checks = {
  async N12(page) {
    await page.getByRole("button",{name:/보조 실험/}).first().click();
    await page.locator("#tab-sample").click();
    const current = () => page.locator("[data-case][aria-selected=true]").getAttribute("id");
    const original = await current();
    await page.evaluate(() => {
      window.prevented = [];
      window.addEventListener("keydown", e => {
        if (e.key === "ArrowLeft") window.prevented.push(e.defaultPrevented);
      });
    });
    for (const key of ["Alt","Control","Meta"]) await page.keyboard.press(key + "+ArrowLeft");
    assert.equal(await current(), original);
    await page.keyboard.press("ArrowLeft");
    assert.notEqual(await current(), original);
    assert.deepEqual(await page.evaluate(() => window.prevented), [false,false,false,true]);
  },
};
