export type OutboxStatus = "pending" | "published" | "failed";

export interface EventEnvelope<TData = unknown> {
  readonly id: string;
  readonly type: string;
  readonly source: string;
  readonly time: string;
  readonly data: TData;
}

export interface OutboxMessage {
  readonly id: string;
  readonly aggregateId: string;
  readonly aggregateType: string;
  readonly topic: string;
  readonly eventType: string;
  readonly payload: EventEnvelope;
  readonly status: OutboxStatus;
  readonly retryCount: number;
  readonly occurredAt: string;
  readonly publishedAt?: string;
  readonly error?: string;
}
