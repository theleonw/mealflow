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
      toast.success("Tu cuenta y tus datos fueron eliminados.");
      await navigate({ to: "/", replace: true });
    } catch {
      toast.error("No pudimos eliminar tu cuenta. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-10 border-t border-border pt-6">
      <h2 className="section-title">Eliminar cuenta</h2>
      <p className="subtle mt-2 mb-4">
        Borra para siempre tu cuenta, tu plan, tu despensa, tus listas, tus registros y tus recetas.
        No se puede deshacer. Si tienes una suscripción, cancélala también en la tienda de tu
        teléfono.
      </p>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline" className="text-destructive" disabled={busy}>
            <Trash2 />
            Eliminar mi cuenta
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar tu cuenta para siempre?</AlertDialogTitle>
            <AlertDialogDescription>
              Borraremos tu cuenta y todos tus datos de MealFlow de inmediato. Esta acción no se
              puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                void confirm();
              }}
            >
              {busy ? <LoaderCircle className="animate-spin" /> : null}Sí, eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
