import type { Page } from "@playwright/test"

import { expect, test } from "./fixtures"
import { fakeStorage, signIn } from "./upload-helpers"

// 1 spec → 1 file with one describe. Source: specs/painel-de-videos-do-canal.plan.md
test.describe("painel-de-videos-do-canal", () => {
  const rows = (page: Page) => page.locator('[data-slot="channel-video-row"]')

  const open = async (page: Page) => {
    await fakeStorage(page)
    await signIn(page)
    await page.goto("/my-videos")
    await expect(rows(page)).toHaveCount(20)
  }

  test("1.1 lista-videos-de-todos-os-status", async ({ page }) => {
    await open(page)

    await expect(page.getByText("24 videos", { exact: true })).toBeVisible()
    await expect(rows(page).nth(0)).toContainText("Video 24")
    await expect(rows(page).nth(1)).toContainText("Video 23")
    for (const status of ["Draft", "Processing", "Failed", "Published"]) {
      await expect(
        page.locator('[data-slot="video-status"]', { hasText: status }).first()
      ).toBeVisible()
    }
    await expect(rows(page).locator('[data-slot="thumbnail-placeholder"]')).toHaveCount(1)
  })

  test("1.2 troca-de-pagina", async ({ page }) => {
    await open(page)

    const requested = page.waitForRequest((r) =>
      r.url().includes("/api/channels/me/videos?page=2")
    )
    await page.getByRole("link", { name: "2", exact: true }).click()
    await requested
    await expect(rows(page)).toHaveCount(4)
  })

  test("1.3 canal-sem-videos", async ({ page }) => {
    await page.goto("/login?returnTo=/my-videos")
    await page.getByLabel("Email address").fill("empty@example.com")
    await page.getByLabel("Password", { exact: true }).fill("secret123")
    await page.getByRole("button", { name: "Sign in" }).click()

    await expect(page.getByText("No videos yet")).toBeVisible()
    await page.getByRole("main").getByRole("link", { name: "Upload video" }).last().click()
    await expect(page).toHaveURL(/\/upload$/)
  })

  test("1.4 abre-a-edicao-pela-linha", async ({ page }) => {
    await open(page)
    const edit = /\/videos\/published-video-24\/edit$/

    await page.getByRole("link", { name: "Video 24", exact: true }).click()
    await expect(page).toHaveURL(edit)
    await page.goBack()
    await page.getByRole("link", { name: "Edit Video 24" }).click()
    await expect(page).toHaveURL(edit)
  })
})
