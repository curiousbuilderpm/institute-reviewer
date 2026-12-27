import { expect, test } from "@playwright/test";

test("home → directory with parameter weighting", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("honest parent reviews");
  await page.getByRole("button", { name: "Essential only" }).click();
  await page.goto("/schools?params=fees,safety&city=bengaluru");
  await expect(page.getByText(/results/)).toBeVisible();
  await expect(page.getByText("match").first()).toBeVisible();
});

test("institution page shows breakdown and anonymised reviews only", async ({ page }) => {
  await page.goto("/schools/little-banyan-montessori-house-bengaluru");
  await expect(page.getByRole("heading", { name: "Little Banyan Montessori House" })).toBeVisible();
  await expect(page.getByText("Verified Parent").first()).toBeVisible();
  await expect(page.locator("body")).not.toContainText("+91");
});

test("phone OTP sign-in then review wizard reaches submit", async ({ page }) => {
  await page.goto("/login?next=/reviews/new?institution=sahyadri-valley-public-school-bengaluru");
  await page.getByLabel("Mobile number", { exact: true }).fill(`9${Date.now().toString().slice(-9)}`);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send verification code" }).click();
  const code = (await page.locator(".font-mono.tracking-widest").textContent())!.trim();
  await page.getByLabel("Verification code").fill(code);
  await page.getByRole("button", { name: "Verify & continue" }).click();
  await expect(page).toHaveURL(/reviews\/new/);
  await page.getByRole("radio", { name: "4 stars" }).click();
  await page.getByRole("button", { name: "👍 Yes" }).click();
  await page.getByLabel("Child's stage *").selectOption("primary");
  await page.getByLabel("Headline *").fill("Smoke test headline");
  await page.getByLabel("Your experience in short *").fill("Automated smoke test review text, long enough.");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continue →" }).click();
  await page.getByRole("checkbox").nth(0).check();
  await page.getByRole("checkbox").nth(1).check();
  await page.getByRole("button", { name: "Submit for moderation" }).click();
  await expect(page).toHaveURL(/\/me\?submitted=1/);
  await expect(page.getByText("In moderation")).toBeVisible();
});

test("private pages require sign-in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
});
