export type UserRole = "admin" | "auditor" | "technician";

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  item_name: string;
  quantity: number;
  location_code: string;
  loaded_at: string;
  loaded_by_username: string | null;
}

export type LocationState = "transfer_point" | "free" | "occupied";

export interface WarehouseLocation {
  code: string;
  column: string;
  row: number;
  is_transfer_point: boolean;
  state: LocationState;
  pallet: Pallet | null;
}

export interface WarehouseSummary {
  total_storage: number;
  occupied_count: number;
  free_count: number;
  occupancy_rate?: number;
}

export interface WarehouseMapResponse {
  locations: WarehouseLocation[];
  summary: WarehouseSummary;
}

export interface ShuttleStatus {
  identifier: string;
  status: string;
  battery_percentage: number;
  updated_at: string;
}

export interface DailyHistoryEntry {
  date: string;
  occupied_count: number;
  free_count: number;
  note: string;
}

export interface AuditorDashboardResponse {
  summary: WarehouseSummary;
  history: DailyHistoryEntry[];
  pallets: Pallet[];
  history_definition: string;
}
