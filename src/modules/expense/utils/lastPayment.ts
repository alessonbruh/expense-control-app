import { PaymentMethod } from '../../../shared/enums/payment-method';

const STORAGE_KEY = 'lastPayment';

export interface LastPayment {
  paymentMethod: PaymentMethod;
  creditCardId: string | null;
}

const validMethods = new Set<string>(Object.values(PaymentMethod));

export function getLastPayment(): LastPayment | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!validMethods.has(value?.paymentMethod)) return null;
    return {
      paymentMethod: value.paymentMethod,
      creditCardId:
        typeof value.creditCardId === 'string' ? value.creditCardId : null,
    };
  } catch {
    return null;
  }
}

export function saveLastPayment(payment: LastPayment) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payment));
}
