import { test, expect } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { checkoutViaApi, createItem, createRequest, loginUi } from "./helpers";

const prisma = new PrismaClient();

async function backdateLoanDueAt(requestId: string, daysAgo: number) {
  if (!(process.env.DATABASE_URL ?? "").includes("inventory_test")) {
    throw new Error("Refusing to mutate non-test database");
  }
  const pastDue = new Date(Date.now() - daysAgo * 86_400_000);
  await prisma.loan.update({
    where: { requestId },
    data: { dueAt: pastDue },
  });
}

test.afterAll(async () => {
  await prisma.$disconnect();
});

test.describe("Inventory summary UI (Issue S3-07, F-12, AC-95)", () => {
  test("TEST-164: custodian views KPI cards, overdue loan row, and retry on error; borrower is blocked on /manage/summary", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    const requestId = await createRequest(request, "borrower1", item.id);
    await checkoutViaApi(request, "custodian1", requestId);
    await backdateLoanDueAt(requestId, 3);

    // Custodian sees Inventory Summary nav link and dashboard
    await loginUi(page, "custodian1");
    const summaryLink = page.locator("a.nav-link", { hasText: "Inventory Summary" });
    await expect(summaryLink).toBeVisible();
    await summaryLink.click();

    await expect(page).toHaveURL(/\/manage\/summary/);
    await expect(page.getByTestId("inventory-summary-page")).toBeVisible();

    const totalCount = Number(await page.getByTestId("summary-count-totalItems").textContent());
    const overdueCount = Number(await page.getByTestId("summary-count-overdue").textContent());
    expect(totalCount).toBeGreaterThanOrEqual(1);
    expect(overdueCount).toBeGreaterThanOrEqual(1);

    const overdueRow = page.getByTestId(`overdue-loan-row-${item.assetTag}`);
    await expect(overdueRow).toBeVisible();
    await expect(overdueRow).toContainText(item.assetTag);
    await expect(overdueRow).toContainText("borrower1");

    // Verify error state + Retry recovery
    let shouldFail = true;
    await page.route("**/api/inventory/summary", async (route) => {
      if (route.request().method() === "GET" && shouldFail) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Simulated summary outage" } }),
        });
      } else {
        await route.continue();
      }
    });

    await page.reload();
    await expect(page.getByTestId("error-state")).toBeVisible();
    shouldFail = false;
    await page.getByTestId("retry-button").click();
    await expect(page.getByTestId(`overdue-loan-row-${item.assetTag}`)).toBeVisible();
    await page.unroute("**/api/inventory/summary");

    // Borrower does not see Inventory Summary link and gets 403 forbidden screen on direct URL
    await page.click("[data-testid='logout-button']");
    await expect(page).toHaveURL(/\/login/);

    await loginUi(page, "borrower1");
    await expect(page.locator("a.nav-link", { hasText: "Inventory Summary" })).toHaveCount(0);

    await page.goto("/manage/summary");
    await expect(page.getByTestId("forbidden-screen")).toBeVisible();
    await expect(page.locator("[role='alert']")).toContainText("You are not allowed to do this.");
  });
});
