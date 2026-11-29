export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<{ id: string }>;
}

/** Resend first, Brevo as backup; "console" logs locally. Switching is an env setting. */
export function emailProvider(env: Record<string, string | undefined> = process.env): EmailProvider {
  const from = env.EMAIL_FROM ?? "Babna <bonjour@babna.tn>";
  switch (env.EMAIL_PROVIDER) {
    case "resend":
      return {
        async send(m) {
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ from, to: m.to, subject: m.subject, html: m.html, text: m.text }),
          });
          if (!res.ok) throw new Error(`Resend error ${res.status}`);
          return (await res.json()) as { id: string };
        },
      };
    case "brevo":
      return {
        async send(m) {
          const match = /^(.*)<(.+)>$/.exec(from);
          const res = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: { "api-key": env.BREVO_API_KEY ?? "", "Content-Type": "application/json" },
            body: JSON.stringify({
              sender: { name: match?.[1].trim() ?? "Babna", email: match?.[2] ?? from },
              to: [{ email: m.to }],
              subject: m.subject,
              htmlContent: m.html,
              textContent: m.text,
            }),
          });
          if (!res.ok) throw new Error(`Brevo error ${res.status}`);
          const body = (await res.json()) as { messageId: string };
          return { id: body.messageId };
        },
      };
    default:
      return {
        async send(m) {
          console.info("[email:console]", m.to, m.subject);
          return { id: `console-${Date.now()}` };
        },
      };
  }
}
