import { readFileSync } from "node:fs"
import { createServer } from "node:http"
import type { AddressInfo } from "node:net"
import { join } from "node:path"
import { chromium, type Page } from "@playwright/test"

import { expect, test } from "./fixtures"

// Playwright's Chromium has no H.264 decoder, so the fake file is WebM.
const VIDEO = readFileSync(join(__dirname, "media", "tiny.webm"))

// 1x1 PNG, served as every thumbnail.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
)

/** Stands in for object storage. `/api/**` is never intercepted. */
async function fakeStorage(page: Page) {
  await page.route("http://storage.test/**", (route) => {
    const url = route.request().url()
    if (url.includes("unplayable-video/video")) {
      return route.fulfill({ status: 404 })
    }
    return url.endsWith("/video")
      ? route.fulfill({ status: 200, contentType: "video/webm", body: VIDEO })
      : route.fulfill({ status: 200, contentType: "image/png", body: PIXEL })
  })
}

async function open(page: Page, publicId: string) {
  await fakeStorage(page)
  return page.goto(`/v/${publicId}`)
}

/**
 * A click before hydration would not be heard. `networkidle` does not serve
 * here: with a video on the page it may never come.
 */
async function hydrated(page: Page) {
  await page.waitForFunction(() => {
    const element = document.querySelector("video")
    return (
      !!element &&
      Object.keys(element).some((key) => key.startsWith("__reactProps"))
    )
  })
}

const playButton = (page: Page) => page.locator("media-play-button")
const video = (page: Page) => page.locator("video")
const sidebar = (page: Page) =>
  page.getByRole("complementary", { name: "Suggested videos" })
const currentTime = (page: Page) =>
  video(page).evaluate((element: HTMLVideoElement) => element.currentTime)
const paused = (page: Page) =>
  video(page).evaluate((element: HTMLVideoElement) => element.paused)

async function play(page: Page) {
  await hydrated(page)
  await playButton(page).click()
  await expect.poll(() => currentTime(page)).toBeGreaterThan(0)
}

// 1 spec → 1 file with one describe. Source: specs/pagina-de-visualizacao-do-video.plan.md
test.describe("pagina-de-visualizacao-do-video", () => {
  test("1.1 visitante-assiste-video-publico", async ({ page }) => {
    await open(page, "watch-video")

    await expect(page).toHaveTitle(/Watch video/)
    await expect(page.getByRole("heading", { level: 1, name: "Watch video" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Mock Channel", exact: true })).toBeVisible()
    await expect(page.getByText(/1\.2K views • .+ (ago|now)/)).toBeVisible()
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible()
    await expect(page.locator('[data-slot="side-nav"]')).toHaveCount(0)
    await expect(sidebar(page).getByRole("link")).toHaveCount(3)
    const progress = await page.locator("media-time-range").boundingBox()
    expect(progress!.width).toBeGreaterThan(200)

    await play(page)
  })

  test("1.2 video-nao-listado-abre-pelo-link", async ({ page }) => {
    const response = await open(page, "unlisted-video")

    expect(response?.status()).toBe(200)
    await expect(page.getByRole("heading", { level: 1, name: "Unlisted video" })).toBeVisible()
    await expect(video(page)).toHaveAttribute("aria-label", "Unlisted video")
  })

  test("1.3 descricao-expande-e-recolhe", async ({ page }) => {
    await open(page, "watch-video")
    await hydrated(page)
    const text = page.locator('[data-slot="video-description"] p')
    const height = async () => (await text.boundingBox())!.height
    const collapsed = await height()

    await page.getByRole("button", { name: "Show more" }).click()
    await expect.poll(height).toBeGreaterThan(collapsed)

    await page.getByRole("button", { name: "Show less" }).click()
    await expect.poll(height).toBe(collapsed)

    await page.goto("/v/short-description")
    await expect(page.getByText("A short description")).toBeVisible()
    await expect(page.getByRole("button", { name: "Show more" })).toHaveCount(0)

    await page.goto("/v/no-description")
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await expect(page.locator('[data-slot="video-description"]')).toHaveCount(0)
  })

  test("1.4 navega-pela-sugestao-e-pelo-canal", async ({ page }) => {
    await open(page, "watch-video")
    await hydrated(page)

    await sidebar(page).getByRole("link").first().click()
    await expect(page).toHaveURL(/\/v\/suggested-video-1$/)
    await expect(page.getByRole("heading", { level: 1, name: "Suggested video 1" })).toBeVisible()

    await page.getByRole("article").getByRole("link", { name: "Mock Channel" }).click()
    await expect(page).toHaveURL(/\/c\/mock_channel$/)
  })

  test("1.5 baixa-o-arquivo", async ({ baseURL }) => {
    // The download follows a redirect, which `page.route` does not see: the
    // fake host is served by a real server instead.
    const server = createServer((request, response) => {
      if (request.url?.endsWith("/download")) {
        response.writeHead(200, {
          "Content-Type": "video/webm",
          "Content-Disposition": 'attachment; filename="video.webm"',
        })
        return response.end(VIDEO)
      }
      response.writeHead(404).end()
    })
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
    const { port } = server.address() as AddressInfo
    const browser = await chromium.launch({
      args: [`--host-resolver-rules=MAP storage.test 127.0.0.1:${port}`],
    })

    try {
      const page = await browser.newPage({ baseURL })
      await page.goto("/v/watch-video")

      const download = page.waitForEvent("download")
      await page.getByRole("link", { name: "Download" }).click()

      expect((await download).suggestedFilename()).toBe("video.webm")
      await expect(page).toHaveURL(/\/v\/watch-video$/)
    } finally {
      await browser.close()
      server.close()
    }
  })

  test("2.1 video-inexistente-responde-404", async ({ page }) => {
    const response = await open(page, "missing-video")

    expect(response?.status()).toBe(404)
    await expect(page.getByRole("heading", { name: "Video not found" })).toBeVisible()
  })

  test("2.2 falha-ao-carregar-mostra-try-again", async ({ page }) => {
    await open(page, "broken-video")

    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()
  })

  test("2.3 falha-na-reproducao", async ({ page }) => {
    await open(page, "unplayable-video")

    const alert = page.locator('[data-slot="video-player"]').getByRole("alert")
    await expect(alert).toContainText("This video can't be played. Reload the page.")
    await expect(alert.getByRole("button", { name: "Reload" })).toBeVisible()
  })

  test("3.1 primeiro-play-registra-uma-vez", async ({ page, context }) => {
    const views: Promise<number | undefined>[] = []
    page.on("request", (request) => {
      if (request.url().endsWith("/api/watch/watch-video/views")) {
        views.push(request.response().then((response) => response?.status()))
      }
    })
    await open(page, "watch-video")
    expect(views).toHaveLength(0)

    await play(page)
    await playButton(page).click()
    await expect.poll(() => paused(page)).toBe(true)
    await playButton(page).click()
    await expect.poll(() => paused(page)).toBe(false)

    expect(await Promise.all(views)).toEqual([204])
    const cookies = await context.cookies()
    expect(cookies.map((cookie) => cookie.name)).toContain("streamtube_viewer")
  })

  test("3.2 sem-sugestoes-ou-falha-nelas", async ({ page }) => {
    for (const publicId of ["no-suggestions", "broken-suggestions"]) {
      await open(page, publicId)

      await expect(sidebar(page)).toHaveText("")
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      await play(page)
    }
  })
})
