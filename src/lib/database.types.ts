
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };

      stations: {
        Row: {
          id: string;
          name: string;
          location: string;
          lat: number;
          lng: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          location: string;
          lat: number;
          lng: number;
          created_at?: string;
        };
        Update: {
          name?: string;
          location?: string;
          lat?: number;
          lng?: number;
        };
        Relationships: [];
      };

      sensors: {
        Row: {
          id: string;
          station_id: string;
          name: string;
          category: "Home" | "Agriculture" | "Commercial";
          lat: number;
          lng: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          station_id: string;
          name: string;
          category: "Home" | "Agriculture" | "Commercial";
          lat: number;
          lng: number;
          created_at?: string;
        };
        Update: {
          station_id?: string;
          name?: string;
          category?: "Home" | "Agriculture" | "Commercial";
          lat?: number;
          lng?: number;
        };
        Relationships: [];
      };

      
      sensor_readings: {
        Row: {
          id: string;
          sensor_id: string;
          ec: number;
          tds: number;
          ph: number;
          temperature: number;
          water_level: number;
          estimated_salinity_psu: number | null;
          recorded_at: string;
        };
        Insert: {
          id?: string;
          sensor_id: string;
          ec: number;
          tds: number;
          ph: number;
          temperature: number;
          water_level: number;
          estimated_salinity_psu?: number | null;
          recorded_at?: string;
        };
        Update: {
          sensor_id?: string;
          ec?: number;
          tds?: number;
          ph?: number;
          temperature?: number;
          water_level?: number;
          estimated_salinity_psu?: number | null;
          recorded_at?: string;
        };
        Relationships: [];
      };

      salinity_forecasts: {
        Row: {
          id: string;
          sensor_id: string;
          created_at: string;
          target_time: string;
          horizon_minutes: number;
          predicted_salinity_psu: number;
          model_name: string;
          model_version: string | null;
        };
        Insert: {
          id?: string;
          sensor_id: string;
          created_at?: string;
          target_time: string;
          horizon_minutes: number;
          predicted_salinity_psu: number;
          model_name?: string;
          model_version?: string | null;
        };
        Update: {
          target_time?: string;
          horizon_minutes?: number;
          predicted_salinity_psu?: number;
          model_name?: string;
          model_version?: string | null;
        };
        Relationships: [];
      };

      predictions: {
        Row: {
          id: string;
          sensor_id: string;
          risk_probability: number;
          risk_level: "Low" | "Moderate" | "High" | "Critical";
          prediction_horizon: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          sensor_id: string;
          risk_probability: number;
          risk_level: "Low" | "Moderate" | "High" | "Critical";
          prediction_horizon: string;
          created_at?: string;
        };
        Update: {
          sensor_id?: string;
          risk_probability?: number;
          risk_level?: "Low" | "Moderate" | "High" | "Critical";
          prediction_horizon?: string;
        };
        Relationships: [];
      };

      complaints: {
        Row: {
          id: string;
          user_id: string;
          category: string;
          description: string;
          photo_url: string | null;
          location: string;
          status: "Submitted" | "Under Investigation" | "Action Taken" | "Resolved";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: string;
          description: string;
          photo_url?: string | null;
          location: string;
          status?: "Submitted" | "Under Investigation" | "Action Taken" | "Resolved";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          description?: string;
          photo_url?: string | null;
          location?: string;
          status?: "Submitted" | "Under Investigation" | "Action Taken" | "Resolved";
          updated_at?: string;
        };
        Relationships: [];
      };
    };

    Views: {
      [_ in never]: never;
    };

    Functions: {
      [_ in never]: never;
    };

    Enums: {
      complaint_status: "Submitted" | "Under Investigation" | "Action Taken" | "Resolved";
      risk_level: "Low" | "Moderate" | "High" | "Critical";
    };
  };
};
