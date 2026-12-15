const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

export type CountryDialCode = {
  iso: string;
  dial: string;
  label: string;
  nationalPattern: RegExp;
  nationalMaxLength: number;
};

export const SUPPORTED_COUNTRY_CODES: CountryDialCode[] = [
  {
    iso: "IN",
    dial: "+91",
    label: "India (+91)",
    nationalPattern: INDIAN_MOBILE_REGEX,
    nationalMaxLength: 10,
  },
  {
    iso: "US",
    dial: "+1",
    label: "United States (+1)",
    nationalPattern: /^\d{10}$/,
    nationalMaxLength: 10,
  },
  {
    iso: "GB",
    dial: "+44",
    label: "United Kingdom (+44)",
    nationalPattern: /^\d{10}$/,
    nationalMaxLength: 10,
  },
  {
    iso: "AE",
    dial: "+971",
    label: "UAE (+971)",
    nationalPattern: /^\d{9}$/,
    nationalMaxLength: 9,
  },
];

export function getCountryByDial(dial: string): CountryDialCode | undefined {
  return SUPPORTED_COUNTRY_CODES.find((entry) => entry.dial === dial);
}

export function sanitizeNationalDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function toE164(
  countryDial: string,
  nationalDigits: string,
): { ok: true; e164: string } | { ok: false; message: string } {
  const country = getCountryByDial(countryDial);
  if (!country) {
    return { ok: false, message: "Select a valid country code." };
  }

  const national = sanitizeNationalDigits(nationalDigits);
  if (!national) {
    return { ok: false, message: "Enter your mobile number." };
  }

  if (!country.nationalPattern.test(national)) {
    return {
      ok: false,
      message: "Enter a valid mobile number for the selected country.",
    };
  }

  return { ok: true, e164: `${country.dial}${national}` };
}