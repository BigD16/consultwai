import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery } from "@tanstack/react-query"
import { createFileRoute, Link as RouterLink, redirect, useNavigate } from "@tanstack/react-router"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { AuthLayout } from "@/components/Common/AuthLayout"
import { UsersService } from "@/client"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { authApi } from "@/features/auth/api"
import { isLoggedIn } from "@/hooks/useAuth"

const searchSchema = z.object({
  token: z.string().optional(),
})

const formSchema = z
  .object({
    full_name: z.string().trim().min(1, "Full name is required").max(255),
    new_password: z
      .string()
      .min(12, "Password must be at least 12 characters")
      .regex(/[a-z]/, "Include a lowercase letter")
      .regex(/[A-Z]/, "Include an uppercase letter")
      .regex(/[0-9]/, "Include a number")
      .regex(/[^A-Za-z0-9]/, "Include a special character"),
    confirm_password: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "The passwords don't match",
    path: ["confirm_password"],
  })

type FormData = z.infer<typeof formSchema>

export const Route = createFileRoute("/accept-invite")({
  component: AcceptInvitePage,
  validateSearch: searchSchema,
  beforeLoad: async () => {
    if (isLoggedIn()) {
      throw redirect({ to: "/dashboard" })
    }
  },
  head: () => ({
    meta: [
      {
        title: "Accept Invite - ConsultWAI",
      },
    ],
  }),
})

function AcceptInvitePage() {
  const navigate = useNavigate()
  const { token } = Route.useSearch()

  const inviteQuery = useQuery({
    queryKey: ["invite", token],
    queryFn: () => authApi.acceptInvite(token as string),
    enabled: Boolean(token),
    retry: false,
  })

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: {
      full_name: "",
      new_password: "",
      confirm_password: "",
    },
  })

  useEffect(() => {
    if (!inviteQuery.data?.full_name) return
    form.setValue("full_name", inviteQuery.data.full_name)
  }, [form, inviteQuery.data?.full_name])

  const setPasswordMutation = useMutation({
    mutationFn: (data: FormData) =>
      authApi.setPassword({
        token: token as string,
        full_name: data.full_name,
        new_password: data.new_password,
      }),
    onSuccess: (response) => {
      localStorage.setItem("access_token", response.access_token)
      UsersService.readUserMe().then((currentUser) => {
        navigate({ to: currentUser.account_type === "client" ? "/portal" : "/dashboard" })
      })
    },
  })

  const onSubmit = (data: FormData) => {
    if (!token || setPasswordMutation.isPending) return
    setPasswordMutation.mutate(data)
  }

  const invalidState = !token || inviteQuery.isError

  return (
    <AuthLayout>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">
            ConsultWAI Access
          </p>
          <h1 className="text-2xl font-semibold">Activate your account</h1>
          <p className="text-muted-foreground text-sm">
            Set your password to activate your invited client workspace.
          </p>
        </div>

        {inviteQuery.isLoading ? (
          <Alert>
            <AlertCircle />
            <AlertTitle>Validating invitation</AlertTitle>
            <AlertDescription>
              Checking your secure invite link.
            </AlertDescription>
          </Alert>
        ) : invalidState ? (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertTitle>Invite unavailable</AlertTitle>
            <AlertDescription>
              Invalid or expired invite. Request a new invitation from your ConsultWAI administrator.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <Alert>
              <CheckCircle2 />
              <AlertTitle>{inviteQuery.data?.email}</AlertTitle>
              <AlertDescription>
                {inviteQuery.data?.company_name
                  ? `Invited for ${inviteQuery.data.company_name}.`
                  : "Secure invitation verified."}
              </AlertDescription>
            </Alert>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <FormField
                  control={form.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Your name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="new_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <PasswordInput placeholder="Create password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="confirm_password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Password</FormLabel>
                      <FormControl>
                        <PasswordInput placeholder="Confirm password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {setPasswordMutation.isError && (
                  <Alert variant="destructive">
                    <AlertCircle />
                    <AlertTitle>Activation failed</AlertTitle>
                    <AlertDescription>
                      {setPasswordMutation.error.message}
                    </AlertDescription>
                  </Alert>
                )}

                <LoadingButton type="submit" loading={setPasswordMutation.isPending}>
                  Activate account
                </LoadingButton>
              </form>
            </Form>
          </>
        )}

        <div className="text-center text-sm text-muted-foreground">
          Already active?{" "}
          <RouterLink to="/login" className="font-medium text-primary underline underline-offset-4">
            Log in
          </RouterLink>
        </div>
      </div>
    </AuthLayout>
  )
}
