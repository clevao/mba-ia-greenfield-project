import type { Page } from "@playwright/test"

import { expect, test } from "./fixtures"
import { signIn } from "./upload-helpers"

// 1 spec → 1 file with one describe. Source: specs/configuracoes-do-canal.plan.md
test.describe("configuracoes-do-canal", () => {
  const handle = (page: Page) => page.getByRole("textbox", { name: "Channel handle" })
  const name = (page: Page) => page.getByRole("textbox", { name: "Display name" })
  const save = (page: Page) => page.getByRole("button", { name: "Save Changes" })

  const open = async (page: Page) => {
    await signIn(page)
    await page.goto("/settings/channel")
    await expect(handle(page)).toHaveValue("mock_channel")
  }

  const patches = (page: Page) => {
    const sent: string[] = []
    page.on("request", (r) => {
      if (r.method() === "PATCH") sent.push(r.url())
    })
    return sent
  }

  test("1.1 carrega-e-salva", async ({ page }) => {
    await open(page)
    const description = page.getByRole("textbox", { name: "Description" })
    await expect(name(page)).toHaveValue("Mock Channel")
    await expect(description).not.toHaveValue("")

    await name(page).fill("New name")
    await description.fill("New description")
    const saved = page.waitForRequest(
      (r) => r.method() === "PATCH" && r.url().endsWith("/api/channels/me")
    )
    await save(page).click()

    expect((await saved).postDataJSON()).toMatchObject({
      name: "New name",
      description: "New description",
    })
    await expect(page.getByText("Changes saved")).toBeVisible()
  })

  test("1.2 nickname-em-uso-mantem-o-digitado", async ({ page }) => {
    await open(page)
    await name(page).fill("Kept name")
    await handle(page).fill("taken_handle")
    await save(page).click()

    await expect(page.getByText("This handle is already taken")).toBeVisible()
    await expect(name(page)).toHaveValue("Kept name")
    await expect(handle(page)).toHaveValue("taken_handle")
  })

  test("1.3 formato-invalido-nao-e-enviado", async ({ page }) => {
    await open(page)
    const sent = patches(page)
    const rule = page.getByText("Use 1–50 lowercase letters, numbers or _")

    await handle(page).fill("Bad Handle")
    await save(page).click()
    await expect(rule).toBeVisible()

    await handle(page).fill("me")
    await save(page).click()
    await expect(rule).toBeVisible()
    expect(sent).toHaveLength(0)
  })
})
