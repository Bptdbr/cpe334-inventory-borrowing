import { test, expect, type APIRequestContext } from "@playwright/test";
import { apiToken, createItem, loginUi } from "./helpers";

const API = "http://localhost:3000";

async function setItemStatusViaApi(
  request: APIRequestContext,
  custodian: string,
  itemId: string,
  status: "AVAILABLE" | "MAINTENANCE" | "RETIRED"
) {
  const token = await apiToken(request, custodian);
  const res = await request.post(`${API}/api/items/${itemId}/status`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { status },
  });
  expect(res.status()).toBe(200);
}

test.describe("Item lifecycle and catalog editing (Issue S2-14, F-10, AC-78, AC-84)", () => {
  test("TEST-139: custodian edits a managed item's name and description and changes persist across reload", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    const updatedName = `Updated ${item.assetTag}`;
    const updatedDescription = "Calibrated and verified for E2E";

    await loginUi(page, "custodian1");
    await page.getByTestId(`edit-item-button-${item.assetTag}`).click();
    await page.getByTestId(`edit-item-name-${item.assetTag}`).fill(updatedName);
    await page.getByTestId(`edit-item-description-${item.assetTag}`).fill(updatedDescription);
    await page.getByTestId(`save-item-button-${item.assetTag}`).click();

    await expect(page.getByTestId("success-message")).toHaveText("Item updated");
    const row = page.getByTestId(`item-row-${item.assetTag}`);
    await expect(row).toContainText(updatedName);
    await expect(row).toContainText(updatedDescription);

    await page.reload();
    await expect(page.getByTestId(`item-row-${item.assetTag}`)).toContainText(updatedName);
    await expect(page.getByTestId(`item-row-${item.assetTag}`)).toContainText(updatedDescription);
  });

  test("TEST-140: custodian toggles item AVAILABLE -> MAINTENANCE -> AVAILABLE across reload", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");

    await loginUi(page, "custodian1");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");

    await page.getByTestId(`maintenance-item-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Item set to maintenance");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("MAINTENANCE");

    await page.reload();
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("MAINTENANCE");

    await page.getByTestId(`activate-item-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Item set to available");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");

    await page.reload();
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");
  });

  test("TEST-141: custodian cancels retire confirmation first, then confirms permanent retirement to RETIRED", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");

    await loginUi(page, "custodian1");
    const row = page.getByTestId(`item-row-${item.assetTag}`);

    await page.getByTestId(`retire-item-button-${item.assetTag}`).click();
    await expect(row).toContainText("Confirm permanent retirement?");
    await page.getByTestId(`cancel-retire-button-${item.assetTag}`).click();
    await expect(row).not.toContainText("Confirm permanent retirement?");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");

    await page.getByTestId(`retire-item-button-${item.assetTag}`).click();
    await page.getByTestId(`confirm-retire-button-${item.assetTag}`).click();

    await expect(page.getByTestId("success-message")).toHaveText("Item retired");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("RETIRED");
    await expect(page.getByTestId(`edit-item-button-${item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`maintenance-item-button-${item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`activate-item-button-${item.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`retire-item-button-${item.assetTag}`)).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("RETIRED");
    await expect(page.getByTestId(`edit-item-button-${item.assetTag}`)).toHaveCount(0);
  });

  test("TEST-142: borrower sees MAINTENANCE and RETIRED badges with Request disabled", async ({
    page,
    request,
  }) => {
    const maintItem = await createItem(request, "custodian1");
    const retiredItem = await createItem(request, "custodian1");
    await setItemStatusViaApi(request, "custodian1", maintItem.id, "MAINTENANCE");
    await setItemStatusViaApi(request, "custodian1", retiredItem.id, "RETIRED");

    await loginUi(page, "borrower1");

    await expect(page.getByTestId(`item-status-${maintItem.assetTag}`)).toHaveText("MAINTENANCE");
    await expect(page.getByTestId(`request-button-${maintItem.assetTag}`)).toBeDisabled();

    await expect(page.getByTestId(`item-status-${retiredItem.assetTag}`)).toHaveText("RETIRED");
    await expect(page.getByTestId(`request-button-${retiredItem.assetTag}`)).toBeDisabled();
  });

  test("TEST-143: custodian does not see edit or lifecycle controls on items managed by another custodian", async ({
    page,
    request,
  }) => {
    const foreignItem = await createItem(request, "custodian2");

    await loginUi(page, "custodian1");

    await expect(page.getByTestId(`item-row-${foreignItem.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`edit-item-button-${foreignItem.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`maintenance-item-button-${foreignItem.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`activate-item-button-${foreignItem.assetTag}`)).toHaveCount(0);
    await expect(page.getByTestId(`retire-item-button-${foreignItem.assetTag}`)).toHaveCount(0);
  });
});
