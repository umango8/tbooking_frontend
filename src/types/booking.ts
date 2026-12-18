export type MealType = "BREAKFAST" | "LUNCH" | "DINNER";

export type TableAvailabilityStatus = "AVAILABLE" | "UNAVAILABLE" | "INACTIVE";

export interface TableSlotStatus {
  id: string;
  name: string;
  capacity: number;
  isActive: boolean;
  canAccommodate: boolean;
  status: TableAvailabilityStatus;
  conflictStatus?: "BOOKED" | "SEATED" | null;
}

export interface SlotOption {
  time: string;
  endTime: string;
  iso: string;
  mealType?: MealType;
  availableTables: number;
  freeTables: { id: string; name: string; capacity: number }[];
  tableStatuses?: TableSlotStatus[];
  waitMins: number | null;
}

export interface NextAvailableInfo {
  waitMins: number;
  nextFreeTime: string;
}

export interface RestaurantInfo {
  name: string;
  slug: string;
  defaultTurnTimeMins: number;
  supportPhone: string;
  mealWindows: {
    breakfast: { start: string; end: string };
    lunch: { start: string; end: string };
    dinner: { start: string; end: string };
  };
}

export interface ConfirmedReservation {
  id: string;
  tableId: string;
  table?: { name: string; capacity: number };
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  specialRequests?: string | null;
  partySize: number;
  startTime: string;
  endTime: string;
  status: "BOOKED" | "SEATED" | "COMPLETED" | "CANCELLED";
}
