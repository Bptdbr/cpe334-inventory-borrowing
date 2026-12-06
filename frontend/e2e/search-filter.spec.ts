import { test, expect } from "@playwright/test";
import { checkoutViaApi, createItem, createRequest, loginUi } from "./helpers";

test.describe("Search and filtering (Issue S2-13, F-11, AC-89)", () => {
  test("TEST-151: search by text and filter by status on /items, with empty match state", async ({
    page,
    request,
  }) => {
    const availItem = await createItem(request, "custodian1");
    const onLoanItem = await createItem(request, "custodian1");
    const reqId = await createRequest(request, "borrower1", onLoanItem.id);
    await checkoutViaApi(request, "custodian1", reqId);

    await loginUi(page, "borrower1");

    await page.getByTestId("catalog-search-input").fill(availItem.assetTag);
    await expect(page.getByTestId(`item-row-${availItem.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`item-row-${onLoanItem.assetTag}`)).toHaveCount(0);

    await page.getByTestId("catalog-search-input").fill("");
    await page.getByTestId("catalog-status-filter").selectOption("ON_LOAN");
    await expect(page.getByTestId(`item-row-${onLoanItem.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`item-row-${availItem.assetTag}`)).toHaveCount(0);

    await page.getByTestId("catalog-search-input").fill("no-matching-equipment-xyz");
    await expect(page.getByTestId("empty-state")).toContainText("No matching items");
  });

  test("TEST-152: filter loans on /manage/loans and /my with Overdue only toggle and search", async ({
    page,
    request,
  }) => {
    const activeItem = await createItem(request, "custodian1");
    const reqId = await createRequest(request, "borrower1", activeItem.id);
    await checkoutViaApi(request, "custodian1", reqId);

    await loginUi(page, "custodian1");
    await page.goto("/manage/loans");
    await expect(page.getByTestId(`manage-loan-row-${activeItem.assetTag}`)).toBeVisible();

    await page.getByTestId("loans-search-input").fill(activeItem.assetTag);
    await expect(page.getByTestId(`manage-loan-row-${activeItem.assetTag}`)).toBeVisible();

    await page.getByTestId("loans-overdue-filter").check();
    await expect(page.getByTestId(`manage-loan-row-${activeItem.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId("empty-state")).toContainText("No matching loans");
  });
});
