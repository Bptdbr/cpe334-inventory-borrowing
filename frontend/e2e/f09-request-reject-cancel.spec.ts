import { test, expect } from "@playwright/test";
import { createItem, createRequest, loginUi } from "./helpers";

test.describe("Request rejection and cancellation (Issue S2-14, F-09, AC-76)", () => {
  test("TEST-124: custodian rejects a pending request with a reason and borrower sees REJECTED + reason on /my", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    await createRequest(request, "borrower1", item.id);

    await loginUi(page, "custodian1");
    await page.goto("/manage/requests");

    const row = page.getByTestId(`manage-request-row-${item.assetTag}`);
    await expect(row).toBeVisible();
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("PENDING");

    await page.getByTestId(`reject-button-${item.assetTag}`).click();
    await page.getByTestId(`reject-reason-input-${item.assetTag}`).fill("Needs maintenance");
    await page.getByTestId(`confirm-reject-button-${item.assetTag}`).click();

    await expect(page.getByTestId("success-message")).toHaveText("Request rejected");
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("REJECTED");
    await expect(page.getByTestId(`request-reject-reason-${item.assetTag}`)).toHaveText("Needs maintenance");
    await expect(page.getByTestId(`reject-button-${item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`checkout-button-${item.assetTag}`)).toHaveCount(0);

    await page.getByTestId("logout-button").click();
    await loginUi(page, "borrower1");
    await page.goto("/my");

    await expect(page.getByTestId(`my-request-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("REJECTED");
    await expect(page.getByTestId(`request-reject-reason-${item.assetTag}`)).toHaveText("Needs maintenance");
    await expect(page.getByTestId(`cancel-request-button-${item.assetTag}`)).toHaveCount(0);
  });

  test("TEST-125: borrower cancels a pending request on /my and status persists as CANCELLED", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    await createRequest(request, "borrower1", item.id);

    await loginUi(page, "borrower1");
    await page.goto("/my");

    const cancelBtn = page.getByTestId(`cancel-request-button-${item.assetTag}`);
    await expect(cancelBtn).toBeVisible();
    await cancelBtn.click();

    await expect(page.getByTestId("success-message")).toHaveText("Request cancelled");
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("CANCELLED");
    await expect(cancelBtn).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("CANCELLED");
    await expect(page.getByTestId(`cancel-request-button-${item.assetTag}`)).toHaveCount(0);
  });

  test("TEST-126: submitting blank rejection reason shows validation error and keeps request PENDING", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    await createRequest(request, "borrower1", item.id);

    await loginUi(page, "custodian1");
    await page.goto("/manage/requests");

    const row = page.getByTestId(`manage-request-row-${item.assetTag}`);
    await page.getByTestId(`reject-button-${item.assetTag}`).click();
    await page.getByTestId(`reject-reason-input-${item.assetTag}`).fill("   ");
    await page.getByTestId(`confirm-reject-button-${item.assetTag}`).click();

    await expect(row.getByRole("alert")).toContainText("Rejection reason is required (1 to 500 characters).");
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("PENDING");

    await page.getByTestId(`cancel-reject-button-${item.assetTag}`).click();
    await expect(page.getByTestId(`reject-reason-input-${item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("PENDING");
  });
});
