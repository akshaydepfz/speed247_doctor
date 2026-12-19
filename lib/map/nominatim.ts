const USER_AGENT = "Speed24-7DoctorPortal/1.0 (doctor-registration)";

export type NominatimSearchResult = {
  lat: string;
  lon: string;
  display_name: string;
};

export type ResolvedClinicAddress = {
  city: string;
  addressLine: string;
};

export async function searchPlaces(
  query: string,
): Promise<NominatimSearchResult[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "6");
  url.searchParams.set("addressdetails", "1");

  const response = await fetch(url.toString(), {
    headers: { "Accept-Language": "en", "User-Agent": USER_AGENT },
  });
  if (!response.ok) return [];
  return (await response.json()) as NominatimSearchResult[];
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<ResolvedClinicAddress | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "json");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("addressdetails", "1");

  const response = await fetch(url.toString(), {
    headers: { "Accept-Language": "en", "User-Agent": USER_AGENT },
  });
  if (!response.ok) return null;

  const body = (await response.json()) as {
    display_name?: string;
    address?: {
      city?: string;
      town?: string;
      village?: string;
      state_district?: string;
      state?: string;
      suburb?: string;
      road?: string;
      neighbourhood?: string;
      postcode?: string;
    };
  };

  const addr = body.address ?? {};
  const city =
    addr.city ||
    addr.town ||
    addr.village ||
    addr.state_district ||
    addr.state ||
    "";
  const parts = [
    addr.road,
    addr.suburb,
    addr.neighbourhood,
    addr.postcode,
    addr.state,
  ].filter(Boolean);
  const addressLine = parts.length > 0 ? parts.join(", ") : body.display_name ?? "";

  if (!city && !addressLine) return null;
  return {
    city: city || "—",
    addressLine: addressLine || city,
  };
}