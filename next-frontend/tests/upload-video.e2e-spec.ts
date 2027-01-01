import { expect, test } from "./fixtures"
import {
  createFile,
  fakeStorage,
  MIB,
  selectFile,
  signIn,
} from "./upload-helpers"

// 1 spec → 1 file with one describe. Source: specs/upload-video.plan.md
test.describe("upload-video", () => {
  test("1.1 upload-arquivo-invalido-nao-cria-rascunho", async ({ page }, testInfo) => {
    await signIn(page)
    const created: string[] = []
    page.on("request", (r) => {
      if (r.method() === "POST" && r.url().endsWith("/api/videos")) created.push(r.url())
    })

    await selectFile(page, await createFile(testInfo, "notes.txt", 10))
    await expect(page.getByRole("alert").filter({ hasText: "not supported" })).toBeVisible()

    await selectFile(page, await createFile(testInfo, "empty.mp4", 0))
    await expect(page.getByRole("alert").filter({ hasText: "empty" })).toBeVisible()

    expect(created).toHaveLength(0)
  })

  test("1.2 upload-arquivo-valido-cria-rascunho-e-envia", async ({ page }) => {
    const storage = await fakeStorage(page, "hold")
    await signIn(page)
    await expect(page.getByText("Drag and drop video files to upload")).toBeVisible()

    const created = page.waitForRequest(
      (r) => r.method() === "POST" && r.url().endsWith("/api/videos")
    )
    const dataTransfer = await page.evaluateHandle((size) => {
      const transfer = new DataTransfer()
      transfer.items.add(new File([new Uint8Array(size)], "ready-video-start.mp4"))
      return transfer
    }, 3 * MIB)
    await page
      .getByText("Drag and drop video files to upload")
      .dispatchEvent("drop", { dataTransfer })

    expect((await created).postDataJSON()).toEqual({
      filename: "ready-video-start.mp4",
      content_type: "video/mp4",
      size_bytes: 3 * MIB,
    })
    await expect(page.getByText("ready-video-start.mp4").first()).toBeVisible()
    await expect(page.getByText(/Uploading\.\.\. \d+%/)).toBeVisible()
    await expect.poll(() => storage.puts.length).toBe(3)
  })

  test("1.3 upload-retoma-envio-interrompido", async ({ page }, testInfo) => {
    const storage = await fakeStorage(page, "hold")
    await signIn(page)
    const path = await createFile(testInfo, "resume-video.mp4", 3 * MIB)
    page.on("dialog", (dialog) => dialog.accept())

    await selectFile(page, path)
    await expect.poll(() => storage.puts.length).toBeGreaterThan(0)
    await page.reload()

    await expect(page.getByText(/was interrupted\. Choose the same file/)).toBeVisible()
    await expect(page.getByRole("button", { name: "Discard" })).toBeVisible()

    storage.setMode("answer")
    storage.puts.length = 0
    const completed = page.waitForRequest((r) => r.url().endsWith("/upload/complete"))
    await selectFile(page, path)
    await completed

    // Part 1 is already stored; only 2 and 3 travel again.
    expect(storage.puts).toHaveLength(2)
  })

  test("1.4 upload-exige-login-e-volta", async ({ page }) => {
    await page.goto("/upload")
    await expect(page).toHaveURL(/\/login\?returnTo=(%2F|\/)upload/)

    await page.getByLabel("Email address").fill("user@example.com")
    await page.getByLabel("Password", { exact: true }).fill("secret123")
    await page.getByRole("button", { name: "Sign in" }).click()

    await expect(page).toHaveURL(/\/upload$/)
    await expect(page.getByRole("button", { name: "Select files" })).toBeVisible()
  })

  test("1.5 upload-selecao-pelo-teclado", async ({ page }) => {
    await signIn(page)
    const select = page.getByRole("button", { name: "Select files" })

    for (let i = 0; i < 20; i++) {
      await page.keyboard.press("Tab")
      if (await select.evaluate((el) => el === document.activeElement)) break
    }
    await expect(select).toBeFocused()

    const chooser = page.waitForEvent("filechooser")
    await page.keyboard.press("Enter")
    await chooser
  })
})
