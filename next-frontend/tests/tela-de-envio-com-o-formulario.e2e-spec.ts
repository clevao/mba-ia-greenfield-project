import type { Page, TestInfo } from "@playwright/test"

import { expect, test } from "./fixtures"
import { createFile, fakeStorage, MIB, selectFile, signIn } from "./upload-helpers"

// 1 spec → 1 file with one describe. Source: specs/tela-de-envio-com-o-formulario.plan.md
test.describe("tela-de-envio-com-o-formulario", () => {
  const send = async (page: Page, testInfo: TestInfo, name: string) => {
    await selectFile(page, await createFile(testInfo, name, MIB))
    await expect(page.getByRole("heading", { name: "Details" })).toBeVisible()
  }

  const chooseMusic = async (page: Page) => {
    await page.getByRole("combobox", { name: "Category" }).click()
    await page.getByRole("option", { name: "Music" }).click()
  }

  const button = (page: Page, name: string) =>
    page.getByRole("button", { name, exact: true })

  test("1.1 formulario-aparece-sem-interromper-o-envio", async ({ page }, testInfo) => {
    const storage = await fakeStorage(page, "hold")
    await signIn(page)
    await selectFile(page, await createFile(testInfo, "processing-video-form.mp4", 3 * MIB))

    const progress = page.getByRole("progressbar")
    await expect(progress).toBeVisible()
    await expect(page.getByRole("heading", { name: "Details" })).toBeVisible()

    const title = page.getByRole("textbox", { name: "Title" })
    const description = page.getByRole("textbox", { name: "Description" })
    await title.fill("Typed while sending")
    await description.fill("Still here")

    const before = Number(await progress.getAttribute("aria-valuenow"))
    await expect.poll(() => storage.held.length).toBe(3)
    await storage.releaseOne()
    await expect
      .poll(async () => Number(await progress.getAttribute("aria-valuenow")))
      .toBeGreaterThan(before)

    await expect(title).toHaveValue("Typed while sending")
    await expect(description).toHaveValue("Still here")
  })

  test("1.2 salva-detalhes-e-visibilidade", async ({ page }, testInfo) => {
    await fakeStorage(page)
    await signIn(page)
    await send(page, testInfo, "draft-video-save.mp4")

    const title = page.getByRole("textbox", { name: "Title" })
    await expect(title).not.toHaveValue("")
    await title.fill("New title")
    await page.getByRole("textbox", { name: "Description" }).fill("New description")
    await chooseMusic(page)
    await page.getByRole("radio", { name: "Unlisted" }).click()

    const saved = page.waitForRequest(
      (r) => r.method() === "PATCH" && r.url().endsWith("/api/videos/draft-video-save")
    )
    await button(page, "Save Changes").click()

    expect((await saved).postDataJSON()).toMatchObject({
      title: "New title",
      description: "New description",
      category_id: expect.any(String),
      visibility: "unlisted",
    })
    await expect(page.getByText("Changes saved")).toBeVisible()
  })

  test("1.3 publish-indisponivel-com-motivo", async ({ page }, testInfo) => {
    await fakeStorage(page)
    await signIn(page)
    await send(page, testInfo, "processing-video-publish.mp4")

    await expect(button(page, "Publish")).toBeDisabled()
    await expect(page.getByText("Processing is not finished yet.")).toBeVisible()

    await page.goto("/upload")
    await send(page, testInfo, "draft-video-nocategory.mp4")

    await expect(button(page, "Publish")).toBeDisabled()
    await expect(page.getByText("To publish, choose a category.")).toBeVisible()
  })

  test("1.4 publica-e-despublica", async ({ page }, testInfo) => {
    await fakeStorage(page)
    await signIn(page)
    await send(page, testInfo, "draft-video-cycle.mp4")

    await chooseMusic(page)
    await button(page, "Publish").click()
    await expect(page.getByText("Video published")).toBeVisible()

    await button(page, "Unpublish").click()
    await expect(page.getByText("Video moved to draft")).toBeVisible()
    await expect(button(page, "Publish")).toBeVisible()
  })

  test("1.5 thumbnail-invalida-mantem-a-atual", async ({ page }, testInfo) => {
    await fakeStorage(page)
    await signIn(page)
    await send(page, testInfo, "draft-video-thumb.mp4")

    const current = page.getByRole("img", { name: "Current thumbnail" })
    await expect(current).toBeVisible()
    const src = await current.getAttribute("src")
    const puts: string[] = []
    page.on("request", (r) => {
      if (r.method() === "PUT" && r.url().endsWith("/thumbnail")) puts.push(r.url())
    })

    const chooser = page.waitForEvent("filechooser")
    await button(page, "Change Thumbnail").click()
    await (await chooser).setFiles(await createFile(testInfo, "notes.txt", 10))

    await expect(page.getByText(/JPEG, PNG or WebP/)).toBeVisible()
    await expect(current).toHaveAttribute("src", src!)
    expect(puts).toHaveLength(0)
  })
})
