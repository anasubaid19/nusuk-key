import { getContext } from "./db"
import type { Deps } from "./public-api"

export function getDeps(): Deps {
  return { ...getContext(), now: Date.now }
}
