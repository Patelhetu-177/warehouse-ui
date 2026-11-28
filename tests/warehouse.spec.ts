import { expect, test, type Page } from "@playwright/test";

function getCreds(role: "ADMIN" | "AUDITOR" | "TECHNICIAN") {
  const username =
    process.env[`EVAL_${role}_USERNAME`] || `demo_${role.toLowerCase()}`;
  const password = process.env[`EVAL_${role}_PASSWORD`];
  if (!password) {
    throw new Error(
      `Missing EVAL_${role}_PASSWORD environment variable for Playwright E2E tests.`
    );
  }
  return { username, password };
}

async function loginAs(page: Page, role: "ADMIN" | "AUDITOR" | "TECHNICIAN") {
  const { username, password } = getCreds(role);
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Warehouse Floor Map" })).toBeVisible();
}

test.describe("Warehouse Management System E2E", () => {
  test("auditor views 5x5 map, shuttle status, and 7-day dashboard with read-only access", async ({
    page,
  }) => {
    await loginAs(page, "AUDITOR");

    // 5x5 grid: A1 is transfer point, B1 is occupied, A2 is free
    await expect(page.getByTestId("cell-A1")).toHaveAttribute("data-state", "transfer_point");
    await expect(page.getByTestId("cell-A1")).toContainText("TRANSFER");
    await expect(page.getByTestId("cell-B1")).toHaveAttribute("data-state", "occupied");
    await expect(page.getByTestId("cell-B1")).toContainText("OCCUPIED");

    // Auditor cannot see Load Pallet or User Admin
    await expect(page.getByRole("button", { name: "Load Pallet" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "User Admin" })).toHaveCount(0);

    // Inspect occupied location pallet details
    await page.getByTestId("cell-B1").click();
    await expect(page.getByText("Occupied Storage Location")).toBeVisible();
    await expect(page.getByRole("complementary").getByText("PLT-1001")).toBeVisible();

    // Shuttle status page
    await page.getByRole("link", { name: "Shuttle Status" }).click();
    await expect(page.getByTestId("shuttle-identifier")).toHaveText("SH-01");
    await expect(page.getByTestId("shuttle-battery")).toContainText("%");

    // Auditor dashboard
    await page.getByRole("link", { name: "Auditor Dashboard" }).click();
    await expect(page.getByTestId("auditor-occupied")).toBeVisible();
    await expect(page.getByTestId("auditor-free")).toBeVisible();
    await expect(page.getByText("7-Day Occupancy & Free Capacity")).toBeVisible();
  });

  test("technician loads and unloads pallet and second session sees update within 5s", async ({
    browser,
  }) => {
    const techContext = await browser.newContext();
    const auditorContext = await browser.newContext();
    const techPage = await techContext.newPage();
    const auditorPage = await auditorContext.newPage();

    try {
      await loginAs(techPage, "TECHNICIAN");
      await loginAs(auditorPage, "AUDITOR");

      // Technician cannot access Auditor Dashboard or User Admin
      await expect(techPage.getByRole("link", { name: "Auditor Dashboard" })).toHaveCount(0);
      await expect(techPage.getByRole("link", { name: "User Admin" })).toHaveCount(0);

      const suffix = Date.now().toString().slice(-6);
      const palletNumber = `PLT-E2E-${suffix}`;
      const barcode = `890E2E${suffix}`;

      // Ensure A3 is free before loading (or pick A3)
      await expect(techPage.getByTestId("cell-A3")).toHaveAttribute("data-state", "free");

      await techPage.getByRole("button", { name: "Load Pallet" }).click();
      await techPage.getByLabel("Pallet Number").fill(palletNumber);
      await techPage.getByLabel("Barcode").fill(barcode);
      await techPage.getByLabel("Item / Product Name").fill("E2E Test Sensor");
      await techPage.getByLabel("Quantity").fill("15");
      await techPage.getByLabel("Destination Location").selectOption("A3");
      await techPage.getByRole("button", { name: "Confirm Load" }).click();

      await expect(techPage.getByTestId("cell-A3")).toHaveAttribute("data-state", "occupied");

      // Second session (auditor) must reflect A3 occupied within 5 seconds via polling
      await expect(auditorPage.getByTestId("cell-A3")).toHaveAttribute(
        "data-state",
        "occupied",
        { timeout: 5000 }
      );

      // Technician unloads A3
      await techPage.getByTestId("cell-A3").click();
      await techPage.getByRole("button", { name: "Unload A3" }).click();
      await expect(techPage.getByTestId("cell-A3")).toHaveAttribute("data-state", "free");

      // Second session reflects A3 free within 5 seconds
      await expect(auditorPage.getByTestId("cell-A3")).toHaveAttribute("data-state", "free", {
        timeout: 5000,
      });
    } finally {
      await techContext.close();
      await auditorContext.close();
    }
  });

  test("admin creates user, updates role, resets password, and removes user", async ({ page }) => {
    await loginAs(page, "ADMIN");
    await page.getByRole("link", { name: "User Admin" }).click();

    const tempUsername = `e2e_user_${Date.now().toString().slice(-5)}`;

    await page.getByRole("button", { name: "Create User" }).click();
    await page.getByLabel("Username").fill(tempUsername);
    await page.getByLabel("Password (min 8 chars, no spaces)").fill("TempPass12345!");
    await page.getByRole("dialog").getByLabel("Role").selectOption("technician");
    await page.getByRole("dialog").getByRole("button", { name: "Create User" }).click();

    const userRow = page.getByTestId(`user-row-${tempUsername}`);
    await expect(userRow).toBeVisible();

    // Change role to auditor
    await userRow.getByLabel(`Role for ${tempUsername}`).selectOption("auditor");
    await expect(page.getByText(`Updated ${tempUsername} role to auditor.`)).toBeVisible();

    // Reset password
    await userRow.getByRole("button", { name: "Reset Password" }).click();
    await page.getByLabel("New Password (min 8 chars, no spaces)").fill("UpdatedPass12345!");
    await page.getByRole("button", { name: "Update Password" }).click();
    await expect(page.getByText(`Password updated for ${tempUsername}.`)).toBeVisible();

    // Remove user
    await userRow.getByRole("button", { name: "Remove" }).click();
    await expect(userRow).toHaveCount(0);
  });
});
