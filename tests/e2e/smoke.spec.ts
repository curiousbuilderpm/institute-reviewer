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

test("SEC-001: staff numbers get no on-screen code on a live build", async ({ page }) => {
  await page.goto("/login?next=/admin");
  await page.getByLabel("Mobile number", { exact: true }).fill("9999900000");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send verification code" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "This account can't sign in here." })).toBeVisible();
  await expect(page.locator(".font-mono.tracking-widest")).toHaveCount(0);
});

test("private pages require sign-in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
});

test("Shiksha Guild: a guest can post without signing in, and ads link to ratings", async ({ page }) => {
  await page.goto("/shiksha-guild");
  await expect(page.getByRole("heading", { name: "Shiksha Guild feed" })).toBeAttached();
  const title = `Smoke discussion ${Date.now()}`;
  await page.getByRole("button", { name: /Start a post/ }).click();
  await page.getByLabel("Post as").fill("Smoke Tester");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Details").fill("Does anyone run a weekend quiz club? Ping 98765 43210");
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: /Posted/ })).toBeVisible();
  const post = page.locator("article", { has: page.getByRole("heading", { name: title }) });
  await expect(post).toBeVisible();
  await expect(post).toContainText("[phone removed]");

  await page.goto("/shiksha-guild/market");
  const ad = page.locator("article").first();
  await expect(ad).toContainText("Promoted · Institute Ad");
  await expect(ad.getByRole("link", { name: /Ratings & reviews/ })).toHaveAttribute("href", /^\/schools\//);
});
