import { useMutation, useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"

import {
  type Body_login_login_access_token as AccessToken,
  type UserPublic,
  UsersService,
} from "@/client"
import { authApi } from "@/features/auth/api"
import useCustomToast from "./useCustomToast"

const isLoggedIn = () => {
  return localStorage.getItem("access_token") !== null
}

const useAuth = () => {
  const navigate = useNavigate()
  const { showErrorToast } = useCustomToast()

  const { data: user } = useQuery<UserPublic | null, Error>({
    queryKey: ["currentUser"],
    queryFn: UsersService.readUserMe,
    enabled: isLoggedIn(),
  })

  const login = async (data: AccessToken) => {
    const response = await authApi.login({
      email: data.username,
      password: data.password,
    })
    localStorage.setItem("access_token", response.access_token)
    const currentUser = await UsersService.readUserMe()
    return currentUser
  }

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: (currentUser) => {
      navigate({ to: currentUser.account_type === "client" ? "/portal" : "/dashboard" })
    },
    onError: (error: Error) => showErrorToast(error.message),
  })

  const logout = () => {
    localStorage.removeItem("access_token")
    navigate({ to: "/login" })
  }

  return {
    loginMutation,
    logout,
    user,
  }
}

export { isLoggedIn }
export default useAuth
