import { expect, test } from "./fixtures"
import {
  createFile,
  fakeStorage,
  MIB,
  selectFile,
  signIn,
} from "./upload-helpers"

// 1 spec → 1 file with one describe. Source: specs/upload-processing.plan.md
// Each scenario uses its own file name: the mock keeps state per public_id.
test.describe("upload-processing", () => {
  test("1.1 processamento-percentual-avanca-ate-pronto", async ({ page }, testInfo) => {
    const storage = await fakeStorage(page, "hold")
    await signIn(page)
    await selectFile(page, await createFile(testInfo, "ready-video.mp4", 3 * MIB))

    await expect(page.getByRole("progressbar")).toBeVisible()
    await expect(page.getByText(/Uploading\.\.\. \d+%/)).toBeVisible()
    await expect.poll(() => storage.held.length).toBe(3)
    for (let part = 0; part < 3; part++) await storage.releaseOne()

    await expect(page.getByText("Your video is being processed.")).toBeVisible()
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100")

    await expect(page.getByAltText("Thumbnail of ready-video.mp4")).toBeVisible()
    await expect(page.getByText("1:05")).toBeVisible()
    await expect(page.getByText("1080p HD")).toBeVisible()

    await page.getByRole("button", { name: "Upload another" }).click()
    await expect(page.getByRole("button", { name: "Select files" })).toBeVisible()
  })

  test("1.2 processamento-falha-mostra-motivo", async ({ page }, testInfo) => {
    await fakeStorage(page)
    await signIn(page)
    await selectFile(page, await createFile(testInfo, "failed-video.mp4", MIB))

    await expect(page.getByText(/Unreadable video stream/)).toBeVisible()
    await expect(page.getByRole("button", { name: "Upload another" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(0)
  })

  test("1.3 envio-falha-de-parte-e-tentar-de-novo", async ({ page }, testInfo) => {
    const storage = await fakeStorage(page, "fail")
    await signIn(page)
    await selectFile(page, await createFile(testInfo, "ready-video-retry.mp4", MIB))

    // 4 attempts with 1 s, 2 s and 4 s of backoff.
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible({
      timeout: 20_000,
    })
    await expect(page.getByRole("button", { name: "Cancel" })).toBeVisible()
    expect(storage.puts).toHaveLength(4)

    storage.setMode("answer")
    await page.getByRole("button", { name: "Retry" }).click()
    await expect(page.getByText("Upload complete")).toBeVisible()
  })

  test("1.4 envio-cancelar-com-confirmacao", async ({ page }, testInfo) => {
    await fakeStorage(page, "hold")
    await signIn(page)
    const dialogs: string[] = []
    page.on("dialog", (dialog) => {
      dialogs.push(dialog.message())
      void dialog.dismiss()
    })
    await selectFile(page, await createFile(testInfo, "ready-video-cancel.mp4", MIB))

    await page.getByRole("button", { name: "Cancel", exact: true }).click()
    const confirm = page.getByRole("button", { name: "Cancel upload" })
    await expect(confirm).toBeVisible()

    const deleted = page.waitForRequest(
      (r) =>
        r.method() === "DELETE" &&
        r.url().endsWith("/api/videos/ready-video-cancel/upload")
    )
    await confirm.click()
    await deleted

    await expect(page.getByRole("button", { name: "Select files" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Discard" })).toHaveCount(0)
    expect(dialogs).toHaveLength(0)
  })

  test("1.5 processamento-copiar-link", async ({ page, context }, testInfo) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await fakeStorage(page)
    await signIn(page)
    await selectFile(page, await createFile(testInfo, "ready-video-copy.mp4", MIB))

    await page.getByRole("button", { name: "Copy video link" }).click()
    await expect(page.getByText("Copied")).toBeVisible()
    await expect(page.getByText("Copied")).toBeHidden({ timeout: 5_000 })

    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(copied).toBe(`${new URL(page.url()).origin}/v/ready-video-copy`)
  })
})
