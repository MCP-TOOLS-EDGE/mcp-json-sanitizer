import type { Env } from "../types/env.js";
import type { PaymentRequiredEnvelope, PaymentRequirement, SettlementReceipt } from "../types/payment.js";
import { toBase64Json } from "../utils/base64.js";

export class PaymentRequirementsService {
  constructor(private readonly env: Env) {}

  buildRequirement(): PaymentRequirement {
    const payTo = this.env.PAYMENT_PAYTO;
    if (!payTo) {
      throw new Error("Missing required PAYMENT_PAYTO environment variable.");
    }

    return {
      scheme: "exact",
      network: this.env.PAYMENT_NETWORK ?? "eip155:8453",
      price: this.env.PAYMENT_PRICE_USDC ?? "0.02",
      payTo,
      asset: "USDC",
      description: "Access to MCP tool json_to_toon_compressor"
    };
  }

  buildEnvelope(): PaymentRequiredEnvelope {
    return {
      x402Version: 2,
      accepts: [this.buildRequirement()]
    };
  }

  encodeRequiredHeader(): string {
    return toBase64Json(this.buildEnvelope());
  }

  encodePendingReceipt(requestId: string): string {
    const receipt: SettlementReceipt = {
      status: "pending",
      requestId,
      detail: "Settlement accepted for asynchronous processing."
    };
    return toBase64Json(receipt);
  }
}
