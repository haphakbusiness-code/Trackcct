export const COUNTRY_CODES = ['CD', 'KE', 'UG', 'RW'] as const;

export const COUNTRY_NAMES: Record<(typeof COUNTRY_CODES)[number], { fr: string; en: string }> = {
  CD: { fr: 'RD Congo', en: 'DR Congo' },
  KE: { fr: 'Kenya', en: 'Kenya' },
  UG: { fr: 'Ouganda', en: 'Uganda' },
  RW: { fr: 'Rwanda', en: 'Rwanda' },
};
