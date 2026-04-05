export interface EventMetadata {
  readonly traceId: string;
  readonly correlationId: string;
  readonly causationId?: string;
  readonly tenantId?: string;
  readonly actorId?: string;
  readonly source: "api" | "worker" | "system";
}

export interface IntegrationEvent<TData = unknown> {
  readonly specversion: "1.0";
  readonly id: string;
  readonly type: string;
  readonly source: string;
  readonly subject?: string;
  readonly time: string;
  readonly datacontenttype: "application/json";
  readonly dataschema?: string;
  readonly data: TData;
  readonly traceid: string;
  readonly correlationid: string;
  readonly causationid?: string;
  readonly tenantid?: string;
}
