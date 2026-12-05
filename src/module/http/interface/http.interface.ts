export interface ZarinpalUserMetadata {
  email?: string | null;
  mobile?: string | null;
}

export interface CreateZarinpalPaymentDto {
  amount: string;
  description: string;
  callbackUrl?: string;
  user?: ZarinpalUserMetadata;
}

export interface VerifyZarinpalPaymentDto {
  authority: string;
  amount: string;
}

export interface ZarinpalResponse<T> {
  data?: T;
  errors?: unknown;
}

export interface ZarinpalRequestResult {
  code: number;
  authority: string;
  message?: string;
}

export interface ZarinpalVerifyResult {
  code: number;
  ref_id?: number;
  message?: string;
  card_pan?: string;
  fee?: number;
  fee_type?: string;
}
