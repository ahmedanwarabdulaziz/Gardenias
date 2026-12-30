import nodemailer from 'nodemailer';

/**
 * Sends a plain-text email through the clinic's Google Workspace mailbox.
 * Needs SMTP_PASSWORD (an app password for SMTP_USER) in the environment.
 */
export async function sendMail(options: { to: string; subject: string; text: string; replyTo?: string }) {
  const user = process.env.SMTP_USER?.trim() || 'care@gardenias-healthcare.net';
  // Google shows app passwords in groups of four; the spaces are not part of it.
  const pass = process.env.SMTP_PASSWORD?.replace(/\s/g, '');
  if (!pass) throw new Error('SMTP_PASSWORD is not set');

  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  await transport.sendMail({ from: { name: 'Gardenias website', address: user }, ...options });
}
