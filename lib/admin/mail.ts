import "server-only";

/**
 * Sends the sign-in code through Resend. Without a sender on a verified domain (MAIL_FROM) Resend's test sender is
 * used, and that one delivers only to the address the Resend account was registered with.
 */
export async function sendLoginCode(email: string, code: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Local work without Resend: the code appears in the terminal. Never outside `next dev`.
    if (process.env.NODE_ENV === "development") return console.info(`[dev] Login code for ${email}: ${code}`);
    throw new Error("RESEND_API_KEY is not set");
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || "Bocharov Bureau <onboarding@resend.dev>",
      to: [email],
      subject: "Your sign-in code",
      text: `${code}\n\nEnter this code to sign in to the Bocharov Bureau admin. It works for 10 minutes.\nIf you didn't ask for it, ignore this e-mail.`,
    }),
  });
  if (!res.ok) throw new Error(`Resend answered ${res.status}`);
}
