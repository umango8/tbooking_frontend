"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import {
  ConfirmedReservation,
  MealType,
  NextAvailableInfo,
  RestaurantInfo,
  SlotOption,
} from "@/types/booking";
import {
  createReservationApi,
  fetchAvailabilityApi,
  formatDateReadable,
  getLocalDateValue,
  sendEmailCodeApi,
  verifyEmailCodeApi,
} from "@/lib/api";
import { ConfirmationCard } from "./ConfirmationCard";
import { CalendarPicker } from "./CalendarPicker";
import { MyBookingModal } from "./MyBookingModal";
import { TableAvailabilityGrid } from "./TableAvailabilityGrid";

const BOOKING_DURATION_MINS = 60;

function getDefaultMealForNow(): MealType {
  const istTime = new Date().toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const [h = 0, m = 0] = istTime.split(":").map(Number);
  const mins = h * 60 + m;
  if (mins < 11 * 60 + 30) return "BREAKFAST";
  if (mins < 17 * 60 + 30) return "LUNCH";
  return "DINNER";
}

export function BookingPortal({ slug }: { slug: string }) {
  const storageKey = `booking_active_${slug}`;

  // Step state (1 = Time & Table, 2 = Guest Details) for zero-scroll layout
  const [step, setStep] = useState<1 | 2>(1);

  // Reservation search controls
  const [dateStr, setDateStr] = useState(() => getLocalDateValue(0));
  const [selectedMeal, setSelectedMeal] = useState<MealType>(() => getDefaultMealForNow());
  const [partySize, setPartySize] = useState(2);

  // Availability data
  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [nextAvailableInfo, setNextAvailableInfo] = useState<NextAvailableInfo | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<SlotOption | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string>("");

  // Customer details
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");

  // Email verification (10-min code + Resend)
  const [codeSent, setCodeSent] = useState(false);
  const [emailCode, setEmailCode] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailVerificationId, setEmailVerificationId] = useState<string | null>(null);
  const [demoCodeHint, setDemoCodeHint] = useState<string | null>(null);
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Submission & confirmation
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeBooking, setActiveBooking] = useState<ConfirmedReservation | null>(null);
  const [isLookupOpen, setIsLookupOpen] = useState(false);

  const persistBooking = (booking: ConfirmedReservation | null) => {
    try {
      if (booking) {
        localStorage.setItem(storageKey, JSON.stringify(booking));
      } else {
        localStorage.removeItem(storageKey);
      }
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ConfirmedReservation;
        if (parsed && parsed.status !== "CANCELLED" && parsed.status !== "COMPLETED") {
          setActiveBooking(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, [storageKey]);

  const loadAvailability = useCallback(
    async (preferredIso?: string) => {
      setLoadingSlots(true);
      setSlotsError(null);
      try {
        const data = await fetchAvailabilityApi({
          slug,
          date: dateStr,
          partySize,
          durationMins: BOOKING_DURATION_MINS,
        });
        const minBookableMs = Date.now() + 30 * 60 * 1000;
        const futureSlots = data.slots.filter(
          (s) => new Date(s.iso).getTime() >= minBookableMs
        );
        setRestaurant(data.restaurant);
        setNextAvailableInfo(data.nextAvailableInfo ?? null);
        setSlots(futureSlots);

        let nextSlot: SlotOption | null = null;
        if (preferredIso) {
          nextSlot = futureSlots.find((s) => s.iso === preferredIso) ?? null;
        }
        if (!nextSlot) {
          // Automatically pick the soonest available slot based on current time
          nextSlot =
            futureSlots.find((s) => s.availableTables > 0) ??
            futureSlots[0] ??
            null;
        }

        // Always keep selectedMeal tab in sync with the chosen slot's mealType
        if (nextSlot?.mealType) {
          setSelectedMeal(nextSlot.mealType);
        }

        setSelectedSlot(nextSlot);
        setSelectedTableId(nextSlot?.freeTables[0]?.id ?? "");
      } catch (err: unknown) {
        setSlotsError(err instanceof Error ? err.message : "Unable to load availability.");
      } finally {
        setLoadingSlots(false);
      }
    },
    [slug, dateStr, partySize]
  );

  useEffect(() => {
    loadAvailability();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, dateStr, partySize]);

  const mealSlots = useMemo(
    () => slots.filter((s) => s.mealType === selectedMeal),
    [slots, selectedMeal]
  );

  const alternativeOpenSlots = useMemo(
    () => slots.filter((s) => s.availableTables > 0 && s.iso !== selectedSlot?.iso),
    [slots, selectedSlot]
  );

  const nextAvailableSlot = alternativeOpenSlots[0] ?? null;

  const selectedTable = useMemo(() => {
    if (!selectedSlot) return null;
    return (
      selectedSlot.freeTables.find((t) => t.id === selectedTableId) ??
      selectedSlot.freeTables[0] ??
      null
    );
  }, [selectedSlot, selectedTableId]);

  const handleSelectSlot = (slot: SlotOption) => {
    setSelectedSlot(slot);
    if (slot.mealType) {
      setSelectedMeal(slot.mealType);
    }
    setSelectedTableId(slot.freeTables[0]?.id ?? "");
    setSubmitError(null);
  };

  const handleCheckAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep(1);
    await loadAvailability(selectedSlot?.iso);
  };

  const handleSendCode = async () => {
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      setCodeError("Please enter a valid email address first.");
      return;
    }
    setCodeLoading(true);
    setCodeError(null);
    setDemoCodeHint(null);
    try {
      const res = await sendEmailCodeApi(customerEmail.trim());
      setCodeSent(true);
      setEmailVerified(false);
      setEmailVerificationId(null);
      if (res.demoCode) setDemoCodeHint(res.demoCode);
    } catch (err: unknown) {
      setCodeError(err instanceof Error ? err.message : "Failed to send verification code.");
    } finally {
      setCodeLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (emailCode.trim().length < 4) {
      setCodeError("Enter the 6-digit code sent to your email.");
      return;
    }
    setCodeLoading(true);
    setCodeError(null);
    try {
      const res = await verifyEmailCodeApi(customerEmail.trim(), emailCode.trim());
      setEmailVerified(true);
      setEmailVerificationId(res.verificationId);
      setSubmitError(null);
    } catch (err: unknown) {
      setCodeError(err instanceof Error ? err.message : "Invalid or expired code.");
    } finally {
      setCodeLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!customerName.trim()) {
      setSubmitError("Please enter your full name.");
      return;
    }
    if (!customerPhone.trim() || customerPhone.trim().length < 7) {
      setSubmitError("Please enter a valid phone number.");
      return;
    }
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      setSubmitError("Please enter a valid email address.");
      return;
    }
    if (!emailVerified || !emailVerificationId) {
      setSubmitError("Please verify your email address with the 6-digit code.");
      return;
    }
    if (!selectedSlot || selectedSlot.availableTables === 0 || !selectedTable) {
      setSubmitError("Please select an available time slot and table.");
      return;
    }

    setSubmitting(true);
    try {
      const { reservation } = await createReservationApi({
        slug,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        specialRequests: specialRequests.trim() || undefined,
        partySize,
        durationMins: BOOKING_DURATION_MINS,
        startTime: selectedSlot.iso,
        tableId: selectedTable.id,
        emailVerificationId,
      });
      setActiveBooking(reservation);
      persistBooking(reservation);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to confirm reservation.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForNewBooking = () => {
    setActiveBooking(null);
    persistBooking(null);
    setStep(1);
    setEmailVerified(false);
    setCodeSent(false);
    setEmailCode("");
    setEmailVerificationId(null);
    setSpecialRequests("");
    loadAvailability();
  };

  const restaurantName = restaurant?.name || "DineIn60";
  const canProceed =
    Boolean(selectedSlot && selectedSlot.availableTables > 0 && selectedTable) &&
    !loadingSlots;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#222522] lg:h-screen lg:overflow-hidden">
      {/* Compact Hospitality Header */}
      <header className="shrink-0 border-b border-[#E8E4DC] bg-[#FAF9F6]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#174D3A] font-serif text-sm font-semibold text-[#FAF9F6]">
              {restaurantName.charAt(0)}
            </div>
            <div>
              <h1 className="font-serif text-lg font-semibold tracking-tight text-[#222522]">
                {restaurantName}
              </h1>
            </div>
            <span className="hidden rounded-full border border-[#C6A46C]/40 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#174D3A] sm:inline-block">
              60-Min Dining
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {restaurant?.supportPhone && (
              <a
                href={`tel:${restaurant.supportPhone}`}
                className="hidden items-center gap-1.5 rounded-full border border-[#E8E4DC] bg-white px-3 py-1.5 text-xs font-medium text-[#222522] transition hover:border-[#174D3A] sm:inline-flex"
              >
                <Phone className="h-3.5 w-3.5 text-[#C6A46C]" />
                {restaurant.supportPhone}
              </a>
            )}
            <button
              type="button"
              onClick={() => setIsLookupOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#174D3A]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#174D3A] transition hover:border-[#174D3A] hover:bg-[#174D3A]/[0.04]"
            >
              <Search className="h-3.5 w-3.5" />
              My Reservation
            </button>
          </div>
        </div>
      </header>

      {activeBooking ? (
        <main className="flex flex-1 items-center justify-center overflow-y-auto px-4 py-6 sm:px-6">
          <ConfirmationCard
            booking={activeBooking}
            restaurantName={restaurantName}
            supportPhone={restaurant?.supportPhone}
            onUpdated={(updated) => {
              setActiveBooking(updated);
              persistBooking(updated);
            }}
            onCancelled={resetForNewBooking}
            onBookAnother={resetForNewBooking}
          />
        </main>
      ) : (
        <main className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 gap-5 px-4 py-4 sm:px-6 lg:min-h-0 lg:grid-cols-12 lg:py-5">
          {/* Left Panel: Editorial Photo + Search Controls */}
          <aside className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E8E4DC] bg-white p-4 shadow-xs lg:col-span-4 lg:h-full lg:overflow-hidden">
            {/* Compact Hero Image */}
            <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl sm:h-32">
              <img
                src="/images/restaurant-hero.jpg"
                alt={`${restaurantName} dining room`}
                className="h-full w-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#132A20]/90 via-[#132A20]/45 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-3.5">
                <span className="mb-1 inline-flex w-fit items-center gap-1 rounded-full border border-[#C6A46C]/50 bg-[#174D3A]/80 px-2 py-0.5 text-[10px] font-medium tracking-wider text-[#FAF9F6] uppercase">
                  <Sparkles className="h-2.5 w-2.5 text-[#C6A46C]" />
                  Direct Table Booking
                </span>
                <h2 className="font-serif text-xl font-semibold text-white">
                  A Table Awaits You
                </h2>
              </div>
            </div>

            {/* Reservation Search Controls */}
            <form
              onSubmit={handleCheckAvailability}
              className="flex flex-1 flex-col justify-between gap-2.5"
            >
              <div className="space-y-2.5">
                {/* Full Calendar Date Picker */}
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-semibold text-[#222522]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#C6A46C]" />
                      Select Date
                    </span>
                    <span className="text-[11px] font-medium text-[#174D3A]">
                      {formatDateReadable(dateStr)}
                    </span>
                  </label>
                  <CalendarPicker
                    value={dateStr}
                    minDate={getLocalDateValue(0)}
                    onChange={(newDate) => setDateStr(newDate)}
                  />
                </div>

                {/* Dining Session */}
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#222522]">
                    <Clock className="h-3.5 w-3.5 text-[#C6A46C]" />
                    Select Session
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-1">
                    {(["BREAKFAST", "LUNCH", "DINNER"] as MealType[]).map((meal) => {
                      const activeMeal = selectedSlot?.mealType ?? selectedMeal;
                      return (
                      <button
                        key={meal}
                        type="button"
                        onClick={() => {
                          setSelectedMeal(meal);
                          const firstOpen =
                            slots.find(
                              (s) => s.mealType === meal && s.availableTables > 0
                            ) ??
                            slots.find((s) => s.mealType === meal) ??
                            null;
                          setSelectedSlot(firstOpen);
                          setSelectedTableId(firstOpen?.freeTables[0]?.id ?? "");
                        }}
                        className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                          activeMeal === meal
                            ? "bg-[#174D3A] text-white shadow-xs"
                            : "text-[#222522] hover:bg-white"
                        }`}
                      >
                        {meal === "BREAKFAST"
                          ? "Breakfast"
                          : meal === "LUNCH"
                            ? "Lunch"
                            : "Dinner"}
                      </button>
                      );
                    })}
                  </div>
                </div>

                {/* Guests */}
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#222522]">
                    <Users className="h-3.5 w-3.5 text-[#C6A46C]" />
                    Number of Guests
                  </label>
                  <div className="grid grid-cols-6 gap-1 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-1">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPartySize(n)}
                        className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                          partySize === n
                            ? "bg-[#174D3A] text-white shadow-xs"
                            : "text-[#222522] hover:bg-white"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loadingSlots}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#174D3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#113A2B] disabled:opacity-60"
              >
                {loadingSlots ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Check Availability
              </button>
            </form>
          </aside>

          {/* Right Panel: Stepped Zero-Scroll Workspace */}
          <section className="flex flex-col justify-between rounded-2xl border border-[#E8E4DC] bg-white shadow-xs lg:col-span-8 lg:h-full lg:min-h-0 lg:overflow-hidden">
            {/* Step Header */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E8E4DC] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    step === 1
                      ? "bg-[#174D3A] text-white"
                      : "bg-[#FAF9F6] text-[#777777] hover:text-[#222522]"
                  }`}
                >
                  1. Time & Table
                </button>
                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={() => canProceed && setStep(2)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-45 ${
                    step === 2
                      ? "bg-[#174D3A] text-white"
                      : "bg-[#FAF9F6] text-[#777777] hover:text-[#222522]"
                  }`}
                >
                  2. Guest Details
                </button>
              </div>

              {selectedSlot && (
                <span className="rounded-full border border-[#C6A46C]/45 bg-[#FAF9F6] px-3 py-1 text-xs font-medium text-[#174D3A] tabular-nums">
                  {formatDateReadable(dateStr)} · {selectedSlot.time} –{" "}
                  {selectedSlot.endTime} (60m)
                </span>
              )}
            </div>

            {/* Panel Body (internally scrollable only if many tables exist) */}
            <div className="flex-1 overflow-y-auto p-5">
              {step === 1 ? (
                <div className="space-y-5">
                  {/* Time Slots */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="font-serif text-base font-semibold text-[#222522]">
                        Select a 60-Minute Time Slot
                      </h3>
                      <span className="text-[11px] text-[#777777]">
                        30-minute intervals
                      </span>
                    </div>

                    {loadingSlots ? (
                      <div className="flex items-center justify-center gap-2 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] py-8 text-xs text-[#777777]">
                        <Loader2 className="h-4 w-4 animate-spin text-[#174D3A]" />
                        Checking live table availability...
                      </div>
                    ) : slotsError ? (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D65C5C]/30 bg-[#D65C5C]/5 p-3.5 text-xs text-[#D65C5C]">
                        <span className="inline-flex items-center gap-2 font-medium">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          {slotsError}
                        </span>
                        <button
                          type="button"
                          onClick={() => loadAvailability()}
                          className="rounded-lg bg-[#D65C5C] px-3 py-1 font-semibold text-white"
                        >
                          Retry
                        </button>
                      </div>
                    ) : mealSlots.length === 0 ? (
                      <div className="rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-4 text-center text-xs text-[#777777]">
                        No {selectedMeal.toLowerCase()} slots remaining on{" "}
                        {formatDateReadable(dateStr)}. Try another session or Tomorrow.
                      </div>
                    ) : (
                      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
                        {mealSlots.map((slot) => {
                          const isSelected = selectedSlot?.iso === slot.iso;
                          const isOpen = slot.availableTables > 0;
                          return (
                            <button
                              key={slot.iso}
                              type="button"
                              onClick={() => handleSelectSlot(slot)}
                              className={`shrink-0 rounded-xl border px-3.5 py-2 text-left transition ${
                                isSelected
                                  ? "border-[#174D3A] bg-[#174D3A] text-white shadow-xs"
                                  : isOpen
                                    ? "border-[#E8E4DC] bg-[#FAF9F6] text-[#222522] hover:border-[#174D3A]/60 hover:bg-white"
                                    : "border-[#F3DADA] bg-[#FEF9F9] text-[#D65C5C]"
                              }`}
                            >
                              <div className="text-xs font-semibold tabular-nums">
                                {slot.time}
                              </div>
                              <div
                                className={`text-[10px] font-medium ${
                                  isSelected
                                    ? "text-[#FAF9F6]/80"
                                    : isOpen
                                      ? "text-[#26845B]"
                                      : "text-[#D65C5C]"
                                }`}
                              >
                                {isOpen ? `${slot.availableTables} open` : "Full"}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Alternative Time Suggestions */}
                    {!loadingSlots &&
                      selectedSlot &&
                      selectedSlot.availableTables === 0 && (
                        <div className="mt-3 rounded-xl border border-[#C6A46C]/45 bg-[#FAF9F6] p-3.5">
                          <p className="text-xs font-semibold text-[#222522]">
                            No tables available at this time.
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#777777]">
                            {nextAvailableInfo
                              ? `Next table opens around ${nextAvailableInfo.nextFreeTime} (~${nextAvailableInfo.waitMins} mins wait). `
                              : ""}
                            {nextAvailableSlot
                              ? "Switch to an alternative time:"
                              : "Try another date or guest count."}
                          </p>
                          {alternativeOpenSlots.length > 0 && (
                            <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-0.5">
                              {alternativeOpenSlots.slice(0, 8).map((alt) => (
                                <button
                                  key={alt.iso}
                                  type="button"
                                  onClick={() => handleSelectSlot(alt)}
                                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#174D3A]/30 bg-white px-3 py-1 text-xs font-semibold text-[#174D3A] transition hover:bg-[#174D3A] hover:text-white"
                                >
                                  <Clock className="h-3 w-3" />
                                  {alt.time} ({alt.availableTables} open)
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                  </div>

                  {/* Table Availability Grid */}
                  {!loadingSlots && selectedSlot && (
                    <TableAvailabilityGrid
                      tables={
                        selectedSlot.tableStatuses ??
                        selectedSlot.freeTables.map((t) => ({
                          ...t,
                          isActive: true,
                          canAccommodate: t.capacity >= partySize,
                          status: "AVAILABLE" as const,
                        }))
                      }
                      partySize={partySize}
                      selectedTableId={selectedTable?.id ?? ""}
                      onSelectTable={(id) => {
                        setSelectedTableId(id);
                        setSubmitError(null);
                      }}
                    />
                  )}
                </div>
              ) : (
                <form
                  id="reservation-details-form"
                  onSubmit={handleSubmit}
                  className="space-y-4"
                >
                  {/* Selected Summary Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] px-4 py-3 text-xs">
                    <div>
                      <span className="font-semibold text-[#222522]">
                        {formatDateReadable(dateStr)} · {selectedSlot?.time} –{" "}
                        {selectedSlot?.endTime}
                      </span>
                      <span className="mx-2 text-[#C6A46C]">•</span>
                      <span className="font-semibold text-[#174D3A]">
                        Table {selectedTable?.name} ({selectedTable?.capacity} Seats)
                      </span>
                      <span className="mx-2 text-[#C6A46C]">•</span>
                      <span className="text-[#777777]">{partySize} Guests</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="font-semibold text-[#174D3A] hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#222522]">
                        <User className="h-3.5 w-3.5 text-[#C6A46C]" />
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Aarav Sharma"
                        className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#222522] outline-none transition focus:border-[#174D3A] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#222522]">
                        <Phone className="h-3.5 w-3.5 text-[#C6A46C]" />
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#222522] outline-none transition focus:border-[#174D3A] focus:bg-white"
                      />
                    </div>
                  </div>

                  {/* Email + Verification */}
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#222522]">
                      <Mail className="h-3.5 w-3.5 text-[#C6A46C]" />
                      Email Address
                    </label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <input
                        type="email"
                        required
                        disabled={emailVerified}
                        value={customerEmail}
                        onChange={(e) => {
                          setCustomerEmail(e.target.value);
                          setCodeSent(false);
                          setEmailVerified(false);
                          setEmailVerificationId(null);
                        }}
                        placeholder="you@example.com"
                        className="min-w-0 flex-1 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#222522] outline-none transition focus:border-[#174D3A] focus:bg-white disabled:opacity-70"
                      />
                      {emailVerified ? (
                        <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#26845B]/10 px-4 py-2 text-xs font-semibold text-[#26845B]">
                          <CheckCircle2 className="h-4 w-4" />
                          Verified
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={codeLoading}
                          onClick={handleSendCode}
                          className="shrink-0 rounded-xl border border-[#174D3A] bg-white px-4 py-2 text-xs font-semibold text-[#174D3A] transition hover:bg-[#174D3A] hover:text-white disabled:opacity-50"
                        >
                          {codeLoading
                            ? "Sending..."
                            : codeSent
                              ? "Resend Code"
                              : "Send Verification Code"}
                        </button>
                      )}
                    </div>

                    {codeSent && !emailVerified && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-2.5">
                        <input
                          type="text"
                          maxLength={6}
                          value={emailCode}
                          onChange={(e) => setEmailCode(e.target.value)}
                          placeholder="6-digit code"
                          className="w-32 rounded-lg border border-[#E8E4DC] bg-white px-3 py-1.5 text-sm font-semibold tracking-widest text-[#222522] outline-none focus:border-[#174D3A]"
                        />
                        <button
                          type="button"
                          disabled={codeLoading}
                          onClick={handleVerifyCode}
                          className="rounded-lg bg-[#174D3A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#113A2B] disabled:opacity-50"
                        >
                          Verify
                        </button>
                        <span className="text-[11px] text-[#777777]">
                          Valid for 10 mins
                          {demoCodeHint ? ` · Demo code: ${demoCodeHint}` : ""}
                        </span>
                      </div>
                    )}

                    {emailVerified && (
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#26845B]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        Email verified! You can now confirm your reservation.
                      </p>
                    )}

                    {codeError && (
                      <p className="mt-1 text-xs font-medium text-[#D65C5C]">
                        {codeError}
                      </p>
                    )}
                  </div>

                  {/* Special Requests */}
                  <div>
                    <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#222522]">
                      <MessageSquare className="h-3.5 w-3.5 text-[#C6A46C]" />
                      Special Requests{" "}
                      <span className="font-normal text-[#777777]">(optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      placeholder="Anniversary celebration, high chair, dietary notes..."
                      className="w-full rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#222522] outline-none transition focus:border-[#174D3A] focus:bg-white"
                    />
                  </div>

                  {submitError && (
                    <div className="flex items-center gap-2 rounded-xl border border-[#D65C5C]/30 bg-[#D65C5C]/5 px-3.5 py-2.5 text-xs font-medium text-[#D65C5C]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {submitError}
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Bottom Summary & Action Bar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#E8E4DC] bg-[#FAF9F6]/70 px-5 py-3.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#222522] tabular-nums">
                  {selectedSlot && selectedTable
                    ? `${selectedSlot.time} – ${selectedSlot.endTime} · Table ${selectedTable.name} (${selectedTable.capacity} Seats)`
                    : selectedSlot?.availableTables === 0
                      ? "No tables available at this time"
                      : "Select a time and table"}
                </p>
                <p className="text-[11px] text-[#777777]">
                  {formatDateReadable(dateStr)} · {partySize}{" "}
                  {partySize === 1 ? "Guest" : "Guests"} · 60-min reservation
                </p>
              </div>

              {step === 1 ? (
                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#174D3A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#113A2B] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Continue to Guest Details
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E4DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#222522] transition hover:border-[#174D3A]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    form="reservation-details-form"
                    disabled={submitting || !canProceed}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#174D3A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#113A2B] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    {submitting ? "Confirming..." : "Confirm Reservation"}
                  </button>
                </div>
              )}
            </div>
          </section>
        </main>
      )}

      <MyBookingModal
        isOpen={isLookupOpen}
        slug={slug}
        onClose={() => setIsLookupOpen(false)}
        onSelectBooking={(booking) => {
          setActiveBooking(booking);
          persistBooking(booking);
        }}
      />
    </div>
  );
}
