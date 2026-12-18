"use client";

import { useState } from "react";
import { Search, X } from "lucide-react";
import { ConfirmedReservation } from "@/types/booking";
import {
  formatDateReadable,
  formatTimeShort,
  lookupReservationsApi,
} from "@/lib/api";

interface MyBookingModalProps {
  isOpen: boolean;
  slug: string;
  onClose: () => void;
  onSelectBooking: (booking: ConfirmedReservation) => void;
}

export function MyBookingModal({
  isOpen,
  slug,
  onClose,
  onSelectBooking,
}: MyBookingModalProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ConfirmedReservation[] | null>(null);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 3) {
      setError("Enter at least 3 characters (Phone, Email, or Booking ID).");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { reservations } = await lookupReservationsApi(slug, query.trim());
      setResults(reservations);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not find booking.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#222522]/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E8E4DC] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#222522]">
              Find Your Reservation
            </h2>
            <p className="mt-0.5 text-xs text-[#777777]">
              Enter your phone number, email, or booking reference.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#777777] transition hover:bg-[#FAF9F6] hover:text-[#222522]"
            aria-label="Close reservation lookup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="mt-4 flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Phone, email, or #ID..."
            className="min-w-0 flex-1 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#222522] outline-none transition focus:border-[#174D3A] focus:bg-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D3A] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#113A2B] disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" />
            {loading ? "Searching..." : "Find"}
          </button>
        </form>

        {error && <p className="mt-2.5 text-xs font-medium text-[#D65C5C]">{error}</p>}

        {results && (
          <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto">
            {results.length === 0 ? (
              <p className="rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] py-6 text-center text-xs text-[#777777]">
                No reservations found for &ldquo;{query}&rdquo;.
              </p>
            ) : (
              results.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onSelectBooking(r);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-3.5 text-left transition hover:border-[#174D3A] hover:bg-white"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#222522]">
                      {r.customerName} · {r.partySize} Guests
                    </p>
                    <p className="mt-0.5 text-xs text-[#777777] tabular-nums">
                      {formatDateReadable(r.startTime)} · {formatTimeShort(r.startTime)} –{" "}
                      {formatTimeShort(r.endTime)}
                    </p>
                    {r.table && (
                      <p className="mt-0.5 text-[11px] font-medium text-[#174D3A]">
                        Table {r.table.name}
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      r.status === "CANCELLED"
                        ? "bg-[#D65C5C]/10 text-[#D65C5C]"
                        : r.status === "COMPLETED"
                          ? "bg-[#E8E4DC] text-[#777777]"
                          : "bg-[#26845B]/10 text-[#26845B]"
                    }`}
                  >
                    {r.status}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
