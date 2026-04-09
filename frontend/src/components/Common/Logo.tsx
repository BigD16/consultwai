import { Link } from "@tanstack/react-router"

import { cn } from "@/lib/utils"

interface LogoProps {
  variant?: "full" | "icon" | "responsive"
  className?: string
  asLink?: boolean
  to?: string
}

export function Logo({
  variant = "full",
  className,
  asLink = true,
  to = "/",
}: LogoProps) {
  const wordmark = (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 text-primary",
        "font-black tracking-[-0.04em]",
        className,
      )}
    >
      <span className="text-lg sm:text-2xl">Consult</span>
      <span className="bg-gradient-to-r from-[#2bd2c8] via-[#5fe0ff] to-[#8b5cf6] bg-clip-text text-lg sm:text-2xl text-transparent">
        WAI
      </span>
    </div>
  )

  const content =
    variant === "responsive" ? (
      <>
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">{wordmark}</div>
        <div className="hidden group-data-[collapsible=icon]:block">{wordmark}</div>
      </>
    ) : (
      <div className="group inline-flex items-center gap-2">{wordmark}</div>
    )

  if (!asLink) {
    return content
  }

  return <Link to={to}>{content}</Link>
}
