import { supabase } from "../lib/supabaseClient";

export function validatePasswordChange(currentPassword: string, newPassword: string, confirmation: string): string {
  if (!currentPassword) return "Please enter your current password.";
  if (newPassword.length < 8) return "Your new password must be at least 8 characters.";
  if (newPassword !== confirmation) return "The new passwords do not match.";
  return "";
}

export async function updatePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session) throw new Error("Please sign in to change your password.");
  if (session.user.id !== userId) throw new Error("The authenticated user changed.");

  const { data, error } = await supabase.auth.updateUser({
    current_password: currentPassword,
    password: newPassword,
  });
  if (error) throw error;
  if (data.user?.id !== userId) throw new Error("The authenticated user changed.");
}
