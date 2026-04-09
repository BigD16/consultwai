import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Camera, Trash2 } from "lucide-react"
import { type ChangeEvent, useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { type UserUpdateMe, UsersService } from "@/client"
import { ProfileAvatar } from "@/components/Common/ProfileAvatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import useAuth from "@/hooks/useAuth"
import useCustomToast from "@/hooks/useCustomToast"
import { cn } from "@/lib/utils"
import { handleError } from "@/utils"

const formSchema = z.object({
  full_name: z.string().max(255).optional(),
  company_name: z.string().max(255).optional(),
  nickname: z.string().max(100).optional(),
  email: z.email({ message: "Invalid email address" }),
  phone_number: z.string().max(50).optional(),
  profile_image_data: z.string().nullable().optional(),
})

type FormData = z.infer<typeof formSchema>

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ""))
    reader.onerror = () => reject(new Error("Failed to read image file."))
    reader.readAsDataURL(file)
  })

const UserInformation = () => {
  const queryClient = useQueryClient()
  const { showSuccessToast, showErrorToast } = useCustomToast()
  const [editMode, setEditMode] = useState(false)
  const { user: currentUser } = useAuth()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    criteriaMode: "all",
    defaultValues: {
      full_name: currentUser?.full_name ?? "",
      company_name: currentUser?.company_name ?? "",
      nickname: currentUser?.nickname ?? "",
      email: currentUser?.email ?? "",
      phone_number: currentUser?.phone_number ?? "",
      profile_image_data: currentUser?.profile_image_data ?? null,
    },
  })

  useEffect(() => {
    form.reset({
      full_name: currentUser?.full_name ?? "",
      company_name: currentUser?.company_name ?? "",
      nickname: currentUser?.nickname ?? "",
      email: currentUser?.email ?? "",
      phone_number: currentUser?.phone_number ?? "",
      profile_image_data: currentUser?.profile_image_data ?? null,
    })
  }, [currentUser, form])

  const toggleEditMode = () => {
    setEditMode((value) => !value)
  }

  const mutation = useMutation({
    mutationFn: (data: UserUpdateMe) => UsersService.updateUserMe({ requestBody: data }),
    onSuccess: () => {
      showSuccessToast("Profile updated successfully")
      toggleEditMode()
    },
    onError: handleError.bind(showErrorToast),
    onSettled: () => {
      queryClient.invalidateQueries()
    },
  })

  const onSubmit = (data: FormData) => {
    const updateData: UserUpdateMe = {}

    if (data.full_name !== (currentUser?.full_name ?? "")) updateData.full_name = data.full_name || null
    if (data.company_name !== (currentUser?.company_name ?? "")) updateData.company_name = data.company_name || null
    if (data.nickname !== (currentUser?.nickname ?? "")) updateData.nickname = data.nickname || null
    if (data.email !== (currentUser?.email ?? "")) updateData.email = data.email
    if (data.phone_number !== (currentUser?.phone_number ?? "")) updateData.phone_number = data.phone_number || null
    if ((data.profile_image_data ?? null) !== (currentUser?.profile_image_data ?? null)) {
      updateData.profile_image_data = data.profile_image_data ?? null
    }

    mutation.mutate(updateData)
  }

  const onCancel = () => {
    form.reset({
      full_name: currentUser?.full_name ?? "",
      company_name: currentUser?.company_name ?? "",
      nickname: currentUser?.nickname ?? "",
      email: currentUser?.email ?? "",
      phone_number: currentUser?.phone_number ?? "",
      profile_image_data: currentUser?.profile_image_data ?? null,
    })
    toggleEditMode()
  }

  const handlePickImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      showErrorToast("Choose an image file.")
      event.target.value = ""
      return
    }
    if (file.size > 1_500_000) {
      showErrorToast("Profile pictures must be under 1.5 MB.")
      event.target.value = ""
      return
    }

    try {
      const image = await readFileAsDataUrl(file)
      form.setValue("profile_image_data", image, { shouldDirty: true })
    } catch (error) {
      console.error(error)
      showErrorToast("Could not load that image.")
    } finally {
      event.target.value = ""
    }
  }

  const profileImage = form.watch("profile_image_data")

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
      <Card className="border-border/70 bg-background/70 shadow-none">
        <CardContent className="grid gap-4 p-5">
          <div className="flex flex-col items-center gap-3 text-center">
            <ProfileAvatar
              fullName={form.watch("full_name")}
              nickname={form.watch("nickname")}
              imageData={profileImage}
              className="size-24 border border-border/70"
              fallbackClassName="bg-primary/10 text-primary text-xl"
            />
            <div className="grid gap-1">
              <div className="font-medium">{form.watch("full_name") || "Consultant profile"}</div>
              <div className="text-sm text-muted-foreground">
                {form.watch("company_name") || "Add your company details"}
              </div>
            </div>
          </div>

          {editMode ? (
            <div className="grid gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePickImage}
              />
              <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Camera className="size-4" />
                Change photo
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => form.setValue("profile_image_data", null, { shouldDirty: true })}
                disabled={!profileImage}
              >
                <Trash2 className="size-4" />
                Remove photo
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-border/70 bg-card/80 p-3 text-sm text-muted-foreground">
              This profile is shown on external proposal approval pages.
            </div>
          )}
        </CardContent>
      </Card>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <EditableField form={form} editMode={editMode} name="full_name" label="Full name" />
            <EditableField form={form} editMode={editMode} name="company_name" label="Company" />
            <EditableField form={form} editMode={editMode} name="nickname" label="Nickname" />
            <EditableField form={form} editMode={editMode} name="phone_number" label="Phone number" />
          </div>

          <EditableField form={form} editMode={editMode} name="email" label="Email" type="email" />

          <div className="flex gap-3">
            {editMode ? (
              <>
                <LoadingButton type="submit" loading={mutation.isPending} disabled={!form.formState.isDirty}>
                  Save
                </LoadingButton>
                <Button type="button" variant="outline" onClick={onCancel} disabled={mutation.isPending}>
                  Cancel
                </Button>
              </>
            ) : (
              <Button type="button" onClick={toggleEditMode}>
                Edit profile
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  )
}

function EditableField({
  form,
  editMode,
  name,
  label,
  type = "text",
}: {
  form: ReturnType<typeof useForm<FormData>>
  editMode: boolean
  name: keyof FormData
  label: string
  type?: string
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) =>
        editMode ? (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <FormControl>
              <Input type={type} {...field} value={(field.value as string | null | undefined) ?? ""} />
            </FormControl>
            <FormMessage />
          </FormItem>
        ) : (
          <FormItem>
            <FormLabel>{label}</FormLabel>
            <p className={cn("py-2 truncate max-w-sm", !field.value && "text-muted-foreground")}>
              {(field.value as string | null | undefined) || "N/A"}
            </p>
          </FormItem>
        )
      }
    />
  )
}

export default UserInformation
