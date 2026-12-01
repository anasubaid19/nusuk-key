import { createServerFn } from "@tanstack/react-start"
import { daysLeft } from "../lib/period"
import { getContext } from "./db"

export const getPublicConfig = createServerFn().handler(() => {
  const { config } = getContext()
  return {
    nusukOpenEnabled: config.nusukOpenEnabled,
    daysLeft: daysLeft(config.challengeEnd, Date.now()),
    siteOrigin: config.siteOrigin,
  }
})
