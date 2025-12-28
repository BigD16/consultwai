import { zodResolver } from "@hookform/resolvers/zod"
import {
  createFileRoute,
  Link as RouterLink,
  redirect,
} from "@tanstack/react-router"
import { useEffect, useMemo, useState } from "react"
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
import "./login.css"

const formSchema = z.object({
  username: z.email(),
  password: z
    .string()
    .min(1, { message: "Password is required" })
    .min(8, { message: "Password must be at least 8 characters" }),
}) satisfies z.ZodType<AccessToken>

type FormData = z.infer<typeof formSchema>

export const Route = createFileRoute("/login")({
  component: Login,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({
        to: "/",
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
    ? "Authentication failed. No session was created."
    : null

  return (
    <AuthLayout
      sideBackgroundClassName="login-side-bg"
      sideContent={<SidePanel />}
    >
      <div className="relative w-full">
        <AnimatedBackground />
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="login-card group relative flex flex-col gap-6 overflow-hidden rounded-2xl border border-border/70 bg-card/90 p-6 shadow-2xl backdrop-blur"
          >
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-70" />
            <div className="flex flex-col items-center gap-2 text-center">
              <p className="text-xs uppercase tracking-[0.35em] text-primary">
                ConsultWAI Access
              </p>
              <h1 className="text-2xl font-semibold">Welcome back</h1>
              <p className="text-muted-foreground text-sm">
                Sign in to manage your AI ops workspace.
              </p>
            </div>

            <div className="grid gap-4">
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
                <div className="login-inline-error" role="alert">
                  {inlineError}
                </div>
              )}
            </div>

            <div className="text-center text-sm text-muted-foreground">
              Don&apos;t have an account yet?{" "}
              <RouterLink
                to="/signup"
                className="font-medium text-primary underline underline-offset-4"
              >
                Sign up
              </RouterLink>
            </div>
          </form>
        </Form>
      </div>
    </AuthLayout>
  )
}

function AnimatedBackground() {
  return (
    <div className="login-bg">
      <div className="login-bg__gradient" aria-hidden />
      <div className="login-bg__bloom" aria-hidden />
      <div className="login-bg__noise" aria-hidden />
    </div>
  )
}

function SidePanel() {
  const chips = useMemo(
    () => ["Encrypted auth", "Human-in-the-loop", "24/7 observability", "Tenant isolation"],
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
    <div className="space-y-6 text-left">
      <div className="space-y-3">
        <h2 className="text-3xl font-semibold leading-tight md:text-4xl">
          Secure intelligence for ConsultWAI clients
        </h2>
        <p className="text-muted-foreground max-w-xl">
          Unified access to your AI ops console, security controls, and consulting tools. Optimized for focus, speed, and trust.
        </p>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-foreground/90">
        {chips.map((chip, idx) => (
          <span
            key={chip}
            className={`login-chip ${chipIndex === idx ? "active" : ""}`}
            aria-hidden={chipIndex !== idx}
          >
            {chip}
          </span>
        ))}
      </div>
      <div className="text-sm text-muted-foreground max-w-xl">
        Live telemetry keeps auth routes monitored; adaptive hardening engages when anomalies appear.
      </div>
    </div>
  )
}
