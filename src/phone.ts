import { digitsOnly } from './validation';

// 970 / 972 country code, with or without 00, before a mobile number. Some people also
// keep the local 0 after the code (+970 059...).
const countryCodePattern = /^(?:00)?97[02]0?(?=5)/;

// Turns a number as written in a contact into the local 05xxxxxxxx form. Anything else
// comes back as bare digits, for the recipient validation to reject.
export function normalisePhone(raw: string): string {
  return digitsOnly(raw).replace(countryCodePattern, '0');
}
