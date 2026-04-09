import { expect, test } from "@playwright/test"

test.use({ storageState: { cookies: [], origins: [] } })

test("Invite-only signup page explains the new flow", async ({ page }) => {
  await page.goto("/signup")

  await expect(
    page.getByRole("heading", { name: "Client access is invite only" }),
  ).toBeVisible()
  await expect(
    page.getByText("Accounts are activated from a secure invitation link"),
  ).toBeVisible()
})

test("Invite-only signup page links back to login", async ({ page }) => {
  await page.goto("/signup")

  const loginLink = page.getByRole("link", { name: "Back to login" })
  await expect(loginLink).toBeVisible()
  await loginLink.click()
  await expect(page).toHaveURL("/login")
})

test("Login page no longer shows public signup", async ({ page }) => {
  await page.goto("/login")

  await expect(
    page.getByText("Client access is by invitation only."),
  ).toBeVisible()
  await expect(page.getByRole("link", { name: "Sign up" })).toHaveCount(0)
})
