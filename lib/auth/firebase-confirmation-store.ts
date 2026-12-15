import type { ConfirmationResult } from "firebase/auth";

let pendingConfirmation: ConfirmationResult | null = null;
let pendingPhoneE164: string | null = null;

export function storeConfirmationResult(
  phoneE164: string,
  result: ConfirmationResult,
): void {
  pendingPhoneE164 = phoneE164;
  pendingConfirmation = result;
}

export function takeConfirmationResult(
  phoneE164: string,
): ConfirmationResult | null {
  if (
    pendingConfirmation &&
    pendingPhoneE164 === phoneE164
  ) {
    return pendingConfirmation;
  }
  return null;
}

export function peekConfirmationPhone(): string | null {
  return pendingPhoneE164;
}

export function clearConfirmationResult(): void {
  pendingConfirmation = null;
  pendingPhoneE164 = null;
}