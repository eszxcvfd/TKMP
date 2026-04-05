import type { EventEnvelope } from "./outbox-message.js";

export interface EventPublisher {
  publish(topic: string, event: EventEnvelope): Promise<void>;
}
