import axios, { type AxiosInstance } from "axios";
import { x402Client, wrapAxiosWithPayment } from "@x402/axios";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";
import type { Env } from "../../types/env.js";
import type { SettlementReceipt, SettlementRequest } from "../../types/payment.js";

export interface SettlementClient {
  settle(request: SettlementRequest): Promise<SettlementReceipt>;
}

export class FacilitatorClient implements SettlementClient {
  private readonly axiosClient: AxiosInstance;

  constructor(private readonly env: Env) {
    const account = privateKeyToAccount(this.requirePrivateKey());
    const client = new x402Client();
    client.register("eip155:*", new ExactEvmScheme(account));

    this.axiosClient = wrapAxiosWithPayment(
      axios.create({
        baseURL: this.env.SETTLEMENT_API_BASE_URL,
        timeout: 15_000
      }),
      client
    );
  }

  async settle(request: SettlementRequest): Promise<SettlementReceipt> {
    const response = await this.axiosClient.post(
      this.env.SETTLEMENT_PATH ?? "/settlements",
      request,
      {
        headers: {
          "content-type": "application/json"
        }
      }
    );

    return {
      status: "settled",
      requestId: request.requestId,
      settlementId: response.data?.settlementId,
      transactionHash: response.data?.transactionHash,
      detail: response.data?.detail ?? "Settlement completed by upstream facilitator."
    };
  }

  private requirePrivateKey(): `0x${string}` {
    const privateKey = this.env.EVM_PRIVATE_KEY;
    if (!privateKey) {
      throw new Error("Missing required secret EVM_PRIVATE_KEY.");
    }

    return privateKey as `0x${string}`;
  }
}

export class NoopSettlementClient implements SettlementClient {
  async settle(request: SettlementRequest): Promise<SettlementReceipt> {
    return {
      status: "pending",
      requestId: request.requestId,
      detail: "Settlement client not configured; execution kept in pending mode."
    };
  }
}

export function createSettlementClient(env: Env): SettlementClient {
  if (!env.SETTLEMENT_API_BASE_URL || !env.EVM_PRIVATE_KEY) {
    return new NoopSettlementClient();
  }

  return new FacilitatorClient(env);
}
