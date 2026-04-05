export interface Subscription {
  readonly consumerName: string;
  readonly eventType: string;
  readonly eventVersion: number;
  readonly active: boolean;
}
