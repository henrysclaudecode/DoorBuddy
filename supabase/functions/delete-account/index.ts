import { json, serve } from "../_shared/http.ts";

// Erases everything: knocks and drills cascade from the auth user.
serve(async ({ db, user }) => {
  await db.from("knocks").delete().eq("user_id", user.id);
  await db.from("drill_results").delete().eq("user_id", user.id);
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) throw error;
  return json({ deleted: true });
});
