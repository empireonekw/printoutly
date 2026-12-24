// v1 mailer: logs instead of sending. Swap the body for Resend, SES or SMTP later.
export async function sendMail({ to, subject, text }) {
  if (process.env.NODE_ENV !== "test") console.log(`[mail] to=${to} subject="${subject}"\n${text}`);
}
