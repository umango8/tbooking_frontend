"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MailCheck,
  MapPin,
  Phone,
  PlusCircle,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";
import { ConfirmedReservation } from "@/types/booking";
import {
  formatDateReadable,
  formatTimeShort,
  updateReservationApi,
} from "@/lib/api";
import { CelebrationBurst } from "./CelebrationBurst";

interface ConfirmationCardProps {
  booking: ConfirmedReservation;
  restaurantName?: string;
  supportPhone?: string;
  onUpdated: (updated: ConfirmedReservation) => void;
  onCancelled: () => void;
  onBookAnother: () => void;
}

const QUICK_CANCEL_REASONS = [
  "Change of plans",
  "Running late",
  "Booked wrong date or time",
  "Group size changed",
];

function getMealLabel(iso: string): "Breakfast" | "Lunch" | "Dinner" {
  const istTime = new Date(iso).toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const [h = 0, m = 0] = istTime.split(":").map(Number);
  const mins = h * 60 + m;
  if (mins < 11 * 60 + 30) return "Breakfast";
  if (mins < 18 * 60) return "Lunch";
  return "Dinner";
}

export function ConfirmationCard({
  booking,
  restaurantName = "DineIn60",
  supportPhone,
  onUpdated,
  onCancelled,
  onBookAnother,
}: ConfirmationCardProps) {
  const [updating, setUpdating] = useState(false);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [actionMsg, setActionMsg] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const refCode = booking.id.slice(-6).toUpperCase();
  const mealLabel = getMealLabel(booking.startTime);

  const handleExtend = async (extraMins: number) => {
    setUpdating(true);
    setActionMsg(null);
    try {
      const { reservation } = await updateReservationApi({
        reservationId: booking.id,
        extendMins: extraMins,
      });
      onUpdated(reservation);
      setActionMsg({
        type: "ok",
        text: `Extended by +${extraMins} minutes. New end time: ${formatTimeShort(
          reservation.endTime
        )}.`,
      });
    } catch (err: unknown) {
      setActionMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Cannot extend right now.",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      setActionMsg({
        type: "err",
        text: "Please enter a brief reason for cancelling your reservation.",
      });
      return;
    }
    setUpdating(true);
    setActionMsg(null);
    try {
      await updateReservationApi({
        reservationId: booking.id,
        status: "CANCELLED",
        cancelReason: cancelReason.trim(),
      });
      onCancelled();
    } catch (err: unknown) {
      setActionMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Could not cancel booking.",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleDownloadTicket = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Warm Ivory Ticket Background
    ctx.fillStyle = "#FAF9F6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top Deep Forest Green Banner
    ctx.fillStyle = "#174D3A";
    ctx.fillRect(0, 0, canvas.width, 150);

    // Muted Gold Accent Line
    ctx.fillStyle = "#C6A46C";
    ctx.fillRect(0, 150, canvas.width, 6);

    // Header Text
    ctx.fillStyle = "#FAF9F6";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText(restaurantName, 48, 72);

    ctx.fillStyle = "#C6A46C";
    ctx.font = "600 18px Inter, Arial, sans-serif";
    ctx.fillText("CONFIRMED TABLE RESERVATION TICKET", 48, 112);

    // Reference Pill
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(720, 48, 192, 54);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 22px monospace";
    ctx.fillText(`#${refCode}`, 755, 83);

    // Ticket Details
    const rows = [
      ["GUEST NAME", booking.customerName],
      [
        "DATE & SESSION",
        `${formatDateReadable(booking.startTime)} · ${mealLabel} · ${formatTimeShort(
          booking.startTime
        )} – ${formatTimeShort(booking.endTime)} (60 min)`,
      ],
      [
        "TABLE & PARTY",
        `${
          booking.table
            ? `Table ${booking.table.name} (${booking.table.capacity} Seats)`
            : "Assigned at reception"
        } · ${booking.partySize} ${booking.partySize === 1 ? "Guest" : "Guests"}`,
      ],
      [
        "CONTACT",
        `${booking.customerPhone}${
          booking.customerEmail ? ` · ${booking.customerEmail}` : ""
        }`,
      ],
    ];

    let y = 225;
    rows.forEach(([label, val]) => {
      ctx.fillStyle = "#777777";
      ctx.font = "600 14px Inter, Arial, sans-serif";
      ctx.fillText(label, 48, y);
      ctx.fillStyle = "#222522";
      ctx.font = "600 22px Inter, Arial, sans-serif";
      ctx.fillText(val, 48, y + 30);
      y += 74;
    });

    // Footer Note
    ctx.strokeStyle = "#E8E4DC";
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(48, 490);
    ctx.lineTo(912, 490);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = "#777777";
    ctx.font = "500 14px Inter, Arial, sans-serif";
    ctx.fillText(
      `Present this ticket upon arrival${
        supportPhone ? ` · Need help? Call ${supportPhone}` : ""
      }`,
      48,
      518
    );

    const link = document.createElement("a");
    link.download = `${restaurantName.replace(/\s+/g, "")}-Ticket-${refCode}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return (
    <>
      <CelebrationBurst />

      <section className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E8E4DC] bg-white shadow-md">
        {/* Ticket Header */}
        <div className="relative bg-[#174D3A] px-6 py-6 text-white sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 ring-2 ring-[#C6A46C]/60">
                <CheckCircle2 className="h-6 w-6 text-[#C6A46C]" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wider text-[#C6A46C] uppercase">
                  <Sparkles className="h-3 w-3" />
                  Booking Confirmed
                </span>
                <h2 className="font-serif text-2xl font-semibold text-white sm:text-3xl">
                  Your Table Is Reserved!
                </h2>
              </div>
            </div>

            <div className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-right">
              <p className="text-[10px] tracking-wider text-white/75 uppercase">
                Ticket Ref
              </p>
              <p className="font-mono text-sm font-bold tracking-wider text-white">
                #{refCode}
              </p>
            </div>
          </div>

          {/* Email Sent Confirmation Strip */}
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs text-[#FAF9F6]">
            <MailCheck className="h-4 w-4 shrink-0 text-[#C6A46C]" />
            <span>
              {booking.customerEmail
                ? `Confirmation & ticket sent to ${booking.customerEmail}`
                : "Your reservation is confirmed and saved."}
            </span>
          </div>
        </div>

        {/* Perforated Ticket Divider */}
        <div className="relative flex items-center">
          <div className="-ml-3 h-6 w-6 rounded-full border border-[#E8E4DC] bg-[#FAF9F6]" />
          <div className="flex-1 border-t-2 border-dashed border-[#E8E4DC]" />
          <div className="-mr-3 h-6 w-6 rounded-full border border-[#E8E4DC] bg-[#FAF9F6]" />
        </div>

        {/* Ticket Body */}
        <div className="px-6 py-5 sm:px-8">
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A46C]" />
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-[#777777] uppercase">
                  Restaurant & Table
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#222522]">
                  {restaurantName}
                </p>
                <p className="text-xs font-semibold text-[#174D3A]">
                  {booking.table
                    ? `Table ${booking.table.name} · ${booking.table.capacity} Seats`
                    : "Assigned on arrival"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A46C]" />
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-[#777777] uppercase">
                  Reservation Date
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#222522]">
                  {formatDateReadable(booking.startTime)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A46C]" />
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-[#777777] uppercase">
                  Time & Duration
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#222522] tabular-nums">
                  {formatTimeShort(booking.startTime)} –{" "}
                  {formatTimeShort(booking.endTime)}
                </p>
                <p className="text-[11px] text-[#777777]">
                  {mealLabel} · 60-minute dining slot
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A46C]" />
              <div>
                <p className="text-[10px] font-semibold tracking-wider text-[#777777] uppercase">
                  Guest & Contact
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#222522]">
                  {booking.customerName} · {booking.partySize}{" "}
                  {booking.partySize === 1 ? "Guest" : "Guests"}
                </p>
                <p className="text-[11px] text-[#777777] tabular-nums">
                  {booking.customerPhone}
                </p>
              </div>
            </div>

            {booking.specialRequests && (
              <div className="border-t border-[#E8E4DC] pt-3 sm:col-span-2">
                <p className="text-[10px] font-semibold tracking-wider text-[#777777] uppercase">
                  Special Requests
                </p>
                <p className="mt-0.5 text-xs text-[#222522]">
                  {booking.specialRequests}
                </p>
              </div>
            )}
          </div>

          {actionMsg && (
            <div
              className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
                actionMsg.type === "ok"
                  ? "border-[#26845B]/30 bg-[#26845B]/10 text-[#26845B]"
                  : "border-[#D65C5C]/30 bg-[#D65C5C]/10 text-[#D65C5C]"
              }`}
            >
              {actionMsg.text}
            </div>
          )}

          {/* Cancel Reason Inline Form */}
          {showCancelForm && (
            <form
              onSubmit={handleConfirmCancel}
              className="mt-4 space-y-3 rounded-xl border border-[#D65C5C]/30 bg-[#FEF9F9] p-4"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#D65C5C]">
                  Please share a reason for cancelling:
                </p>
                <button
                  type="button"
                  onClick={() => setShowCancelForm(false)}
                  className="text-xs font-medium text-[#777777] hover:text-[#222522]"
                >
                  Close
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_CANCEL_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setCancelReason(reason)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                      cancelReason === reason
                        ? "border-[#D65C5C] bg-[#D65C5C] text-white"
                        : "border-[#E8E4DC] bg-white text-[#222522] hover:border-[#D65C5C]"
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Write cancellation reason..."
                className="w-full rounded-xl border border-[#E8E4DC] bg-white px-3.5 py-2 text-xs text-[#222522] outline-none focus:border-[#D65C5C]"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCancelForm(false)}
                  className="rounded-lg border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs font-medium text-[#222522]"
                >
                  Keep Booking
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="rounded-lg bg-[#D65C5C] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {updating ? "Cancelling..." : "Confirm Cancellation"}
                </button>
              </div>
            </form>
          )}

          {/* Action Buttons */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E8E4DC] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={updating}
                onClick={() => handleExtend(15)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E8E4DC] bg-white px-3 py-2 text-xs font-medium text-[#222522] transition hover:border-[#174D3A] disabled:opacity-50"
              >
                <PlusCircle className="h-3.5 w-3.5 text-[#174D3A]" />
                +15 min
              </button>
              <button
                type="button"
                disabled={updating}
                onClick={() => handleExtend(30)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E8E4DC] bg-white px-3 py-2 text-xs font-medium text-[#222522] transition hover:border-[#174D3A] disabled:opacity-50"
              >
                <PlusCircle className="h-3.5 w-3.5 text-[#174D3A]" />
                +30 min
              </button>
              {!showCancelForm && (
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => setShowCancelForm(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D65C5C]/30 bg-[#D65C5C]/5 px-3 py-2 text-xs font-medium text-[#D65C5C] transition hover:bg-[#D65C5C]/10 disabled:opacity-50"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Cancel
                </button>
              )}
            </div>

            {supportPhone && (
              <a
                href={`tel:${supportPhone}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#174D3A] hover:underline"
              >
                <Phone className="h-3.5 w-3.5 text-[#C6A46C]" />
                {supportPhone}
              </a>
            )}
          </div>

          {/* Primary Ticket Download & Return CTA */}
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174D3A] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#113A2B]"
            >
              <Download className="h-4 w-4 text-[#C6A46C]" />
              Download Ticket
            </button>
            <button
              type="button"
              onClick={onBookAnother}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] px-4 py-3 text-xs font-semibold text-[#222522] transition hover:border-[#174D3A] hover:bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Return to {restaurantName}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
