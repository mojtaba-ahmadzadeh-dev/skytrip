export enum PaymentAttemptStatus {
  PENDING = 'pending',
  REDIRECTED = 'redirected',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  EXPIRED = 'expired',
}

export enum PaymentGateway {
  ZARINPAL = 'zarinpal',
  IDPAY = 'idpay',
  MELLAT = 'mellat',
}
