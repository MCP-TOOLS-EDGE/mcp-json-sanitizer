import type { PaymentRequirement, SettlementReceipt, SettlementRequest } from "../../types/payment.js";
import type { SettlementClient } from "./facilitator-client.js";

export interface SettlementTicket {
  requestId: string;
  pendingReceipt: SettlementReceipt;
}

export class SettlementOrchestrator {
  constructor(private readonly client: SettlementClient) {}

  schedule(
    ctx: ExecutionContext,
    paymentSignature: string,
    requirement: PaymentRequirement,
    resource: string
  ): SettlementTicket {
    const requestId = crypto.randomUUID();
    const payloadDigest = this.hash(paymentSignature);

    const request: SettlementRequest = {
      requestId,
      paymentSignature,
      requirement,
      payloadDigest,
      resource
    };

    ctx.waitUntil(this.client.settle(request).catch((error) => console.error("Async settlement failed", error)));

    return {
      requestId,
      pendingReceipt: {
        status: "pending",
        requestId,
        detail: "Settlement scheduled in the background."
      }
    };
  }

  private hash(value: string): string {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
      hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }

    return hash.toString(16).padStart(8, "0");
  }
}
