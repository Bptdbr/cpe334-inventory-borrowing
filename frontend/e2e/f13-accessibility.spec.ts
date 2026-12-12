import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { cancelAllPendingRequests, createItem, createRequest, loginUi } from "./helpers";

test.afterEach(async ({ request }) => {
  await cancelAllPendingRequests(request, "borrower1");
  await cancelAllPendingRequests(request, "borrower2");
});

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssColor(css: string, selectorRegex: RegExp): string {
  const match = css.match(selectorRegex);
  if (!match?.[1]) {
    throw new Error(`Could not extract color using ${selectorRegex}`);
  }
  return match[1];
}

async function assertAllVisibleInputsHaveVisibleLabels(page: Page, routeLabel: string) {
  const missing = await page.evaluate(() => {
    const controls = Array.from(document.querySelectorAll<HTMLElement>("input, select, textarea"));
    const problems: string[] = [];
    for (const el of controls) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const id = el.getAttribute("id");
      const explicitLabel = id ? document.querySelector<HTMLElement>(`label[for="${CSS.escape(id)}"]`) : null;
      const wrappingLabel = el.closest("label");
      const labelEl = explicitLabel ?? wrappingLabel;
      if (!labelEl) {
        problems.push(`${el.tagName}#${id ?? "(no-id)"}[${el.getAttribute("data-testid") ?? ""}] has no <label>`);
        continue;
      }
      const labelStyle = window.getComputedStyle(labelEl);
      if (labelStyle.display === "none" || labelStyle.visibility === "hidden" || !labelEl.textContent?.trim()) {
        problems.push(`${el.tagName}#${id ?? "(no-id)"} has hidden or empty <label>`);
      }
    }
    return problems;
  });

  expect(missing, `Unlabeled controls on ${routeLabel}`).toEqual([]);
}

async function assertAllStatusBadgesHaveText(page: Page, routeLabel: string) {
  const emptyBadges = await page.evaluate(() => {
    const badges = Array.from(document.querySelectorAll<HTMLElement>(".status-badge"));
    return badges
      .filter((b) => !b.textContent?.trim())
      .map((b) => b.getAttribute("data-testid") ?? b.className);
  });
  expect(emptyBadges, `Empty status badges on ${routeLabel}`).toEqual([]);
}

test.describe("F-13 Accessibility and Contrast Hardening (Issue S3-08, NFR-11, AC-96, D-32)", () => {
  test("TEST-165: all CSS foreground/background text and badge pairs meet WCAG 2.1 AA (>= 4.5:1)", () => {
    const cssPath = path.resolve(process.cwd(), "src/index.css");
    const css = fs.readFileSync(cssPath, "utf-8");

    const colorPrimary = extractCssColor(css, /--color-primary:\s*(#[0-9a-fA-F]{3,6})/);
    const colorPrimaryHover = extractCssColor(css, /--color-primary-hover:\s*(#[0-9a-fA-F]{3,6})/);
    const colorBg = extractCssColor(css, /--color-bg:\s*(#[0-9a-fA-F]{3,6})/);
    const colorSurface = extractCssColor(css, /--color-surface:\s*(#[0-9a-fA-F]{3,6})/);
    const colorText = extractCssColor(css, /--color-text:\s*(#[0-9a-fA-F]{3,6})/);
    const colorTextMuted = extractCssColor(css, /--color-text-muted:\s*(#[0-9a-fA-F]{3,6})/);
    const colorError = extractCssColor(css, /--color-error:\s*(#[0-9a-fA-F]{3,6})/);
    const colorErrorBg = extractCssColor(css, /--color-error-bg:\s*(#[0-9a-fA-F]{3,6})/);
    const colorWarningText = extractCssColor(css, /--color-warning-text:\s*(#[0-9a-fA-F]{3,6})/);
    const colorWarningBg = extractCssColor(css, /--color-warning-bg:\s*(#[0-9a-fA-F]{3,6})/);

    const statusAvailable = extractCssColor(css, /\.status-available[^{]*\{[^}]*color:\s*(#[0-9a-fA-F]{3,6})/);
    const statusPending = extractCssColor(css, /\.status-pending[^{]*\{[^}]*color:\s*(#[0-9a-fA-F]{3,6})/);
    const statusOnLoan = extractCssColor(css, /\.status-on_loan[^{]*\{[^}]*color:\s*(#[0-9a-fA-F]{3,6})/);
    const statusOverdue = extractCssColor(css, /\.status-overdue\s*\{[^}]*?(?<!-)color:\s*(#[0-9a-fA-F]{3,6})/);
    const statusOverdueBg = extractCssColor(css, /\.status-overdue\s*\{[^}]*background-color:\s*(#[0-9a-fA-F]{3,6})/);
    const statusReturned = extractCssColor(css, /\.status-returned[^{]*\{[^}]*color:\s*(#[0-9a-fA-F]{3,6})/);
    const alertSuccessFg = extractCssColor(css, /\.alert-success\s*\{[^}]*color:\s*(#[0-9a-fA-F]{3,6})/);
    const alertSuccessBg = extractCssColor(css, /\.alert-success\s*\{[^}]*background:\s*(#[0-9a-fA-F]{3,6})/);
    const navLink = extractCssColor(css, /\.nav-link\s*\{[^}]*color:\s*(#[0-9a-fA-F]{3,6})/);
    const roleBadge = extractCssColor(css, /\.user-role-badge\s*\{[^}]*color:\s*(#[0-9a-fA-F]{3,6})/);
    const btnDangerBg = extractCssColor(css, /\.btn-danger\s*\{[^}]*background-color:\s*(#[0-9a-fA-F]{3,6})/);

    const pairs: Array<{ name: string; fg: string; bg: string }> = [
      { name: "body text on surface", fg: colorText, bg: colorSurface },
      { name: "body text on page bg", fg: colorText, bg: colorBg },
      { name: "muted text on surface", fg: colorTextMuted, bg: colorSurface },
      { name: "muted text on page bg", fg: colorTextMuted, bg: colorBg },
      { name: "primary button text", fg: "#ffffff", bg: colorPrimary },
      { name: "primary button hover text", fg: "#ffffff", bg: colorPrimaryHover },
      { name: "danger button text", fg: "#ffffff", bg: btnDangerBg },
      { name: "navbar link on #0f172a", fg: navLink, bg: "#0f172a" },
      { name: "navbar role badge on #0f172a", fg: roleBadge, bg: "#0f172a" },
      { name: "error banner text", fg: colorError, bg: colorErrorBg },
      { name: "warning banner text", fg: colorWarningText, bg: colorWarningBg },
      { name: "success banner text", fg: alertSuccessFg, bg: alertSuccessBg },
      { name: "badge AVAILABLE/FULFILLED/ACTIVE on white", fg: statusAvailable, bg: colorSurface },
      { name: "badge PENDING/MAINTENANCE on white", fg: statusPending, bg: colorSurface },
      { name: "badge PENDING/MAINTENANCE on bg", fg: statusPending, bg: colorBg },
      { name: "badge ON_LOAN/REJECTED on white", fg: statusOnLoan, bg: colorSurface },
      { name: "badge OVERDUE on overdue bg", fg: statusOverdue, bg: statusOverdueBg },
      { name: "badge RETURNED/CANCELLED/RETIRED on white", fg: statusReturned, bg: colorSurface },
    ];

    for (const pair of pairs) {
      const ratio = contrastRatio(pair.fg, pair.bg);
      expect(
        ratio,
        `${pair.name} (${pair.fg} on ${pair.bg}) contrast ratio ${ratio.toFixed(2)}:1 must be >= 4.5:1`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  test("TEST-166: every visible form control has a visible label and every status badge renders text across domain screens", async ({
    page,
    request,
  }) => {
    const item = await createItem(request, "custodian1");
    await createRequest(request, "borrower1", item.id);

    // /login
    await page.goto("/login");
    await assertAllVisibleInputsHaveVisibleLabels(page, "/login");

    // Borrower screens: /items, /my
    await loginUi(page, "borrower1");
    await assertAllVisibleInputsHaveVisibleLabels(page, "/items (borrower)");
    await assertAllStatusBadgesHaveText(page, "/items (borrower)");

    await page.goto("/my");
    await expect(page.getByTestId("my-requests-page")).toBeVisible();
    await assertAllVisibleInputsHaveVisibleLabels(page, "/my");
    await assertAllStatusBadgesHaveText(page, "/my");

    // Custodian screens: /items, /manage/requests, /manage/loans, /manage/summary
    await page.click("[data-testid='logout-button']");
    await expect(page).toHaveURL(/\/login/);

    await loginUi(page, "custodian1");
    await assertAllVisibleInputsHaveVisibleLabels(page, "/items (custodian)");
    await assertAllStatusBadgesHaveText(page, "/items (custodian)");

    await page.goto("/manage/requests");
    await expect(page.getByTestId(`due-days-input-${item.assetTag}`)).toBeVisible();
    await assertAllVisibleInputsHaveVisibleLabels(page, "/manage/requests");
    await assertAllStatusBadgesHaveText(page, "/manage/requests");

    await page.goto("/manage/loans");
    await expect(page.getByTestId("manage-loans-page")).toBeVisible();
    await assertAllVisibleInputsHaveVisibleLabels(page, "/manage/loans");
    await assertAllStatusBadgesHaveText(page, "/manage/loans");

    await page.goto("/manage/summary");
    await expect(page.getByTestId("inventory-summary-page")).toBeVisible();
    await assertAllVisibleInputsHaveVisibleLabels(page, "/manage/summary");
    await assertAllStatusBadgesHaveText(page, "/manage/summary");
  });
});
