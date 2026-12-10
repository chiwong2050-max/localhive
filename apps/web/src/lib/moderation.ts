/**
 * Basic profanity filter for public text.
 * Hides rude words from public pages and flags them for admin review.
 */
const BANNED_WORDS = [
  'fuck',
  'shit',
  'cunt',
  'bitch',
  'bastard',
  'dick',
  'cock',
  'pussy',
  'whore',
  'slut',
  'wanker',
  'bollocks',
  'arsehole',
  'asshole',
  'nigger',
  'faggot',
  'retard',
  'twat',
  'prick',
  'bollock',
];

/** Replace banned words with asterisks, e.g. "f***". */
export function maskProfanity(text: string): string {
  let out = text;
  for (const w of BANNED_WORDS) {
    const re = new RegExp(`\\b${w}\\b`, 'gi');
    out = out.replace(re, (m) => m[0] + '*'.repeat(Math.max(1, m.length - 1)));
  }
  return out;
}

/** Returns true if the text contains any banned word. */
export function hasProfanity(text: string): boolean {
  const lower = text.toLowerCase();
  return BANNED_WORDS.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower));
}

/** Basic input validation helpers. */
export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateLength(text: string, max: number): boolean {
  return text.length <= max;
}

/** Strip HTML tags from user text before storing or showing it. */
export function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, '');
}
