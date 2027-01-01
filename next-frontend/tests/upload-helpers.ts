import { writeFile } from "node:fs/promises"
import type { Page, Route, TestInfo } from "@playwright/test"

import { expect } from "./fixtures"

export const MIB = 1024 * 1024

// 1x1 PNG, served as the thumbnail of a ready video.
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
)

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Expose-Headers": "ETag",
}

type Mode = "answer" | "hold" | "fail"

/** Stands in for object storage (TD-06). `/api/**` is never intercepted. */
export async function fakeStorage(page: Page, initial: Mode = "answer") {
  let mode = initial
  const held: Route[] = []
  const puts: string[] = []

  const answer = (route: Route) =>
    route.fulfill({ status: 200, headers: { ...CORS, ETag: '"etag"' } })

  await page.route("http://storage.test/**", async (route) => {
    const method = route.request().method()
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: CORS })
    if (method === "GET") {
      return route.fulfill({ status: 200, contentType: "image/png", body: PIXEL })
    }
    puts.push(route.request().url())
    if (mode === "hold") return void held.push(route)
    if (mode === "fail") return route.fulfill({ status: 500, headers: CORS })
    return answer(route)
  })

  return {
    puts,
    held,
    setMode: (next: Mode) => (mode = next),
    releaseOne: async () => {
      const route = held.shift()
      if (route) await answer(route)
    },
  }
}

export async function signIn(page: Page) {
  await page.goto("/login?returnTo=/upload")
  await page.getByLabel("Email address").fill("user@example.com")
  await page.getByLabel("Password", { exact: true }).fill("secret123")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page.getByRole("button", { name: "Select files" })).toBeVisible()
}

export async function createFile(testInfo: TestInfo, name: string, size: number) {
  const path = testInfo.outputPath(name)
  await writeFile(path, Buffer.alloc(size, 1))
  return path
}

export async function selectFile(page: Page, path: string) {
  const chooser = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: "Select files" }).click()
  await (await chooser).setFiles(path)
}
