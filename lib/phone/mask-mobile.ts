/** Mask Indian mobile for display, e.g. +91 ••••••1234 */
export function maskIndianMobile(mobileE164: string): string {
  const digits = mobileE164.replace(/\D/g, "");
  if (digits.length < 4) {
    return "+91 ••••••••••";
  }
  const lastFour = digits.slice(-4);
  return `+91 ••••••${lastFour}`;
}