export interface PaymentRequirement {
  scheme: "exact";
  network: string;
  price: string;
  payTo: string;
  asset: "USDC";
  description: string;
}

export interface PaymentRequiredEnvelope {
  x402Version: 2;
  accepts: PaymentRequirement[];
}

export interface SettlementRequest {
  requestId: string;
  paymentSignature: string;
  requirement: PaymentRequirement;
  payloadDigest: string;
  resource: string;
}

export interface SettlementReceipt {
  status: "pending" | "settled" | "failed";
  requestId: string;
  settlementId?: string;
  transactionHash?: string;
  detail: string;
}
