export interface QueryEnvelope<TParams = Record<string, string>> {
  readonly name: string;
  readonly requestedAt: string;
  readonly params: TParams;
}
