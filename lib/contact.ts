export const SUBJECTS = ['Appointment', 'General Inquiry', 'Insurance', 'Feedback'];

export interface ContactMessage {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}

/** Checks what the browser sent. Returns null if it is not a usable message. */
export function parseContact(input: unknown): ContactMessage | null {
  const data = (input ?? {}) as Record<string, unknown>;
  const text = (key: string) => (typeof data[key] === 'string' ? (data[key] as string).trim() : '');
  // Single-line fields must not be able to add lines to the email's headers.
  const line = (key: string) => text(key).replace(/[\r\n]+/g, ' ');

  const contact = {
    name: line('name'),
    email: line('email'),
    phone: line('phone'),
    subject: line('subject'),
    message: text('message'),
  };
  const ok =
    contact.name.length > 0 && contact.name.length <= 100 &&
    contact.email.length <= 200 && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(contact.email) &&
    contact.phone.length <= 40 &&
    SUBJECTS.includes(contact.subject) &&
    contact.message.length > 0 && contact.message.length <= 5000;
  return ok ? contact : null;
}
