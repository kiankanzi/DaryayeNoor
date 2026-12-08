import type { OnlineMode, ServiceId } from '../data/types';

/**
 * Feature switches. The portal currently offers only:
 *   - online consultation requests (video), with "Dental consultation" and "Dental emergency"
 *   - the dental chart
 *   - treatment plans
 *   - the video consultation itself
 *   - chat with the dentist and the front desk, only around a consultation (until 24 hours after it)
 *
 * Everything else is still in the code. Turn a switch on to bring that feature back:
 * its menu entries, pages, links and staff tools reappear together.
 */
export const FEATURES = {
  /** AI assistant (patient page) and its knowledge base and escalations (staff). */
  assistant: false,
  /** X-rays and documents page (patient) and the Records tab (staff). Documents still open inside a consultation. */
  records: false,
  /** Care instructions after treatment. */
  care: false,
  /** Payments page, invoices and installments (patient), billing (staff). The consultation fee is still paid online. */
  payments: false,
  /** Forms and consent. */
  forms: false,
  /** Referrals between dentists. */
  referrals: false,
  /** Booking in-person visits and treatments online, and recall reminders. Patients book online consultations only. */
  inPersonBooking: false,
  /** Chat with the clinic at any time, and starting a new conversation. Off: chat exists only around a consultation. */
  openChat: false,
} as const;

export type Feature = keyof typeof FEATURES;
export const on = (f: Feature): boolean => FEATURES[f];

/** Kinds of online consultation offered. Phone and chat consultations are built; add them here to offer them again. */
export const CONSULT_MODES: OnlineMode[] = ['video'];

/** What a patient can book. Other services stay in the clinic's price list and in visit history. */
export const BOOKABLE_SERVICES: ServiceId[] = ['checkup', 'emergency'];

/** Emergency consultations are flagged urgent for the dentist and the admin. */
export const URGENT_SERVICES: ServiceId[] = ['emergency'];

/** Pages that belong to each switch, so links to a hidden page (from notifications, for example) are not shown. */
const ROUTES: [string, Feature][] = [
  ['/ai', 'assistant'], ['/admin/kb', 'assistant'],
  ['/records', 'records'],
  ['/care', 'care'],
  ['/payments', 'payments'], ['/admin/billing', 'payments'],
  ['/forms', 'forms'],
];

/** False when the link points into a hidden feature. */
export function linkOn(link?: string): boolean {
  if (!link) return true;
  const path = link.split(/[?#]/)[0];
  return !ROUTES.some(([r, f]) => (path === r || path.startsWith(r + '/')) && !on(f));
}
