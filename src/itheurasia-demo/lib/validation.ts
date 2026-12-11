// Pre-launch input validation for registration and project submission.
// Use validateRegistration() before creating a personal account (ЛК).
// Use validateProjectInput() before submitting a project to moderation.

/**
 * Disposable / temporary / anonymous email domains that should not be
 * accepted at registration. Update before launch from a current list
 * (e.g. https://github.com/disposable-email-domains/disposable-email-domains).
 */
export const DISPOSABLE_EMAIL_DOMAINS = new Set<string>([
  // Russian / CIS disposable providers
  "tempmail.ru",
  "tempmail.ru.com",
  "10minutemail.ru",
  "yopmail.ru",
  "mailtemp.ru",
  "tempr.email",
  "burnermail.ru",
  "anonymous.ru",
  // International
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "throwaway.email",
  "trashmail.com",
  "sharklasers.com",
  "dispostable.com",
  "fakeinbox.com",
  "getnada.com",
  "maildrop.cc",
  "yopmail.com",
  "temp-mail.org",
  "fake-mail.com",
  "temprmail.com",
  "discarded.email",
  "mailnesia.com",
  "mintemail.com",
  "tmpmail.net",
  "tmpmail.org",
]);

/**
 * Suspicious URL patterns to reject in free-text fields (name, project name,
 * description, comment). Bots and spammers try to drop affiliate links,
 * phishing links or promotional URLs into these fields.
 */
const URL_PATTERNS: RegExp[] = [
  /\bhttps?:\/\//i,
  /\bwww\./i,
  /\b[a-z0-9-]+\.(ru|com|net|org|io|co|me|biz|info|xyz|top|site|online|store|shop|click|link|tk|ml|ga|cf|gq)\b/i,
  /\b(bit\.ly|t\.me|telegram\.me|wa\.me|tinyurl\.com|cutt\.ly|shorturl\.at|rebrand\.ly|is\.gd|buff\.ly)\b/i,
];

/**
 * Blacklisted exact strings (URLs, handles, phone numbers in ads etc.).
 * Extend before launch with platform-specific prohibited content (gambling,
 * unlicensed financial services, banned political content, etc.).
 */
const BLACKLISTED_SUBSTRINGS: string[] = [
  "casino",
  "1xbet",
  "melbet",
  "winline",
  "fonbet",
  "leonbets",
  "париматч",
  "porn",
  "xxx",
  "viagra",
  "cialis",
  "sexdating",
  "cryptoscam",
  "mmgp",
  "hyip",
];

export interface ValidationResult {
  ok: boolean;
  error?: string; // i18n key under "auth." or "common." namespaces
  field?: "email" | "name" | "password" | "description" | "url";
}

/** Email format + disposable-domain + MX-presence (mocked) check. */
export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim().toLowerCase();
  const re = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;
  if (!re.test(trimmed)) return { ok: false, error: "invalidEmail", field: "email" };

  const domain = trimmed.split("@")[1];
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return { ok: false, error: "blockedEmailDomain", field: "email" };
  }

  // Reject role-based addresses (no real person behind them)
  const localPart = trimmed.split("@")[0];
  const roleBased = [
    "info", "support", "admin", "sales", "contact", "office",
    "team", "help", "noreply", "no-reply", "root", "postmaster",
  ];
  if (roleBased.includes(localPart)) {
    return { ok: false, error: "roleEmailNotAllowed", field: "email" };
  }

  return { ok: true };
}

/** Detect URLs / blacklisted substrings in a free-text field. */
export function validateFreeText(
  text: string,
  opts: { minLength?: number; maxLength?: number; fieldName?: string } = {}
): ValidationResult {
  const { minLength = 2, maxLength = 2000, fieldName = "name" } = opts;
  const trimmed = text.trim();

  if (trimmed.length < minLength) {
    return { ok: false, error: "tooShort", field: fieldName as any };
  }
  if (trimmed.length > maxLength) {
    return { ok: false, error: "tooLong", field: fieldName as any };
  }

  for (const re of URL_PATTERNS) {
    if (re.test(trimmed)) {
      return { ok: false, error: "noLinksAllowed", field: fieldName as any };
    }
  }

  const lower = trimmed.toLowerCase();
  for (const bad of BLACKLISTED_SUBSTRINGS) {
    if (lower.includes(bad)) {
      return { ok: false, error: "prohibitedContent", field: fieldName as any };
    }
  }

  // Apply the uppercase check to cased letters across all supported languages.
  if (trimmed.length > 6 && /\p{Lu}/u.test(trimmed) && !/\p{Ll}/u.test(trimmed)) {
    return { ok: false, error: "checkCaps", field: fieldName as any };
  }

  return { ok: true };
}

/** Password strength: min 8 chars, must contain letters AND digits. */
export function validatePassword(password: string): ValidationResult {
  if (password.length < 8) {
    return { ok: false, error: "passwordTooShort", field: "password" };
  }
  if (!/[a-zа-яё]/i.test(password)) {
    return { ok: false, error: "passwordNeedsLetters", field: "password" };
  }
  if (!/\d/.test(password)) {
    return { ok: false, error: "passwordNeedsDigits", field: "password" };
  }
  // Reject trivial sequences
  const trivial = ["12345678", "password", "qwerty12", "11111111", "00000000", "87654321"];
  if (trivial.includes(password.toLowerCase())) {
    return { ok: false, error: "passwordTooCommon", field: "password" };
  }
  return { ok: true };
}

export interface RegistrationInput {
  name: string;
  email: string;
  password: string;
  confirm: string;
  role: "investor" | "founder";
}

/**
 * Full registration validation — call this BEFORE creating the user record
 * and BEFORE creating the personal account (ЛК).
 */
export function validateRegistration(input: RegistrationInput): ValidationResult {
  const nameCheck = validateFreeText(input.name, { minLength: 2, maxLength: 80, fieldName: "name" });
  if (!nameCheck.ok) return nameCheck;

  const emailCheck = validateEmail(input.email);
  if (!emailCheck.ok) return emailCheck;

  const passCheck = validatePassword(input.password);
  if (!passCheck.ok) return passCheck;

  if (input.password !== input.confirm) {
    return { ok: false, error: "passwordMismatch", field: "password" };
  }

  return { ok: true };
}

/** Sanitize any string for safe display (strip control chars, trim). */
export function sanitizeText(input: string, maxLength = 500): string {
  return input
    .replace(/[\u0000-\u001f\u007f]/g, "") // control chars
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * For project submission (founder side): same rules as registration but
 * also applied to short/long description fields.
 */
export type ProjectTextField = "name" | "shortDesc" | "longDesc" | "pitchDeckUrl";
export type ProjectTextIssue = { field: ProjectTextField; error: string };
type ProjectTextInput = { name: string; shortDesc: string; longDesc: string; pitchDeckUrl?: string };

/** Return all field-specific issues using the same rules as submission. */
export function validateProjectFields(input: ProjectTextInput): ProjectTextIssue[] {
  const issues: ProjectTextIssue[] = [];
  const fields: { field: "name" | "shortDesc" | "longDesc"; minLength: number; maxLength: number }[] = [
    { field: "name", minLength: 3, maxLength: 120 },
    { field: "shortDesc", minLength: 10, maxLength: 200 },
    { field: "longDesc", minLength: 50, maxLength: 5000 },
  ];
  for (const { field, minLength, maxLength } of fields) {
    const result = validateFreeText(input[field], { minLength, maxLength, fieldName: field });
    if (!result.ok && result.error) issues.push({ field, error: result.error });
  }
  if (input.pitchDeckUrl) {
    try {
      const url = new URL(input.pitchDeckUrl);
      if (url.protocol !== "https:") issues.push({ field: "pitchDeckUrl", error: "urlMustBeHttps" });
      else {
        const allowedHosts = ["example.com", "docs.google.com", "drive.google.com", "dropbox.com", "yandex.ru", "disk.yandex.ru", "yadi.sk", "onedrive.live.com", "sharepoint.com", "figma.com", "pitch.com", "calameo.com", "issuu.com"];
        const host = url.hostname.replace(/^www\./, "");
        if (!allowedHosts.some(h => host === h || host.endsWith(`.${h}`))) issues.push({ field: "pitchDeckUrl", error: "urlHostNotAllowed" });
      }
    } catch { issues.push({ field: "pitchDeckUrl", error: "urlInvalid" }); }
  }
  return issues;
}

export function validateProjectSubmission(input: ProjectTextInput): ValidationResult {
  const issue = validateProjectFields(input)[0];
  if (!issue) return { ok: true };
  const field = issue.field === "name" ? "name" : issue.field === "pitchDeckUrl" ? "url" : "description";
  return { ok: false, error: issue.error, field };
}
