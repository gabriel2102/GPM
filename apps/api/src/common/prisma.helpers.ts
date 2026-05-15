export function toNullableDecimal(value?: number | null) {
  return value == null ? null : value;
}
