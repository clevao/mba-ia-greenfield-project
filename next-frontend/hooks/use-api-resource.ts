"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

import { loginPath } from "@/lib/auth/return-to"

export type ApiPath = `/api/${string}`

type State<T> = {
  path: ApiPath
  data: T | undefined
  errorCode: string | null
}

const empty = <T>(path: ApiPath): State<T> => ({
  path,
  data: undefined,
  errorCode: null,
})

async function errorCodeOf(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string }
    return body.error ?? "UNKNOWN"
  } catch {
    return "UNKNOWN"
  }
}

/** Loads a same-origin BFF resource for a signed-in screen (TD-01). */
function useApiResource<T>(path: ApiPath) {
  const router = useRouter()
  const pathname = usePathname()
  const [state, setState] = React.useState<State<T>>(() => empty(path))
  const [attempt, setAttempt] = React.useState(0)

  // Another resource: drop what was known about the previous one during render.
  if (state.path !== path) {
    setState(empty(path))
  }

  React.useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const response = await fetch(path, { signal: controller.signal })
        if (response.status === 401) {
          router.push(loginPath(pathname + window.location.search))
          return
        }
        if (!response.ok) {
          const errorCode = await errorCodeOf(response)
          if (!controller.signal.aborted) {
            setState((current) => ({ ...current, errorCode }))
          }
          return
        }
        const data = (await response.json()) as T
        if (!controller.signal.aborted) {
          setState({ path, data, errorCode: null })
        }
      } catch {
        if (!controller.signal.aborted) {
          setState((current) => ({ ...current, errorCode: "NETWORK_ERROR" }))
        }
      }
    }

    void load()

    return () => controller.abort()
  }, [path, attempt, router, pathname])

  /** Fetches again; data already on screen stays until the new one arrives. */
  const reload = React.useCallback(() => {
    setState((current) => ({ ...current, errorCode: null }))
    setAttempt((current) => current + 1)
  }, [])

  const current = state.path === path ? state : empty<T>(path)
  const status = current.errorCode
    ? ("error" as const)
    : current.data === undefined
      ? ("loading" as const)
      : ("ready" as const)

  return {
    status,
    data: current.data,
    errorCode: current.errorCode,
    reload,
  }
}

export { useApiResource }
