"use client"

import Script from "next/script"
import { useEffect } from "react"

export default function PlausibleAnalytics() {
  const enablePlausible = process.env.NEXT_PUBLIC_ENABLE_PLAUSIBLE === "true"

  useEffect(() => {
    if (enablePlausible && process.env.NODE_ENV !== "production") {
      console.log("[Plausible] analytics script loaded")
    }
  }, [enablePlausible])

  if (!enablePlausible) return null

  const domain =
    process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || "workanywhere.pro"
  const scriptUrl =
    process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_URL ||
    "https://analytics.ajiewibowo.com/js/script.file-downloads.hash.outbound-links.pageview-props.revenue.tagged-events.js"

  return (
    <>
      <Script defer data-domain={domain} src={scriptUrl} />
      <Script id="plausible-init" strategy="afterInteractive">
        {`
          window.plausible = window.plausible || function() {
            (window.plausible.q = window.plausible.q || []).push(arguments)
          }
        `}
      </Script>
    </>
  )
}

