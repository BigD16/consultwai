import { zodResolver } from "@hookform/resolvers/zod"
import { motion, useReducedMotion, type Variants } from "framer-motion"
import {
  Activity,
  Bot,
  LockKeyhole,
  Radar,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import {
  createFileRoute,
  Link as RouterLink,
  redirect,
} from "@tanstack/react-router"
import { type CSSProperties, useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import type { Body_login_login_access_token as AccessToken } from "@/client"
import { AuthLayout } from "@/components/Common/AuthLayout"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { LoadingButton } from "@/components/ui/loading-button"
import { PasswordInput } from "@/components/ui/password-input"
import useAuth, { isLoggedIn } from "@/hooks/useAuth"
import { useIsMobile } from "@/hooks/useMobile"
import "./login.css"

const formSchema = z.object({
  username: z.email(),
  password: z
    .string()
    .min(1, { message: "Password is required" })
    .min(8, { message: "Password must be at least 8 characters" }),
}) satisfies z.ZodType<AccessToken>

type FormData = z.infer<typeof formSchema>

const panelVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 30,
    scale: 0.98,
    filter: "blur(10px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.08,
      delayChildren: 0.08,
    },
  },
}

const itemVariants: Variants = {
  hidden: {
    opacity: 0,
    y: 18,
    filter: "blur(8px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      duration: 0.7,
      ease: [0.22, 1, 0.36, 1],
    },
  },
}

export const Route = createFileRoute("/login")({
  component: Login,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({
        to: "/dashboard",
      })
    }
  },
  head: () => ({
    meta: [
      {
        title: "Log In - ConsultWAI",
      },
    ],
  }),
})

function Login() {
  const { loginMutation } = useAuth()
  const isMobile = useIsMobile()
  const prefersReducedMotion = useReducedMotion()
  const allowMotion = !prefersReducedMotion && !isMobile
  const [pointer, setPointer] = useState({ x: 0, y: 0, active: false })
  const [panelStyle, setPanelStyle] = useState({
    transform: "perspective(1400px) rotateX(0deg) rotateY(0deg) translateY(0px)",
  })

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      username: "",
      password: "",
    },
  })

  const statusMessages = useMemo(
    () => [
      "Verifying credentials…",
      "Validating session…",
      "Provisioning workspace…",
    ],
    [],
  )
  const [statusIndex, setStatusIndex] = useState(0)

  useEffect(() => {
    if (!loginMutation.isPending) return
    setStatusIndex(0)
    const id = window.setInterval(() => {
      setStatusIndex((idx) => (idx + 1) % statusMessages.length)
    }, 900)
    return () => window.clearInterval(id)
  }, [loginMutation.isPending, statusMessages.length])

  const onSubmit = (data: FormData) => {
    if (loginMutation.isPending) return
    loginMutation.mutate(data)
  }

  const inlineError = loginMutation.isError
    ? "Invalid email or password."
    : null

  const handlePanelMove = (event: React.MouseEvent<HTMLFormElement>) => {
    if (!allowMotion) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    const rotateY = ((x / rect.width) - 0.5) * 8
    const rotateX = (0.5 - (y / rect.height)) * 6

    setPanelStyle({
      transform: `perspective(1400px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`,
    })
  }

  const resetPanel = () => {
    setPanelStyle({
      transform: "perspective(1400px) rotateX(0deg) rotateY(0deg) translateY(0px)",
    })
  }

  return (
    <AuthLayout
      sideBackgroundClassName="login-side-bg"
      sideContent={<SidePanel />}
    >
      <div
        className="relative w-full"
        onPointerMove={
          allowMotion
            ? (event) =>
                setPointer({
                  x: event.clientX,
                  y: event.clientY,
                  active: true,
                })
            : undefined
        }
        onPointerLeave={() => setPointer((prev) => ({ ...prev, active: false }))}
        style={
          {
            "--login-cursor-x": `${pointer.x}px`,
            "--login-cursor-y": `${pointer.y}px`,
            "--login-cursor-opacity": pointer.active ? 1 : 0,
          } as CSSProperties
        }
      >
        <AnimatedBackground />
        <Form {...form}>
          <motion.form
            onSubmit={form.handleSubmit(onSubmit)}
            onMouseMove={handlePanelMove}
            onMouseLeave={resetPanel}
            className="login-card group relative flex flex-col gap-6 overflow-hidden rounded-[1.75rem] border border-border/70 bg-card/90 p-6 shadow-2xl backdrop-blur"
            initial={allowMotion ? "hidden" : false}
            animate={allowMotion ? "visible" : undefined}
            variants={panelVariants}
            style={allowMotion ? panelStyle : undefined}
          >
            <div className="login-card__ambient" aria-hidden />
            <div className="login-card__grid" aria-hidden />
            <div className="login-card__edge" aria-hidden />

            <motion.div
              className="flex flex-col items-center gap-2 text-center"
              variants={itemVariants}
            >
              <p className="login-eyebrow text-xs uppercase tracking-[0.35em] text-primary">
                ConsultWAI Access
              </p>
              <h1 className="text-3xl font-semibold tracking-[-0.04em]">
                Welcome back
              </h1>
              <p className="text-muted-foreground text-sm">
                Sign in to access your AI control room and manage client workflows with precision.
              </p>
            </motion.div>

            <motion.div className="login-status-bar" variants={itemVariants}>
              <span>
                <ShieldCheck />
                Secure auth
              </span>
              <span>
                <Activity />
                Live telemetry
              </span>
            </motion.div>

            <motion.div className="grid gap-4" variants={itemVariants}>
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem className="login-field">
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        data-testid="email-input"
                        placeholder="user@example.com"
                        type="email"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="login-helper" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="login-field">
                    <div className="flex items-center">
                      <FormLabel>Password</FormLabel>
                      <RouterLink
                        to="/recover-password"
                        className="ml-auto text-sm text-primary underline-offset-4 hover:underline"
                      >
                        Forgot your password?
                      </RouterLink>
                    </div>
                    <FormControl>
                      <PasswordInput
                        data-testid="password-input"
                        placeholder="Password"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="login-helper" />
                  </FormItem>
                )}
              />

              <LoadingButton
                type="submit"
                loading={loginMutation.isPending}
                className="login-button"
              >
                {loginMutation.isPending
                  ? statusMessages[statusIndex]
                  : "Log In"}
              </LoadingButton>
              {inlineError && (
                <motion.div
                  className="login-inline-error"
                  role="alert"
                  initial={allowMotion ? { opacity: 0, y: 8 } : false}
                  animate={allowMotion ? { opacity: 1, y: 0 } : undefined}
                  transition={allowMotion ? { duration: 0.3, ease: "easeOut" } : undefined}
                >
                  {inlineError}
                </motion.div>
              )}
            </motion.div>

            <motion.div
              className="login-invite-note text-center text-sm text-muted-foreground"
              variants={itemVariants}
            >
              Client access is by invitation only.
            </motion.div>
          </motion.form>
        </Form>
      </div>
    </AuthLayout>
  )
}

function AnimatedBackground() {
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const allowMotion = !prefersReducedMotion && !isMobile

  return (
    <div className="login-bg">
      <div className="login-bg__gradient" aria-hidden />
      <div className="login-bg__spotlight" aria-hidden />
      <div className="login-bg__grid" aria-hidden />
      <div className="login-bg__noise" aria-hidden />
      <motion.div
        className="login-bg__orb login-bg__orb--one"
        aria-hidden
        animate={
          allowMotion
            ? {
                x: [-18, 20, -10, -18],
                y: [-12, 16, 8, -12],
                scale: [1, 1.06, 0.98, 1],
              }
            : undefined
        }
        transition={
          allowMotion
            ? {
                duration: 18,
                repeat: Infinity,
                ease: "easeInOut",
              }
            : undefined
        }
      />
      <motion.div
        className="login-bg__orb login-bg__orb--two"
        aria-hidden
        animate={
          allowMotion
            ? {
                x: [16, -22, 12, 16],
                y: [12, -18, 10, 12],
                scale: [1.02, 0.96, 1.08, 1.02],
              }
            : undefined
        }
        transition={
          allowMotion
            ? {
                duration: 22,
                repeat: Infinity,
                ease: "easeInOut",
              }
            : undefined
        }
      />
      <motion.div
        className="login-bg__orb login-bg__orb--three"
        aria-hidden
        animate={
          allowMotion
            ? {
                x: [0, 24, -12, 0],
                y: [0, -18, 10, 0],
              }
            : undefined
        }
        transition={
          allowMotion
            ? {
                duration: 26,
                repeat: Infinity,
                ease: "easeInOut",
              }
            : undefined
        }
      />
      <div className="login-bg__scanline" aria-hidden />
    </div>
  )
}

function SidePanel() {
  const prefersReducedMotion = useReducedMotion()
  const isMobile = useIsMobile()
  const allowMotion = !prefersReducedMotion && !isMobile
  const chips = useMemo(
    () => [
      { label: "Encrypted auth", icon: ShieldCheck },
      { label: "AI supervision", icon: Bot },
      { label: "Adaptive telemetry", icon: Radar },
      { label: "Session integrity", icon: LockKeyhole },
    ],
    [],
  )
  const [chipIndex, setChipIndex] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setChipIndex((i) => (i + 1) % chips.length)
    }, 8000)
    return () => window.clearInterval(id)
  }, [chips.length])

  return (
    <motion.div
      className="space-y-6 text-left"
      initial={allowMotion ? { opacity: 0, x: -24, filter: "blur(12px)" } : false}
      animate={allowMotion ? { opacity: 1, x: 0, filter: "blur(0px)" } : undefined}
      transition={allowMotion ? { duration: 0.95, ease: [0.22, 1, 0.36, 1] } : undefined}
    >
      <div className="space-y-3">
        <div className="login-side-pill">
          <Sparkles />
          Client intelligence layer
        </div>
        <h2 className="text-3xl font-semibold leading-tight tracking-[-0.04em] md:text-5xl">
          Secure intelligence for ConsultWAI clients
        </h2>
        <p className="text-muted-foreground max-w-xl">
          Unified access to your AI ops console, security controls, and consulting tools. Built to feel precise, fast, and operational from the first session.
        </p>
      </div>
      <div className="grid gap-3 text-sm text-foreground/90">
        {chips.map((chip, idx) => {
          const Icon = chip.icon
          return (
            <motion.span
              key={chip.label}
              className={`login-chip ${chipIndex === idx ? "active" : ""}`}
              aria-hidden={chipIndex !== idx}
              initial={allowMotion ? { opacity: 0, y: 14 } : false}
              animate={allowMotion ? { opacity: chipIndex === idx ? 1 : 0.55, y: 0 } : undefined}
              transition={
                allowMotion
                  ? {
                      duration: 0.55,
                      delay: 0.15 + idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }
                  : undefined
              }
            >
              <Icon />
              {chip.label}
            </motion.span>
          )
        })}
      </div>
      <div className="login-side-note text-sm text-muted-foreground max-w-xl">
        Live telemetry keeps authentication routes monitored; adaptive hardening engages when anomalous patterns appear across sessions.
      </div>
    </motion.div>
  )
}
