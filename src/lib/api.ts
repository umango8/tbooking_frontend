import {
  ConfirmedReservation,
  NextAvailableInfo,
  RestaurantInfo,
  SlotOption,
} from "@/types/booking";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data as T;
}

export function getLocalDateValue(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatTimeShort(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatDateReadable(isoOrStr: string): string {
  const d = isoOrStr.includes("T") ? new Date(isoOrStr) : new Date(`${isoOrStr}T12:00:00`);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function fetchAvailabilityApi(params: {
  slug: string;
  date: string;
  partySize: number;
  durationMins: number;
}) {
  const qs = new URLSearchParams({
    slug: params.slug,
    date: params.date,
    partySize: String(params.partySize),
    durationMins: String(params.durationMins),
  });
  return requestJson<{
    restaurant: RestaurantInfo;
    nextAvailableInfo: NextAvailableInfo | null;
    slots: SlotOption[];
  }>(`/api/availability?${qs.toString()}`);
}

export function sendEmailCodeApi(email: string) {
  return requestJson<{ ok: boolean; demoCode?: string }>("/api/email-otp/send", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function verifyEmailCodeApi(email: string, code: string) {
  return requestJson<{ verified: boolean; verificationId: string }>(
    "/api/email-otp/verify",
    {
      method: "POST",
      body: JSON.stringify({ email, code }),
    }
  );
}

export function createReservationApi(payload: {
  slug: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  specialRequests?: string;
  partySize: number;
  durationMins: number;
  startTime: string;
  tableId?: string;
  emailVerificationId?: string;
}) {
  return requestJson<{ reservation: ConfirmedReservation }>("/api/reservations", {
    method: "POST",
    body: JSON.stringify({ ...payload, isWalkIn: false }),
  });
}

export function updateReservationApi(payload: {
  reservationId: string;
  extendMins?: number;
  status?: "CANCELLED";
  cancelReason?: string;
}) {
  return requestJson<{ reservation: ConfirmedReservation }>("/api/reservations", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function lookupReservationsApi(slug: string, query: string) {
  const qs = new URLSearchParams({ slug, query });
  return requestJson<{ reservations: ConfirmedReservation[] }>(
    `/api/reservations/lookup?${qs.toString()}`
  );
}
