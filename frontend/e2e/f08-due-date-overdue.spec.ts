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

test.describe("Due dates and overdue badge (Issue S2-14, F-08, AC-68)", () => {
  test("TEST-109: custodian sets dueDays=10 at checkout; due date renders on /manage/loans and /my", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    await createRequest(request, "borrower1", item.id);

    await loginUi(page, "custodian1");
    await page.goto("/manage/requests");

    const dueInput = page.getByTestId(`due-days-input-${item.assetTag}`);
    await expect(dueInput).toHaveValue("7");

    // Negative check: invalid dueDays=0 shows error and keeps request PENDING
    await dueInput.fill("0");
    await page.getByTestId(`checkout-button-${item.assetTag}`).click();
    await expect(page.getByTestId("feedback-error")).toContainText("1 and 30");
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("PENDING");

    // Valid dueDays=10
    await dueInput.fill("10");
    await page.getByTestId(`checkout-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Checkout recorded");
    await expect(page.getByTestId(`request-status-${item.assetTag}`)).toHaveText("FULFILLED");

    // Custodian sees due date and no OVERDUE badge on /manage/loans
    await page.goto("/manage/loans");
    await expect(page.getByTestId(`manage-loan-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`loan-due-date-${item.assetTag}`)).not.toBeEmpty();
    await expect(page.getByTestId(`loan-overdue-badge-${item.assetTag}`)).toHaveCount(0);

    // Borrower sees due date and no OVERDUE badge on /my
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower1");
    await page.goto("/my");
    await expect(page.getByTestId(`my-loan-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`loan-due-date-${item.assetTag}`)).not.toBeEmpty();
    await expect(page.getByTestId(`loan-overdue-badge-${item.assetTag}`)).toHaveCount(0);
  });

  test("TEST-110: active loan with past dueAt shows OVERDUE badge on both /manage/loans and /my", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    const reqId = await createRequest(request, "borrower1", item.id);
    await checkoutViaApi(request, "custodian1", reqId);
    await backdateLoanDueAt(reqId, 2);

    // Custodian sees OVERDUE badge on /manage/loans
    await loginUi(page, "custodian1");
    await page.goto("/manage/loans");
    await expect(page.getByTestId(`manage-loan-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`loan-overdue-badge-${item.assetTag}`)).toHaveText("OVERDUE");

    // Borrower sees OVERDUE badge on /my
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/login/);
    await loginUi(page, "borrower1");
    await page.goto("/my");
    await expect(page.getByTestId(`my-loan-row-${item.assetTag}`)).toBeVisible();
    await expect(page.getByTestId(`loan-overdue-badge-${item.assetTag}`)).toHaveText("OVERDUE");
  });
});
