export abstract class ValueObject<TValue> {
  protected constructor(public readonly value: TValue) {}

  equals(other: ValueObject<TValue>): boolean {
    return JSON.stringify(this.value) === JSON.stringify(other.value);
  }
}
