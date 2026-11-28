import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Every table that holds rows owned by a user. None of them cascade from auth.users, so the
// rows are deleted here first; profiles does cascade when the auth user is removed.
const USER_TABLES = [
  "expenses",
  "grocery_items",
  "hydration_logs",
  "meal_entries",
  "nutrition_logs",
  "pantry_items",
  "saved_recipes",
  "preferences",
] as const;

/**
 * Permanently deletes the signed-in user's account and data. Apple (guideline 5.1.1(v)) and
 * Google Play require apps with account creation to offer this inside the app.
 */
export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      for (const table of USER_TABLES) {
        const { error } = await supabaseAdmin.from(table).delete().eq("user_id", context.userId);
        if (error) throw error;
      }
      const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
      if (error) throw error;
      return { ok: true as const, error: null };
    } catch (error) {
      console.error("deleteAccount failed", error);
      return {
        ok: false as const,
        error:
          "No pudimos eliminar tu cuenta. Inténtalo de nuevo o escríbenos para hacerlo por ti.",
      };
    }
  });
