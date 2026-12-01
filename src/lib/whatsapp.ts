export const WHATSAPP_NUMBER = '917827755835';

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppNotificationPayload {
  orderId?: string;
  orderNumber: string;
  customerName?: string;
  customerPhone?: string;
  eventType?: string;
  amount?: number;
  status?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  receiptNumber?: string;
  rejectionReason?: string;
  customMessage?: string;
  [key: string]: any;
}

export function formatWhatsAppMessage(payload: WhatsAppNotificationPayload): string {
  if (payload.customMessage) return payload.customMessage;
  const name = payload.customerName || 'Customer';
  const orderRef = payload.orderNumber ? `*#${payload.orderNumber}*` : 'your order';
  if (payload.eventType === 'PAYMENT_VERIFIED') {
    return `Hi ${name}, your payment for Printreve order ${orderRef} has been verified. Receipt: ${payload.receiptNumber || 'Issued'}.`;
  }
  if (payload.eventType === 'PAYMENT_REJECTED') {
    return `Hi ${name}, we could not verify the payment for Printreve order ${orderRef}. ${payload.rejectionReason ? `Note: ${payload.rejectionReason}` : 'Please contact our team.'}`;
  }
  if (payload.eventType === 'IN_PRODUCTION') {
    return `Hi ${name}, great news! Your custom order ${orderRef} has entered our Bengaluru DTF printing facility.`;
  }
  return `Hi ${name}, update regarding your Printreve order ${orderRef}${payload.status ? ` (${payload.status})` : ''}.`;
}

export function generateWhatsAppDirectUrl(phone: string, message: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  const target = digits.length >= 10 ? (digits.length === 10 ? `91${digits}` : digits) : WHATSAPP_NUMBER;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export async function dispatchWhatsAppNotification(payload: WhatsAppNotificationPayload): Promise<{ success: boolean }> {
  // Non-blocking notification helper (logs locally if WhatsApp Cloud API env is not configured)
  try {
    const msg = formatWhatsAppMessage(payload);
    if (process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && payload.customerPhone) {
      await fetch(`https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: payload.customerPhone.replace(/\D/g, ''),
          type: 'text',
          text: { body: msg },
        }),
      });
    }
    return { success: true };
  } catch {
    return { success: false };
  }
}
