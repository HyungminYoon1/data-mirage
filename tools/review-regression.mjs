// Run each check with a fresh Playwright page at the app root.
import assert from "node:assert/strict";

export const checks = {
  async R03(page) {
    await page.getByRole("button", { name: /보조 실험/ }).click();
    await page.locator("#tab-axis").click();
    await page.locator("#startExercise").click();
    const numbers = async p => (await p.locator("#exercisePrompt").innerText()).match(/\d+(\.\d+)?/g).map(Number);
    const [first, last] = await numbers(page);
    await page.locator("#exerciseInput").fill(((last-first) / first * 100).toFixed(1));
    await page.locator("#submitExercise").click();
    assert.match(await page.locator("#exerciseProgress").innerText(), /1\/6/);
    const b = await page.context().newPage();
    await b.goto(page.url());
    await b.getByRole("button", { name: /보조 실험/ }).click();
    await b.locator("#tab-sample").click();
    await page.locator("#clearProgress").click();
    const confirm = page.locator("dialog[open]").getByRole("button", { name: "전체 삭제" });
    if (await confirm.count()) await confirm.click();
    await b.locator("#startExercise").click();
    const [, population, sample] = await numbers(b);
    await b.locator("#exerciseInput").fill((sample - population).toFixed(1));
    await b.locator("#submitExercise").click();
    assert.match(await b.locator("#exerciseResult").innerText(), /맞습니다/);
    await page.reload();
    await page.getByRole("button", { name: /보조 실험/ }).click();
    assert.match(await page.locator("#exerciseProgress").innerText(), /1\/6/);
    await b.close();
  },
  async R05(page) {
    await page.getByRole("button", { name: /보조 실험/ }).click();
    await page.locator("#tab-axis").click();
    await page.locator("#startExercise").click();
    const numbers = async p => (await p.locator("#exercisePrompt").innerText()).match(/\d+(\.\d+)?/g).map(Number);
    const [first, last] = await numbers(page);
    await page.locator("#exerciseInput").fill(((last-first) / first * 100).toFixed(1));
    await page.locator("#submitExercise").click();
    assert.match(await page.locator("#exerciseProgress").innerText(), /1\/6/);
    const erase = page.locator("#clearProgress");
    await erase.click();
    const dialog = page.locator("dialog[open]");
    assert.ok(await dialog.isVisible(), "전체 삭제 확인");
    assert.equal(await dialog.locator("button:focus").innerText(), "취소");
    await page.keyboard.press("Escape");
    await page.reload();
    await page.getByRole("button", { name: /보조 실험/ }).click();
    assert.match(await page.locator("#exerciseProgress").innerText(), /1\/6/);
    await erase.click();
    await dialog.getByRole("button", { name: "전체 삭제" }).click();
    assert.ok(await erase.isDisabled(), "삭제할 항목이 남지 않음");
  },
  async R16(page) {
    const links = page.locator('a[href="https://hyungminyoon1.github.io/web-lab/"]');
    assert.ok(await links.count() > 0);
    for (const link of await links.all()) {
      assert.equal(await link.getAttribute("target"), "_blank");
      assert.match(await link.getAttribute("rel"), /noopener/);
      assert.match(await link.getAttribute("aria-label"), /새 탭/);
    }
    const popup = page.waitForEvent("popup");
    await links.first().click();
    const gallery = await popup;
    await gallery.waitForURL("https://hyungminyoon1.github.io/web-lab/");
    assert.ok(await gallery.locator("#catalog-search").isVisible());
    assert.equal(await gallery.evaluate(() => window.opener), null);
    await gallery.close();
  },
};
