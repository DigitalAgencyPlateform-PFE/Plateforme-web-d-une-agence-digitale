import sgMail from "@sendgrid/mail";

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

export async function sendMail(
  to: string,
  subject: string,
  html: string,
  attachments?: { filename: string; content: Buffer }[]
) {
  const msg: sgMail.MailDataRequired = {
    from: {
      email: process.env.FROM_EMAIL!,   // doit être vérifié sur SendGrid
      name: "Nova Digital",
    },
    to,
    subject,
    html,
    ...(attachments && attachments.length > 0 && {
      attachments: attachments.map((att) => ({
        filename: att.filename,
        content: att.content.toString("base64"),
        type: "application/pdf",
        disposition: "attachment",
      })),
    }),
  };

  try {
    await sgMail.send(msg);
    console.log(` Email envoyé à ${to}`);
  } catch (error: any) {
    console.error(" Erreur SendGrid:", error?.response?.body || error.message);
    throw new Error("Échec de l'envoi de l'email.");
  }
}