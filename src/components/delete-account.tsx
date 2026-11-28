import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { deleteAccount } from "@/lib/account.functions";
import { cancelAllReminders } from "@/lib/reminders";

import { t } from "@/lib/i18n";
/** In-app account deletion, required by the App Store and Google Play. */
export function DeleteAccount() {
  const remove = useServerFn(deleteAccount);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      const result = await remove();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      await cancelAllReminders().catch(() => undefined);
      try {
        for (const key of Object.keys(localStorage))
          if (key.startsWith("mealflow")) localStorage.removeItem(key);
      } catch {
        /* storage unavailable */
      }
      await supabase.auth.signOut({ scope: "local" });
      toast.success(t("Your account and your data were deleted."));
      await navigate({ to: "/", replace: true });
    } catch {
      toast.error(t("We could not delete your account. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-10 border-t border-border pt-6">
      <h2 className="section-title">{t("Delete account")}</h2>
      <p className="subtle mt-2 mb-4">
        {t(
          "Permanently deletes your account, plan, pantry, lists, logs and recipes. This cannot be undone. If you have a subscription, also cancel it in your phone's store.",
        )}
      </p>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="text-destructive" disabled={busy}>
            <Trash2 />
            {t("Delete my account")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("Delete your account forever?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                "We will delete your account and all your MealFlow data right away. This cannot be undone.",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirm();
              }}
            >
              {busy ? <LoaderCircle className="animate-spin" /> : null}
              {t("Yes, delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
