import { Appearance } from "@/components/Common/Appearance"
import { Logo } from "@/components/Common/Logo"
import { Footer } from "./Footer"

interface AuthLayoutProps {
  children: React.ReactNode
  sideContent?: React.ReactNode
  sideBackgroundClassName?: string
}

export function AuthLayout({
  children,
  sideContent,
  sideBackgroundClassName,
}: AuthLayoutProps) {
  return (
    <div className="grid min-h-svh bg-[radial-gradient(circle_at_10%_20%,rgba(255,255,255,0.08),transparent_25%),radial-gradient(circle_at_90%_0%,rgba(0,0,0,0.15),transparent_20%),linear-gradient(135deg,#0c0d12_0%,#11131a_50%,#0b0d12_100%)] lg:grid-cols-2">
      <div
        className={`relative hidden overflow-hidden lg:flex lg:items-center lg:justify-center ${sideBackgroundClassName ?? ""}`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#0e0f15] via-[#101218] to-[#08090d]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.1),transparent_35%),radial-gradient(circle_at_80%_40%,rgba(0,0,0,0.25),transparent_35%)]" />
        <div className="relative z-10 flex max-w-xl flex-col gap-6 px-10 py-16 text-left text-foreground">
          <Logo variant="full" className="text-xl" asLink={false} />
          {sideContent ?? (
            <>
              <div className="space-y-4">
                <h2 className="text-3xl font-semibold leading-tight text-foreground md:text-4xl">
                  Secure intelligence for ConsultWAI clients
                </h2>
                <p className="text-muted-foreground max-w-lg">
                  Unified access to your AI ops console, security controls, and consulting tools.
                  Optimized for focus, speed, and trust.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-foreground/80">
                <span className="rounded-full bg-white/10 px-3 py-1 backdrop-blur">
                  Encrypted auth
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 backdrop-blur">
                  24/7 observability
                </span>
              </div>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-end">
          <Appearance />
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm rounded-2xl border border-border/70 bg-card/80 p-6 shadow-xl shadow-[#0b1227]/30 backdrop-blur">
            {children}
          </div>
        </div>
        <Footer />
      </div>
    </div>
  )
}
