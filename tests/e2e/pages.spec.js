const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");
const { test, expect } = require("@playwright/test");

const hours = yaml.load(
  fs.readFileSync(path.join(__dirname, "../../_data/hours.yml"), "utf8")
);

const pages = [
  { url: "/", title: "Home | Carbondale Bike Project" },
  { url: "/about/", title: "About | Carbondale Bike Project" },
  { url: "/programs/", title: "Our Programs | Carbondale Bike Project" },
  { url: "/how-can-i-help/", title: "How Can I Help | Carbondale Bike Project" },
  { url: "/contact/", title: "Contact | Carbondale Bike Project" },
];

for (const { url, title } of pages) {
  test(`${url} loads with correct title`, async ({ page }) => {
    const response = await page.goto(url);
    expect(response.status()).toBe(200);
    await expect(page).toHaveTitle(title);
  });
}

test("homepage renders Kickstand Club and donation sections", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Kickstand Club" })).toBeVisible();
  await expect(
    page.getByText(/PayPal/i).first().or(page.getByText(/Venmo/i).first())
  ).toBeVisible();
});

test("homepage renders Instagram feed section", async ({ page }) => {
  // Keep CI independent of the third-party Curator.io service.
  await page.route(/curator\.io/, (route) => route.abort());
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "From Our Instagram" })
  ).toBeVisible();
  await expect(page.locator("#curator-feed-default-feed-layout")).toBeAttached();
  await expect(
    page.getByRole("link", { name: /Follow @carbondalebikeproject/ })
  ).toBeVisible();
});

test("programs page renders responsive images", async ({ page }) => {
  await page.goto("/programs/");
  const images = page.locator("picture img");
  await expect(images.first()).toBeVisible();
});

// Snapshots mask the hours sections, so check their content here.
test("homepage cards and footer show the hours from hours.yml", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("main [data-hours] > div");
  const footerDays = page.locator("footer [data-hours] li");
  await expect(cards).toHaveCount(hours.days.length);
  await expect(footerDays).toHaveCount(hours.days.length);

  for (const [i, d] of hours.days.entries()) {
    await expect(cards.nth(i).getByRole("heading")).toHaveText(d.day);
    await expect(cards.nth(i)).toContainText(
      d.notice
        ? d.notice.replace(/<[^>]+>/g, "")
        : `${d.open} - ${d.close} ${hours.timezone}`
    );
    await expect(footerDays.nth(i)).toContainText(
      `${d.short} ${d.open}-${d.close}`
    );
  }
});
