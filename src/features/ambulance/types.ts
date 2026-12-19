export interface AmbulanceFleetStatus {
  id: string;
  vehicle_plate_number: string;
  model_name: string;
  driver_id: string;
  driver_name: string;
  operational_status: string;
  is_active: boolean;
  latitude?: number | null;
  longitude?: number | null;
  last_location_updated_at?: string | null;
}

export interface AssignedFleetDetails {
  fleet_id: string;
  vehicle_plate_number: string;
  driver_name: string;
  driver_phone: string;
  current_latitude: number;
  current_longitude: number;
  estimated_arrival_minutes: number;
}

export interface CreateAmbulancePayload {
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  destination_hospital_name?: string;
  destination_latitude?: number | null;
  destination_longitude?: number | null;
}

export interface CreateAmbulanceResponse {
  request_id: string;
  request_code: string;
  status: string;
  assigned_fleet?: AssignedFleetDetails | null;
}

export interface AmbulanceRequestItem {
  id: string;
  request_code: string;
  patient_id: string;
  assigned_fleet_id?: string | null;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  destination_hospital_name?: string | null;
  status: string;
  estimated_distance_km?: number | null;
  total_fare: number | string;
  created_at: string;
  updated_at: string;
}

export interface AmbulanceRequestDetail {
  request_id: string;
  request_code: string;
  status: string;
  pickup_address: string;
  pickup_latitude: number;
  pickup_longitude: number;
  destination_hospital?: string | null;
  estimated_distance_km?: number | null;
  total_fare: number | string;
  fleet?: AssignedFleetDetails | null;
  created_at: string;
}

export interface AmbulancePostServicePayment {
  order_id: string;
  gross_amount: number | string;
  snap_token: string;
  redirect_url: string;
}

export interface AmbulanceUpdateStatusResponse {
  request_id: string;
  previous_status: string;
  current_status: string;
  total_fare: number | string;
  payment_details?: AmbulancePostServicePayment | null;
}

export interface AmbulanceLocationEvent {
  request_id?: string | null;
  fleet_id: string;
  latitude: number;
  longitude: number;
  estimated_arrival_minutes?: number | null;
  status: string;
  recorded_at: string;
}

export interface AmbulanceStatusEvent {
  request_id: string;
  previous_status: string;
  current_status: string;
  total_fare: number | string;
  payment_details?: AmbulancePostServicePayment | null;
}

export interface AmbulanceDispatchEvent {
  request_id: string;
  request_code: string;
  status: string;
  fleet?: AssignedFleetDetails | null;
}
