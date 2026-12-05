/**
 * Emails copied from Arabic text, phones or password managers often carry
 * invisible characters (direction marks, zero-width spaces, BOM, soft hyphen).
 * They can't be seen, but the browser's email check rejects them ("should not
 * contain the symbol ''") and the database would store them inside the address.
 */
const INVISIBLE = /[­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/** The email without invisible characters or surrounding spaces. */
export function cleanEmail(value) {
  return typeof value === "string" ? value.replace(INVISIBLE, "").trim() : "";
}

/**
 * onChange for an <input type="email">: removes invisible characters as they are
 * typed, pasted or autofilled, so the browser checks the clean address.
 */
export function stripInvisibleFromEmail(event) {
  const input = event.currentTarget;
  const cleaned = input.value.replace(INVISIBLE, "");
  if (cleaned !== input.value) input.value = cleaned;
}
