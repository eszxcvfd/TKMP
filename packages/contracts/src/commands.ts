export interface CommandEnvelope<TPayload = unknown> {
  readonly name: string;
  readonly correlationId: string;
  readonly requestedAt: string;
  readonly payload: TPayload;
}
