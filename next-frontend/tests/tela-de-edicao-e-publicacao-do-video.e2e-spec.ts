import { expect, test } from "./fixtures"
import { fakeStorage, signIn } from "./upload-helpers"

// 1 spec → 1 file with one describe. Source: specs/tela-de-edicao-e-publicacao-do-video.plan.md
test.describe("tela-de-edicao-e-publicacao-do-video", () => {
  test("1.1 abre-com-os-dados-atuais", async ({ page }) => {
    await fakeStorage(page)
    await signIn(page)
    await page.goto("/videos/published-video-edit/edit")

    await expect(page.getByRole("textbox", { name: "Title" })).not.toHaveValue("")
    await expect(page.getByRole("textbox", { name: "Description" })).not.toHaveValue("")
    await expect(page.getByRole("combobox", { name: "Category" })).toContainText(/\w/)
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(1)
    await expect(page.getByRole("button", { name: "Unpublish" })).toBeVisible()
    await expect(page.getByText(/\/v\/published-video-edit/)).toBeVisible()
    await expect(page.getByText("Filename")).toHaveCount(0)
  })

  test("1.2 video-inexistente", async ({ page }) => {
    await signIn(page)
    await page.goto("/videos/missing-video-edit/edit")

    await expect(page.getByRole("heading", { name: "Video not found" })).toBeVisible()
    await page.getByRole("main").getByRole("link", { name: "Your videos" }).click()
    await expect(page).toHaveURL(/\/my-videos$/)
  })
})
