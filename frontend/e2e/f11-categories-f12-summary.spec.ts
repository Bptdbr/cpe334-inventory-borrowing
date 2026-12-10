import { test, expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { ItemStatus, PrismaClient } from "@prisma/client";
import { apiToken, checkoutViaApi, createItem, createRequest, loginUi } from "./helpers";

const API = "http://localhost:3000";
const prisma = new PrismaClient();

function assertTestDb() {
  if (!(process.env.DATABASE_URL ?? "").includes("inventory_test")) {
    throw new Error("Refusing to mutate non-test database");
  }
}

async function createOverdueLoan(
  request: APIRequestContext,
  custodian: string,
  borrower: string,
  daysAgo: number,
) {
  assertTestDb();
  const item = await createItem(request, custodian);
  const requestId = await createRequest(request, borrower, item.id);
  await checkoutViaApi(request, custodian, requestId);

  const pastDue = new Date(Date.now() - daysAgo * 86_400_000);
  await prisma.loan.update({
    where: { requestId },
    data: { dueAt: pastDue },
  });
  return { item, requestId };
}

async function returnViaApi(request: APIRequestContext, custodian: string, requestId: string) {
  const loan = await prisma.loan.findUniqueOrThrow({ where: { requestId }, select: { id: true } });
  const token = await apiToken(request, custodian);
  const res = await request.post(`${API}/api/loans/${loan.id}/return`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(res.status()).toBe(200);
}

async function setStatusViaApi(
  request: APIRequestContext,
  custodian: string,
  itemId: string,
  status: Extract<ItemStatus, "MAINTENANCE" | "RETIRED">,
) {
  const token = await apiToken(request, custodian);
  const res = await request.post(`${API}/api/items/${itemId}/status`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { status },
  });
  expect(res.status()).toBe(200);
}

test.afterAll(async () => {
  await prisma.$disconnect();
});

test.describe("F-11 Categories and F-12 Inventory Summary E2E (Issue S3-12, AC-90, AC-92, AC-93, AC-95)", () => {
  test("F-11 AC-90: custodian adds, edits, clears, and filters item categories; borrower filters catalog without edit controls", async ({
    page,
    request,
  }) => {
    const suffix = randomUUID().slice(0, 6).toUpperCase();
    const tagAdded = `E2E-CAT1-${suffix}`;
    const catOsc = `Oscilloscopes-${suffix}`;
    const catMeters = `Meters-${suffix}`;

    const secondItem = await createItem(request, "custodian1");
    const foreignItem = await createItem(request, "custodian2");

    // Assign initial category on secondItem via PATCH so we also verify clearing and foreign visibility
    const cust2Token = await apiToken(request, "custodian2");
    const patchForeign = await request.patch(`${API}/api/items/${foreignItem.id}`, {
      headers: { Authorization: `Bearer ${cust2Token}` },
      data: { category: catMeters },
    });
    expect(patchForeign.status()).toBe(200);

    await loginUi(page, "custodian1");

    // 1. Add item via UI form with trimmed category
    await page.getByTestId("add-item-asset-tag").fill(tagAdded);
    await page.getByTestId("add-item-name").fill(`Category Scope ${suffix}`);
    await page.getByTestId("add-item-description").fill("E2E category test item");
    await page.getByTestId("add-item-category").fill(`  ${catOsc}  `);
    await page.getByTestId("add-item-submit").click();

    await expect(page.getByTestId("success-message")).toContainText("Item added");
    await expect(page.getByTestId(`item-row-${tagAdded}`)).toBeVisible();
    await expect(page.getByTestId(`item-category-${tagAdded}`)).toHaveText(catOsc);

    // 2. Edit second item's category via inline edit form, then reload to confirm persistence
    await page.getByTestId(`edit-item-button-${secondItem.assetTag}`).click();
    await page.getByTestId(`edit-item-category-${secondItem.assetTag}`).fill(catMeters);
    await page.getByTestId(`save-item-button-${secondItem.assetTag}`).click();

    await expect(page.getByTestId("success-message")).toContainText("Item updated");
    await expect(page.getByTestId(`item-category-${secondItem.assetTag}`)).toHaveText(catMeters);

    await page.reload();
    await expect(page.getByTestId(`item-category-${tagAdded}`)).toHaveText(catOsc);
    await expect(page.getByTestId(`item-category-${secondItem.assetTag}`)).toHaveText(catMeters);

    // Foreign item shows custodian2's category, without edit button for custodian1 (BR-08)
    await expect(page.getByTestId(`item-category-${foreignItem.assetTag}`)).toHaveText(catMeters);
    await expect(page.getByTestId(`edit-item-button-${foreignItem.assetTag}`)).toHaveCount(0);

    // 3. Clear secondItem's category back to empty -> renders "—"
    await page.getByTestId(`edit-item-button-${secondItem.assetTag}`).click();
    await page.getByTestId(`edit-item-category-${secondItem.assetTag}`).fill("   ");
    await page.getByTestId(`save-item-button-${secondItem.assetTag}`).click();
    await expect(page.getByTestId(`item-category-${secondItem.assetTag}`)).toHaveText("—");

    // 4. Filter by category (case-insensitive exact match) and check empty match state
    await page.getByTestId("catalog-category-filter").fill(catOsc.toLowerCase());
    await expect(page.getByTestId(`item-row-${tagAdded}`)).toBeVisible();
    await expect(page.getByTestId(`item-row-${secondItem.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`item-row-${foreignItem.assetTag}`)).toHaveCount(0);

    // Partial substring should not match exact category filter (D-28)
    await page.getByTestId("catalog-category-filter").fill(catOsc.slice(0, 6));
    await expect(page.getByTestId("empty-state")).toContainText("No matching items");

    // 5. Log in as borrower1 and verify category display & filter without custodian forms (BR-08)
    await page.click("[data-testid='logout-button']");
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower1");

    await expect(page.getByTestId("add-item-category")).toHaveCount(0);
    await expect(page.getByTestId(`edit-item-button-${tagAdded}`)).toHaveCount(0);

    await page.getByTestId("catalog-category-filter").fill(catMeters.toUpperCase());
    await expect(page.getByTestId(`item-row-${foreignItem.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`item-row-${tagAdded}`)).toHaveCount(0);
    await expect(page.getByTestId(`item-category-${foreignItem.assetTag}`)).toHaveText(catMeters);
  });

  test("F-12 AC-92, AC-93, AC-95: custodian /manage/summary reflects all status deltas, excludes foreign custodian & RETURNED loans, sorts overdue by dueAt ASC, and blocks borrower", async ({
    page,
    request,
  }) => {
    await loginUi(page, "custodian1");
    await page.goto("/manage/summary");
    await expect(page.getByTestId("inventory-summary-page")).toBeVisible();

    const readCounts = async () => ({
      totalItems: Number(await page.getByTestId("summary-count-totalItems").textContent()),
      available: Number(await page.getByTestId("summary-count-available").textContent()),
      onLoan: Number(await page.getByTestId("summary-count-onLoan").textContent()),
      maintenance: Number(await page.getByTestId("summary-count-maintenance").textContent()),
      retired: Number(await page.getByTestId("summary-count-retired").textContent()),
      overdue: Number(await page.getByTestId("summary-count-overdue").textContent()),
    });

    const before = await readCounts();

    // Seed controlled records for custodian1 and custodian2
    const availItem = await createItem(request, "custodian1");
    const maintItem = await createItem(request, "custodian1");
    await setStatusViaApi(request, "custodian1", maintItem.id, ItemStatus.MAINTENANCE);

    const retiredItem = await createItem(request, "custodian1");
    await setStatusViaApi(request, "custodian1", retiredItem.id, ItemStatus.RETIRED);

    const olderOverdue = await createOverdueLoan(request, "custodian1", "borrower1", 6);
    const newerOverdue = await createOverdueLoan(request, "custodian1", "borrower2", 2);

    // Past-due loan that was already RETURNED -> excluded from overdue & onLoan, item is AVAILABLE
    const returnedPastDue = await createOverdueLoan(request, "custodian1", "borrower1", 4);
    await returnViaApi(request, "custodian1", returnedPastDue.requestId);

    // Foreign custodian2 overdue loan -> strictly isolated from custodian1 (BR-03)
    const foreignOverdue = await createOverdueLoan(request, "custodian2", "borrower1", 5);

    await page.reload();
    await expect(page.getByTestId("inventory-summary-page")).toBeVisible();

    const after = await readCounts();
    expect(after).toEqual({
      totalItems: before.totalItems + 6,
      available: before.available + 2,
      onLoan: before.onLoan + 2,
      maintenance: before.maintenance + 1,
      retired: before.retired + 1,
      overdue: before.overdue + 2,
    });
    expect(after.totalItems).toBe(after.available + after.onLoan + after.maintenance + after.retired);

    // Verify overdue table contents, RETURNED exclusion, foreign exclusion, and dueAt ASC ordering
    const olderRow = page.getByTestId(`overdue-loan-row-${olderOverdue.item.assetTag}`);
    const newerRow = page.getByTestId(`overdue-loan-row-${newerOverdue.item.assetTag}`);
    await expect(olderRow).toBeVisible();
    await expect(newerRow).toBeVisible();
    await expect(page.getByTestId(`overdue-badge-${olderOverdue.item.assetTag}`)).toHaveText("OVERDUE");
    await expect(page.getByTestId(`overdue-badge-${newerOverdue.item.assetTag}`)).toHaveText("OVERDUE");

    await expect(page.getByTestId(`overdue-loan-row-${returnedPastDue.item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`overdue-loan-row-${foreignOverdue.item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`overdue-loan-row-${availItem.assetTag}`)).toHaveCount(0);

    const rowTestIds = await page
      .locator("[data-testid='overdue-loans-table'] tbody tr")
      .evaluateAll((rows) => rows.map((r) => r.getAttribute("data-testid") ?? ""));
    const olderIndex = rowTestIds.indexOf(`overdue-loan-row-${olderOverdue.item.assetTag}`);
    const newerIndex = rowTestIds.indexOf(`overdue-loan-row-${newerOverdue.item.assetTag}`);
    expect(olderIndex).toBeGreaterThanOrEqual(0);
    expect(newerIndex).toBeGreaterThan(olderIndex);

    // Return olderOverdue via /manage/loans UI and confirm /manage/summary updates dynamically
    await page.goto("/manage/loans");
    await page.getByTestId(`return-button-${olderOverdue.item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toBeVisible();

    await page.goto("/manage/summary");
    const afterReturn = await readCounts();
    expect(afterReturn.overdue).toBe(after.overdue - 1);
    expect(afterReturn.onLoan).toBe(after.onLoan - 1);
    expect(afterReturn.available).toBe(after.available + 1);
    await expect(page.getByTestId(`overdue-loan-row-${olderOverdue.item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`overdue-loan-row-${newerOverdue.item.assetTag}`)).toBeVisible();

    // Return remaining overdue loan so cleanup / state check is clean; verify borrower is blocked
    await page.click("[data-testid='logout-button']");
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower1");
    await expect(page.locator("a.nav-link", { hasText: "Inventory Summary" })).toHaveCount(0);

    await page.goto("/manage/summary");
    await expect(page.getByTestId("forbidden-screen")).toBeVisible();
  });
});
