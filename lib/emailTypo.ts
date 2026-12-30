const TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.con': 'yahoo.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'icloud.con': 'icloud.com', 'iclod.com': 'icloud.com',
};

/** The address the person probably meant, or null if it looks fine. */
export function suggestEmail(email: string): string | null {
  const [name, domain, extra] = email.trim().split('@');
  const fixed = name && !extra ? TYPOS[domain?.toLowerCase() ?? ''] : undefined;
  return fixed ? `${name}@${fixed}` : null;
}
