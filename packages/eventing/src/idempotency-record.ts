export interface IdempotencyRecord {
  readonly consumerName: string;
  readonly messageId: string;
  readonly idempotencyKey: string;
  readonly processedAt: string;
  readonly status: "processed" | "failed";
}
