// Run each check on a freshly loaded app in an isolated Playwright context.
import assert from "node:assert/strict";

export const checks = {
  async H13(page) {
    await page.getByRole("button",{name:"문제 풀기",exact:true}).click();
    const fields = page.locator(".problem-fields input");
    const first = fields.first(), second = fields.nth(1);
    const submit = () => page.click(".problem-form button");
    await first.fill("abc");
    await second.fill("1");
    await submit();
    assert.equal(await first.getAttribute("aria-invalid"), "true");
    assert(await first.evaluate(el => el === document.activeElement));
    await first.fill("1/0");
    assert.match(await page.innerText(".problem-result"), /분모/);
    await first.fill("1/2");
    assert.equal(await page.innerText(".problem-result"), "");
    assert.notEqual(await first.getAttribute("aria-invalid"), "true");
    await submit();
    await page.getByRole("button",{name:"다음 문제 →"}).click();
    await submit();
    const count = () => page.locator(".problem-fields [aria-invalid=true]").count();
    assert.equal(await count(), 2);
    await first.fill("1");
    assert.equal(await count(), 1);
    await second.fill("2");
    assert.equal(await count(), 0);
    await submit();
    assert.match(await page.innerText(".problem-stats"), /2문제 제출/);
  },
};
