import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { getInitials } from "@/utils"

type ProfileAvatarProps = {
  fullName?: string | null
  nickname?: string | null
  imageData?: string | null
  className?: string
  fallbackClassName?: string
}

export function ProfileAvatar({
  fullName,
  nickname,
  imageData,
  className,
  fallbackClassName,
}: ProfileAvatarProps) {
  const label = fullName || nickname || "Consultant"

  return (
    <Avatar className={className}>
      {imageData ? <AvatarImage src={imageData} alt={label} /> : null}
      <AvatarFallback className={fallbackClassName}>{getInitials(label)}</AvatarFallback>
    </Avatar>
  )
}
