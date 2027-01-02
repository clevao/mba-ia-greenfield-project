import { expect, test } from "./fixtures"
import { fakeStorage, signIn } from "./upload-helpers"

// 1 spec → 1 file with one describe. Source: specs/pagina-publica-do-canal.plan.md
test.describe("pagina-publica-do-canal", () => {
  test("1.1 visitante-ve-o-canal", async ({ page, request }) => {
    const html = await (await request.get("/c/mock_channel")).text()
    // React separates adjacent text nodes with comments.
    const text = html.replace(/<!-- -->/g, "")
    for (const expected of ["Mock Channel", "@mock_channel", "24 videos", "Videos about mocking"]) {
      expect(text).toContain(expected)
    }

    await fakeStorage(page)
    await page.goto("/c/mock_channel")

    await expect(page.locator('[data-slot="video-card"]').first()).toHaveAttribute(
      "href",
      "/v/published-video-24"
    )
    const header = page.locator('[data-slot="top-nav"]')
    await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible()
    await expect(header.getByRole("link", { name: "Upload video" })).toHaveCount(0)
    await expect(header.getByRole("button", { name: /Signed in as/ })).toHaveCount(0)
  })

  test("1.2 canal-inexistente", async ({ page }) => {
    const response = await page.goto("/c/missing_channel")

    expect(response?.status()).toBe(404)
    await expect(page.getByRole("heading", { name: "Channel not found" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/")
  })

  test("1.3 canal-sem-videos", async ({ page }) => {
    await page.goto("/c/empty_channel")

    await expect(page.getByRole("heading", { name: "Empty Channel" })).toBeVisible()
    await expect(page.getByText("This channel has no videos yet")).toBeVisible()
  })

  test("1.4 usuario-logado-ve-o-cabecalho-logado", async ({ page }) => {
    await fakeStorage(page)
    await signIn(page)
    await page.goto("/c/mock_channel")

    const header = page.locator('[data-slot="top-nav"]')
    await expect(header.getByRole("link", { name: "Upload video" })).toBeVisible()
    await expect(header.getByRole("button", { name: /Signed in as/ })).toBeVisible()
    await expect(header.getByRole("link", { name: "Sign in" })).toHaveCount(0)
  })
})
