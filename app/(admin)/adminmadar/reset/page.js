import ResetPasswordForm from "@/components/admin/ResetPasswordForm";
import { memberForResetToken } from "@/lib/passwordReset";

export const metadata = {
  title: "كلمة مرور جديدة | مدار",
  // The link's token is in the address: never pass it on to other sites.
  referrer: "no-referrer",
};

/** Opened from the "forgot my password" email: /adminmadar/reset?token=… */
export default async function ResetPasswordPage({ searchParams }) {
  const { token } = await searchParams;
  const valid = Boolean(await memberForResetToken(token).catch(() => null));
  return <ResetPasswordForm token={valid ? token : ""} />;
}
