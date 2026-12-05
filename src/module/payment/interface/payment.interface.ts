import type { Request } from 'express';
import { PaymentCallbackStatus } from '../enums/payment-callback-status.enum.js';

export interface AuthenticatedUser {
  id?: number;
  sub?: number;
  email?: string;
}

export interface PaymentRequest extends Request {
  user?: AuthenticatedUser;
}

export interface PaymentCallback {
  Authority: string;
  Status: PaymentCallbackStatus;
}

export interface PaymentGatewayResponse {
  paymentId: number;
  paymentCode: string;
  amount: string;
  currency: string;
  status: string;
  paymentUrl: string;
}

export interface PaymentVerifyResponse {
  success: boolean;
  paymentId?: number;
  bookingId?: number;
  refId?: number | null;
  bookingConfirmed?: boolean;
  message: string;
}
