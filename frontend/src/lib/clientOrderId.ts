/**
 * Client-generated order ID. Backend requires it (@NotBlank, @Size max 100).
 * UUID v4 is 36 chars — safely under the limit.
 * Fallback for older browsers without crypto.randomUUID.
 */
export function newClientOrderId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `c-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}