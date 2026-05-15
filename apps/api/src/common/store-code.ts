export const STORE_CODES = [
  "lider",
  "jumbo",
  "tottus",
  "unimarc",
  "santa-isabel",
] as const;

export type StoreCode = (typeof STORE_CODES)[number];
