import { Link } from "@tanstack/react-router"

import { cn } from "@/lib/utils"

interface LogoProps {
  variant?: "full" | "icon" | "responsive"
  className?: string
  asLink?: boolean
}

export function Logo({
  variant = "full",
  className,
  asLink = true,
}: LogoProps) {
  const wordmark = (
    <div
      className={cn(
        "inline-flex items-center gap-1 text-foreground",
        "font-semibold tracking-tight",
        className,
      )}
    >
      <span className="text-base sm:text-lg">Consult</span>
      <span className="bg-gradient-to-r from-[#2bd2c8] via-[#5fe0ff] to-[#8b5cf6] bg-clip-text text-base sm:text-lg text-transparent">
        WAI
      </span>
    </div>
  )

  const mark = (
    <div
      className={cn(
        "size-9 rounded-2xl bg-gradient-to-br from-[#2bd2c8] via-[#5fe0ff] to-[#7c3aed] p-[2px] shadow-lg shadow-[#2bd2c824]",
        "transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105",
        className,
      )}
    >
      <div className="flex size-full items-center justify-center rounded-xl bg-background text-sm font-semibold text-foreground">
        CW
      </div>
    </div>
  )

  const content =
    variant === "responsive" ? (
      <>
        <div className="flex items-center gap-2 group-data-[collapsible=icon]:hidden">
          {mark}
          {wordmark}
        </div>
        <div className="hidden group-data-[collapsible=icon]:block">{mark}</div>
      </>
    ) : (
      <div className="group inline-flex items-center gap-2">
        {variant === "full" ? (
          <>
            {mark}
            {wordmark}
          </>
        ) : (
          mark
        )}
      </div>
    )

  if (!asLink) {
    return content
  }

  return <Link to="/">{content}</Link>
}
