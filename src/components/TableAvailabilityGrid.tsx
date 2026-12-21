"use client";

import { Check, Users } from "lucide-react";
import { TableSlotStatus } from "@/types/booking";

interface TableAvailabilityGridProps {
  tables: TableSlotStatus[];
  partySize: number;
  selectedTableId: string;
  onSelectTable: (tableId: string) => void;
}

type VisualKind = "AVAILABLE" | "BOOKED" | "SEATED" | "INACTIVE" | "UNAVAILABLE";

function getVisualKind(table: TableSlotStatus): VisualKind {
  if (table.status === "INACTIVE") return "INACTIVE";
  if (table.conflictStatus === "SEATED") return "SEATED";
  if (table.conflictStatus === "BOOKED") return "BOOKED";
  if (table.status === "AVAILABLE" && table.canAccommodate) return "AVAILABLE";
  return "UNAVAILABLE";
}

function TableIllustration({
  capacity,
  kind,
  selected,
}: {
  capacity: number;
  kind: VisualKind;
  selected: boolean;
}) {
  const palette: Record<VisualKind, { stroke: string; fill: string }> = {
    AVAILABLE: {
      stroke: selected ? "#174D3A" : "#26845B",
      fill: selected ? "#E9F2EE" : "#F2F8F5",
    },
    BOOKED: { stroke: "#1D6FA5", fill: "#EFF6FF" },
    SEATED: { stroke: "#C26D1F", fill: "#FFF7ED" },
    UNAVAILABLE: { stroke: "#D65C5C", fill: "#FDF2F2" },
    INACTIVE: { stroke: "#B0B0B0", fill: "#F3F2EF" },
  };
  const { stroke, fill } = palette[kind];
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

const CARD_STYLES: Record<VisualKind, string> = {
  AVAILABLE:
    "border-[#E8E4DC] bg-white hover:-translate-y-0.5 hover:border-[#174D3A]/60 hover:shadow-sm",
  BOOKED: "cursor-not-allowed border-[#BFDBFE] bg-[#EFF6FF]/65 opacity-95",
  SEATED: "cursor-not-allowed border-[#FED7AA] bg-[#FFF7ED]/80 opacity-95",
  UNAVAILABLE: "cursor-not-allowed border-[#F3DADA] bg-[#FEF9F9] opacity-85",
  INACTIVE: "cursor-not-allowed border-[#EAE8E3] bg-[#F7F6F3] opacity-65",
};

const BADGE_STYLES: Record<VisualKind, { wrap: string; dot: string }> = {
  AVAILABLE: { wrap: "bg-[#26845B]/10 text-[#26845B]", dot: "bg-[#26845B]" },
  BOOKED: { wrap: "bg-[#1D6FA5]/12 text-[#1D6FA5]", dot: "bg-[#1D6FA5]" },
  SEATED: { wrap: "bg-[#C26D1F]/12 text-[#C26D1F]", dot: "bg-[#C26D1F]" },
  UNAVAILABLE: { wrap: "bg-[#D65C5C]/10 text-[#D65C5C]", dot: "bg-[#D65C5C]" },
  INACTIVE: { wrap: "bg-[#9CA3AF]/15 text-[#777777]", dot: "bg-[#9CA3AF]" },
};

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
            <span className="h-2 w-2 rounded-full bg-[#1D6FA5]" />
            Booked
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#C26D1F]" />
            Seated
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#9CA3AF]" />
            Inactive
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => {
          const kind = getVisualKind(table);
          const isAvailable = kind === "AVAILABLE";
          const isSelected = isAvailable && selectedTableId === table.id;

          const statusLabel =
            kind === "INACTIVE"
              ? "Inactive"
              : kind === "SEATED"
                ? "Seated"
                : kind === "BOOKED"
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
                    : kind === "UNAVAILABLE"
                      ? "Unavailable"
                      : "Available";

          return (
            <button
              key={table.id}
              type="button"
              disabled={!isAvailable}
              onClick={() => isAvailable && onSelectTable(table.id)}
              className={`group relative flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-all duration-200 ${
                isSelected
                  ? "border-[#174D3A] bg-[#174D3A]/[0.04] ring-2 ring-[#C6A46C]/60 shadow-sm"
                  : CARD_STYLES[kind]
              }`}
            >
              {/* Top Row: Table Icon + Status Badge */}
              <div className="flex w-full items-center justify-between gap-2">
                <TableIllustration
                  capacity={table.capacity}
                  kind={kind}
                  selected={isSelected}
                />
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium ${BADGE_STYLES[kind].wrap}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${BADGE_STYLES[kind].dot}`}
                  />
                  {statusLabel}
                </span>
              </div>

              {/* Bottom Row: Table Name + Capacity + Selected Check */}
              <div className="flex w-full items-end justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate whitespace-nowrap text-sm font-semibold text-[#222522]">
                    Table {table.name}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-xs text-[#777777]">
                    <Users className="h-3 w-3 shrink-0" />
                    <span>{table.capacity} Guests</span>
                  </div>
                </div>

                {isSelected && (
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#174D3A] text-white">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
