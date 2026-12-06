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

test.describe("Loan return (Issue S2-14, F-07, AC-56, AC-62)", () => {
  test("TEST-101: custodian returns an active loan on /manage/loans and item becomes AVAILABLE on /items", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    const reqId = await createRequest(request, "borrower1", item.id);
    await checkoutViaApi(request, "custodian1", reqId);

    await loginUi(page, "custodian1");
    await page.goto("/manage/loans");

    const row = page.getByTestId(`manage-loan-row-${item.assetTag}`);
    await expect(row).toBeVisible();
    await page.getByTestId(`return-button-${item.assetTag}`).click();

    await expect(page.getByTestId("success-message")).toHaveText("Return recorded");
    await expect(row).toHaveCount(0);

    await page.goto("/items");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");
  });

  test("TEST-100 (E2E): custodian can return an overdue active loan and item becomes AVAILABLE", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    const reqId = await createRequest(request, "borrower1", item.id);
    await checkoutViaApi(request, "custodian1", reqId);
    await backdateLoanDueAt(reqId, 3);

    await loginUi(page, "custodian1");
    await page.goto("/manage/loans");

    const row = page.getByTestId(`manage-loan-row-${item.assetTag}`);
    await expect(row).toBeVisible();
    await expect(page.getByTestId(`loan-overdue-badge-${item.assetTag}`)).toHaveText("OVERDUE");

    await page.getByTestId(`return-button-${item.assetTag}`).click();
    await expect(page.getByTestId("success-message")).toHaveText("Return recorded");
    await expect(row).toHaveCount(0);

    await page.goto("/items");
    await expect(page.getByTestId(`item-status-${item.assetTag}`)).toHaveText("AVAILABLE");
  });
});
