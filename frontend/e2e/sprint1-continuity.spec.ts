import { test, expect } from "@playwright/test";
import { cancelAllPendingRequests, createItem, loginUi } from "./helpers";

test.describe("Sprint 1 continuity regression flow (Issue S2-14)", () => {
  test.afterEach(async ({ request }) => {
    await cancelAllPendingRequests(request, "borrower1");
    await cancelAllPendingRequests(request, "borrower2");
  });
  test("full Sprint 1 -> Sprint 2 lifecycle: request -> checkout -> consult -> return -> re-request by second borrower", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");

    // 1. Borrower1 sees AVAILABLE item on /items and submits a request (F-03, F-04)
    await loginUi(page, "borrower1");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");
    await page.getByTestId(`request-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Request submitted");

    // Borrower1 sees PENDING request on /my (F-06)
    await page.goto("/my");
    await expect(page.getByTestId(`my-request-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("PENDING");

    // 2. Custodian1 checks out the request with default dueDays=7 (F-05, F-08)
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "custodian1");
    await page.goto("/manage/requests");
    await expect(page.getByTestId(`manage-request-row-${item.assetTag}`)).toBeVisible();
    await page.getByTestId(`checkout-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Checkout recorded");
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("FULFILLED");

    // Custodian1 sees active loan with due date on /manage/loans (F-06, F-08)
    await page.goto("/manage/loans");
    await expect(page.getByTestId(`manage-loan-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`loan-due-date-${item.assetTag}`)).not.toBeEmpty();

    // 3. Borrower1 sees active loan on /my and ON_LOAN on /items
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower1");
    await page.goto("/my");
    await expect(page.getByTestId(`my-loan-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`loan-due-date-${item.assetTag}`)).not.toBeEmpty();

    await page.goto("/items");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("ON_LOAN");
    await expect(page.getByTestId(`request-button-${item.assetTag}`)).toBeDisabled();

    // 4. Custodian1 returns the loan (F-07)
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "custodian1");
    await page.goto("/manage/loans");
    await page.getByTestId(`return-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Return recorded");
    await expect(page.getByTestId(`manage-loan-row-${item.assetTag}`)).toHaveCount(0);

    // 5. Borrower2 can now request the returned item again (BR-14, AC-61)
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower2");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");
    await page.getByTestId(`request-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Request submitted");
  });
});
