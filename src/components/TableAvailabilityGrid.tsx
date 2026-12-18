"use client";

import { Check, Users } from "lucide-react";
import { TableSlotStatus } from "@/types/booking";

interface TableAvailabilityGridProps {
  tables: TableSlotStatus[];
  partySize: number;
  selectedTableId: string;
  onSelectTable: (tableId: string) => void;
}

function TableIllustration({
  capacity,
  status,
  selected,
}: {
  capacity: number;
  status: TableSlotStatus["status"];
  selected: boolean;
}) {
  const stroke =
    status === "INACTIVE"
      ? "#B0B0B0"
      : status === "UNAVAILABLE"
        ? "#D65C5C"
        : selected
          ? "#174D3A"
          : "#26845B";

  const fill =
    status === "INACTIVE"
      ? "#F3F2EF"
      : status === "UNAVAILABLE"
        ? "#FDF2F2"
        : selected
          ? "#E9F2EE"
          : "#F2F8F5";

  const seatCount = Math.min(6, Math.max(2, capacity));

  return (
    <svg
      width="44"
      height="32"
      viewBox="0 0 44 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Top chairs */}
      <line x1="14" y1="4" x2="18" y2="4" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      {seatCount >= 4 && (
        <line x1="26" y1="4" x2="30" y2="4" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      )}
      {seatCount >= 6 && (
        <line x1="20" y1="4" x2="24" y2="4" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      )}

      {/* Table surface */}
      <rect
        x="8"
        y="8"
        width="28"
        height="16"
        rx="4"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
      />

      {/* Bottom chairs */}
      <line x1="14" y1="28" x2="18" y2="28" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      {seatCount >= 4 && (
        <line x1="26" y1="28" x2="30" y2="28" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      )}
      {seatCount >= 6 && (
        <line x1="20" y1="28" x2="24" y2="28" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function TableAvailabilityGrid({
  tables,
  partySize,
  selectedTableId,
  onSelectTable,
}: TableAvailabilityGridProps) {
  if (tables.length === 0) {
    return (
      <div className="rounded-xl border border-[#E8E4DC] bg-[#FAF9F6] p-6 text-center text-sm text-[#777777]">
        No physical tables are configured for this restaurant yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-base font-semibold text-[#222522]">
            Select Your Table
          </h3>
          <p className="text-[11px] text-[#777777]">
            Only{" "}
            {partySize <= 2
              ? "2-seater"
              : partySize === 3 || partySize === 4
                ? "4-seater"
                : "6-seater"}{" "}
            tables are eligible for {partySize}{" "}
            {partySize === 1 ? "guest" : "guests"}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#777777]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#26845B]" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#D65C5C]" />
            Unavailable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#9CA3AF]" />
            Inactive
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => {
          const isAvailable = table.status === "AVAILABLE" && table.canAccommodate;
          const isSelected = isAvailable && selectedTableId === table.id;

          const statusLabel =
            table.status === "INACTIVE"
              ? "Inactive"
              : table.conflictStatus === "SEATED"
                ? "Seated"
                : table.conflictStatus === "BOOKED"
                  ? "Booked"
                  : !table.canAccommodate
                    ? table.capacity < partySize
                      ? `Seats ${table.capacity} · Too small`
                      : `For ${
                          table.capacity === 4
                            ? "3–4"
                            : table.capacity === 6
                              ? "5–6"
                              : table.capacity
                        } guests`
                    : table.status === "UNAVAILABLE"
                      ? "Unavailable"
                      : "Available";

          return (
            <button
              key={table.id}
              type="button"
              disabled={!isAvailable}
              onClick={() => isAvailable && onSelectTable(table.id)}
              className={`group relative flex items-center justify-between gap-2.5 rounded-xl border p-3 text-left transition-all duration-200 ${
                isSelected
                  ? "border-[#174D3A] bg-[#174D3A]/[0.04] ring-2 ring-[#C6A46C]/60 shadow-sm"
                  : isAvailable
                    ? "border-[#E8E4DC] bg-white hover:-translate-y-0.5 hover:border-[#174D3A]/60 hover:shadow-sm"
                    : table.status === "INACTIVE"
                      ? "cursor-not-allowed border-[#EAE8E3] bg-[#F7F6F3] opacity-65"
                      : "cursor-not-allowed border-[#F3DADA] bg-[#FEF9F9] opacity-85"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <TableIllustration
                  capacity={table.capacity}
                  status={table.status}
                  selected={isSelected}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#222522]">
                      Table {table.name}
                    </span>
                    {isSelected && (
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#174D3A] text-white">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-[#777777]">
                    <Users className="h-3 w-3" />
                    <span>{table.capacity} Guests</span>
                  </div>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  table.status === "AVAILABLE" && table.canAccommodate
                    ? "bg-[#26845B]/10 text-[#26845B]"
                    : table.status === "INACTIVE"
                      ? "bg-[#9CA3AF]/15 text-[#777777]"
                      : "bg-[#D65C5C]/10 text-[#D65C5C]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    table.status === "AVAILABLE" && table.canAccommodate
                      ? "bg-[#26845B]"
                      : table.status === "INACTIVE"
                        ? "bg-[#9CA3AF]"
                        : "bg-[#D65C5C]"
                  }`}
                />
                {statusLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
