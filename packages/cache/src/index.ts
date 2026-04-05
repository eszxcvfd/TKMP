export interface CachePort<TValue> {
  get(key: string): Promise<TValue | null>;
  set(key: string, value: TValue, ttlSeconds?: number): Promise<void>;
  delete(key: string): Promise<void>;
}
