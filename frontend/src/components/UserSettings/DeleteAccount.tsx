import DeleteConfirmation from "./DeleteConfirmation"

const DeleteAccount = () => {
  return (
    <div className="max-w-md rounded-xl border border-destructive/40 bg-background/70 p-5">
      <div className="text-xs uppercase tracking-[0.18em] text-destructive">Danger zone</div>
      <p className="mt-1 text-sm text-muted-foreground">
        Permanently delete your account and all associated data.
      </p>
      <DeleteConfirmation />
    </div>
  )
}

export default DeleteAccount
