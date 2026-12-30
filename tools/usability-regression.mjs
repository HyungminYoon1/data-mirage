// Run each check on a freshly loaded app in an isolated Playwright context.
import assert from "node:assert/strict";

export const checks = {
  async S02(page) {
    await page.evaluate(()=>localStorage.setItem("data-mirage-achievements-v1",JSON.stringify({version:1,completed:["axis"]})));
    await page.reload();
    await page.getByRole("button",{name:/보조 실험/}).first().click();
    const snapshot=()=>page.evaluate(()=>JSON.stringify(localStorage));
    const saved=await snapshot();
    for(const selector of ["#clearProgress"]) {
      const opener=page.locator(selector).first();
      for (const escape of [true,false]) {
        // Model touch activation without implicit focus on WebKit.
        await opener.evaluate(el=>{document.activeElement.blur();el.click();});
        const dialog=page.locator("dialog[open]");
        await dialog.waitFor();
        if (escape) await page.keyboard.press("Escape");
        else await dialog.getByRole("button",{name:"취소",exact:true}).click();
        await dialog.waitFor({state:"detached"});
        assert.equal(await opener.evaluate(el=>el===document.activeElement),true);
        assert.ok(await snapshot()===saved,"Cancellation must leave the stored result intact");
      }
    }
  },
  async K08(page) {
    await page.getByRole("button",{name:/보조 실험/}).first().click();
    await page.click("#tab-simpson");
    await page.click("#startExercise");
    const prompt = await page.innerText("#exercisePrompt");
    await page.fill("#exerciseInput","47");
    await page.press("#tab-simpson","ArrowRight");
    assert.ok(await page.isHidden("#exerciseForm"));
    await page.click("#startExercise");
    await page.fill("#exerciseInput","18");
    await page.press("#tab-hunt","ArrowLeft");
    assert.equal(await page.inputValue("#exerciseInput"),"47");
    assert.equal(await page.innerText("#exercisePrompt"),prompt);
    await page.click("#submitExercise");
    const result = await page.innerText("#exerciseResult");
    await page.click("#tab-hunt");
    assert.equal(await page.inputValue("#exerciseInput"),"18");
    await page.click("#tab-simpson");
    assert.equal(await page.innerText("#exerciseResult"),result);
    assert.ok(await page.isDisabled("#submitExercise"));
  },
  async J05(page) {
    await page.getByRole("button", {name:/보조 실험/}).click();
    const tab = page.locator("#tab-simpson");
    await tab.click();
    await page.click("#startExercise");
    const prompt = await page.innerText("#exercisePrompt");
    await page.fill("#exerciseInput", "47");
    await tab.click();
    await tab.press("Enter");
    assert.ok(await page.isVisible("#exerciseForm"));
    assert.equal(await page.inputValue("#exerciseInput"), "47");
    assert.equal(await page.innerText("#exercisePrompt"), prompt);
    await page.click("#startExercise");
    assert.equal(await page.inputValue("#exerciseInput"), "");
  },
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
  async I03(page) {
    await page.getByRole("button", { name: "문제 풀기", exact: true }).click();
    const memo = page.locator(".problem-notebook textarea");
    await page.click(".problem-notebook summary");
    for (const before of [true, false]) {
      const question = await page.innerText(".problem-prompt");
      for (const input of await page.locator(".problem-fields input").all()) await input.fill("0");
      if (before) await memo.fill("계산 과정");
      await page.click(".problem-form button");
      if (!before) await memo.fill("계산 과정");
      const next = page.getByRole("button", { name: "다음 문제 →" });
      const stats = await page.innerText(".problem-stats");
      const prompts = [];
      page.removeAllListeners("dialog");
      page.on("dialog", dialog => {
        prompts.push(dialog.message());
        return prompts.length === 1 ? dialog.dismiss() : dialog.accept();
      });
      await next.click();
      assert.equal(await memo.inputValue(), "계산 과정");
      assert.equal(await page.innerText(".problem-prompt"), question);
      assert(await memo.evaluate(e => e === document.activeElement));
      await next.click();
      assert.equal(prompts.length, 2);
      assert.equal(await memo.inputValue(), "");
      assert.notEqual(await page.innerText(".problem-prompt"), question);
      assert.equal(await page.innerText(".problem-stats"), stats);
    }
  },
};
