export interface TransactionContext {
  readonly id: string;
}

export interface UnitOfWork {
  execute<T>(work: (context: TransactionContext) => Promise<T>): Promise<T>;
}

export const tableNames = {
  outboxMessages: "outbox_messages",
  inboxMessages: "inbox_messages",
  idempotencyRecords: "idempotency_records",
} as const;
