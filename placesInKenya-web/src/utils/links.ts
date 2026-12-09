import { TourOperator } from '../types';

export const normalizePhoneToWhatsApp = (phone?: string): string | null => {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0') && digits.length >= 9) {
    digits = '254' + digits.slice(1);
  }
  return digits.length >= 9 ? digits : null;
};

export const getOperatorWhatsAppUrl = (
  operator: Pick<TourOperator, 'name' | 'phone' | 'whatsapp' | 'bookingLink'>,
  customMessage?: string
): string => {
  const message = customMessage || `Hi ${operator.name}, I'm interested in booking with you via PlacesInKenya!`;
  const encodedMsg = encodeURIComponent(message);

  let digits = normalizePhoneToWhatsApp(operator.whatsapp || operator.phone);

  if (!digits && operator.bookingLink) {
    const waMatch = operator.bookingLink.match(/(?:wa\.me\/|whatsapp\.com\/send\?phone=)(\d+)/i);
    if (waMatch?.[1]) {
      digits = waMatch[1];
    }
  }

  if (digits) {
    return `https://wa.me/${digits}?text=${encodedMsg}`;
  }

  return `https://wa.me/?text=${encodedMsg}`;
};

export const normalizeExternalUrl = (url?: string): string => {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
};
