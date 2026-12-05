import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }]) {
  test.describe(`mobile ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test("homepage role choices fit without horizontal overflow", async ({ page }) => {
      await page.goto("/?intro=0");
      await page.evaluate(() => localStorage.setItem("jobiverse:intro-seen-v2", "true"));
      await page.reload();
      await expect(page.getByRole("heading", { name: /what do you want to do today/i })).toBeVisible();
      await expect(page.getByRole("link", { name: /i am a professional/i })).toBeVisible();
      await expect(page.getByRole("link", { name: /i am hiring/i })).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    });

    test("mobile navigation opens and exposes primary actions", async ({ page }) => {
      await page.goto("/login/candidate");
      await page.getByRole("button", { name: /open navigation menu/i }).click();
      await expect(page.getByRole("dialog", { name: /mobile navigation/i })).toBeVisible();
      await expect(page.getByRole("link", { name: /home/i }).first()).toBeVisible();
    });
  });
}
