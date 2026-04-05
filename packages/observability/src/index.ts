export interface CorrelationContext {
  readonly traceId: string;
  readonly correlationId: string;
  readonly causationId?: string;
}

export const createCorrelationContext = (traceId: string, correlationId: string): CorrelationContext => ({
  traceId,
  correlationId,
});
