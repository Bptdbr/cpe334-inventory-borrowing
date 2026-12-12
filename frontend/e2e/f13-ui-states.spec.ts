import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { cancelAllPendingRequests, loginUi } from "./helpers";

test.describe("F-13 UI States, Add Item Form, and Request Button E2E (Issue S3-10, DEF-S1-02, NFR-07, AC-98)", () => {
  test.afterEach(async ({ request }) => {
    await cancelAllPendingRequests(request, "borrower1");
    await cancelAllPendingRequests(request, "borrower2");
  });
  test("TEST-168: custodian adds item via /items form (TEST-45) and borrower requests it with duplicate handling (TEST-57)", async ({
    page,
  }) => {
    const assetTag = `E2E-ADD-${randomUUID().slice(0, 6)}`;
    const itemName = `Precision Caliper ${assetTag}`;

    await loginUi(page, "custodian1");

    // 1. Submit empty Add Item form -> inline 422 field validation errors
    await page.getByTestId("add-item-submit").click();
    await expect(page.locator(".field-error-text").first()).toBeVisible();

    // 2. Fill Add Item form with valid fields + category and submit
    await page.getByTestId("add-item-asset-tag").fill(assetTag);
    await page.getByTestId("add-item-name").fill(itemName);
    await page.getByTestId("add-item-description").fill("Added via E2E form test");
    await page.getByTestId("add-item-category").fill("Metrology");
    await page.getByTestId("add-item-submit").click();

    await expect(page.getByTestId("success-message")).toHaveText("Item added");
    const row = page.getByTestId(`item-row-${assetTag}`);
    await expect(row).toBeVisible();
    await expect(page.getByTestId(`item-category-${assetTag}`)).toHaveText("Metrology");
    await expect(page.getByTestId(`item-status-${assetTag}`)).toHaveText("AVAILABLE");

    // 3. Persistence across full reload
    await page.reload();
    await expect(page.getByTestId(`item-row-${assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`item-category-${assetTag}`)).toHaveText("Metrology");

    // 4. Duplicate assetTag -> 409 error feedback
    await page.getByTestId("add-item-asset-tag").fill(assetTag);
    await page.getByTestId("add-item-name").fill("Duplicate Tag Item");
    await page.getByTestId("add-item-submit").click();
    await expect(page.getByTestId("feedback-error")).toContainText(/already exists/i);

    // 5. Switch to borrower1 and click Request button (TEST-57)
    await page.click("[data-testid='logout-button']");
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower1");

    const requestBtn = page.getByTestId(`request-button-${assetTag}`);
    await expect(requestBtn).toBeEnabled();
    await requestBtn.click();
    await expect(page.getByTestId("success-message")).toHaveText("Request submitted");

    // 6. Duplicate request on same item -> 409 error handled cleanly
    await requestBtn.click();
    await expect(page.getByTestId("feedback-error")).toContainText(/already|pending/i);
  });

  test("TEST-169: loading, empty, and error states with retry recovery work across domain screens (NFR-07)", async ({
    page,
  }) => {
    await loginUi(page, "custodian1");

    // 1. Loading state on /items (delayed GET /api/items)
    let releaseItems!: () => void;
    const holdItems = new Promise<void>((resolve) => {
      releaseItems = resolve;
    });
    await page.route("**/api/items", async (route) => {
      if (route.request().method() === "GET") {
        await holdItems;
      }
      await route.continue();
    });

    const reloadPromise = page.reload();
    await expect(page.getByTestId("loading-state")).toBeVisible();
    releaseItems();
    await reloadPromise;
    await expect(page.getByTestId("catalog-table")).toBeVisible();
    await page.unroute("**/api/items");

    // 2. Empty state on /items (GET /api/items -> [])
    await page.route("**/api/items", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: "[]",
        });
      } else {
        await route.continue();
      }
    });

    await page.reload();
    await expect(page.getByTestId("empty-state")).toBeVisible();
    await expect(page.getByTestId("empty-state")).toContainText("No items in the catalog");
    await page.unroute("**/api/items");

    // 3. Error state + Retry recovery on /items
    let failItems = true;
    await page.route("**/api/items", async (route) => {
      if (route.request().method() === "GET" && failItems) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Simulated catalog outage" } }),
        });
      } else {
        await route.continue();
      }
    });

    await page.reload();
    await expect(page.getByTestId("error-state")).toBeVisible();
    await expect(page.getByTestId("error-state")).toContainText("Simulated catalog outage");
    failItems = false;
    await page.getByTestId("retry-button").click();
    await expect(page.getByTestId("catalog-table")).toBeVisible();
    await page.unroute("**/api/items");

    // 4. Error state + Retry recovery on /manage/requests
    let failRequests = true;
    await page.route("**/api/requests", async (route) => {
      if (route.request().method() === "GET" && failRequests) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Simulated requests outage" } }),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto("/manage/requests");
    await expect(page.getByTestId("error-state")).toBeVisible();
    failRequests = false;
    await page.getByTestId("retry-button").click();
    await expect(page.getByTestId("error-state")).toHaveCount(0);
    await page.unroute("**/api/requests");

    // 5. Error state + Retry recovery on /manage/loans
    let failLoans = true;
    await page.route("**/api/loans**", async (route) => {
      if (route.request().method() === "GET" && failLoans) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Simulated loans outage" } }),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto("/manage/loans");
    await expect(page.getByTestId("error-state")).toBeVisible();
    failLoans = false;
    await page.getByTestId("retry-button").click();
    await expect(page.getByTestId("error-state")).toHaveCount(0);
    await page.unroute("**/api/loans**");

    // 6. Error state + Retry recovery on /my (borrower)
    await page.click("[data-testid='logout-button']");
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower1");

    let failMine = true;
    await page.route("**/api/requests/mine", async (route) => {
      if (route.request().method() === "GET" && failMine) {
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "INTERNAL_ERROR", message: "Simulated my-requests outage" } }),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto("/my");
    await expect(page.getByTestId("error-state")).toBeVisible();
    failMine = false;
    await page.getByTestId("retry-button").first().click();
    await expect(page.getByTestId("error-state")).toHaveCount(0);
    await page.unroute("**/api/requests/mine");
  });
});
