export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      audit_media: {
        Row: {
          audit_id: string
          caption: string | null
          file_path: string
          gps_latitude: number | null
          gps_longitude: number | null
          id: string
          included_in_zoho_upload: boolean | null
          load_item_id: string | null
          media_category: string
          media_type: string
          metadata_json: Json | null
          timestamp_taken: string | null
          uploaded_at: string
          uploaded_by: string | null
          watermark_applied: boolean | null
          watermark_metadata: Json | null
        }
        Insert: {
          audit_id: string
          caption?: string | null
          file_path: string
          gps_latitude?: number | null
          gps_longitude?: number | null
          id?: string
          included_in_zoho_upload?: boolean | null
          load_item_id?: string | null
          media_category: string
          media_type: string
          metadata_json?: Json | null
          timestamp_taken?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
          watermark_applied?: boolean | null
          watermark_metadata?: Json | null
        }
        Update: {
          audit_id?: string
          caption?: string | null
          file_path?: string
          gps_latitude?: number | null
          gps_longitude?: number | null
          id?: string
          included_in_zoho_upload?: boolean | null
          load_item_id?: string | null
          media_category?: string
          media_type?: string
          metadata_json?: Json | null
          timestamp_taken?: string | null
          uploaded_at?: string
          uploaded_by?: string | null
          watermark_applied?: boolean | null
          watermark_metadata?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_media_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "audits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_media_load_item_id_fkey"
            columns: ["load_item_id"]
            isOneToOne: false
            referencedRelation: "load_items"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_warnings: {
        Row: {
          audit_id: string
          created_at: string
          id: string
          resolved: boolean | null
          severity: string
          warning_message: string
          warning_type: string
        }
        Insert: {
          audit_id: string
          created_at?: string
          id?: string
          resolved?: boolean | null
          severity?: string
          warning_message: string
          warning_type: string
        }
        Update: {
          audit_id?: string
          created_at?: string
          id?: string
          resolved?: boolean | null
          severity?: string
          warning_message?: string
          warning_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_warnings_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "audits"
            referencedColumns: ["id"]
          },
        ]
      }
      audits: {
        Row: {
          area_city: string | null
          audit_reference: string | null
          audit_status: Database["public"]["Enums"]["audit_status"]
          business_type: string | null
          client_name: string | null
          client_notes: string | null
          created_at: string
          electrician_id: string | null
          gps_captured: boolean
          gps_captured_at: string | null
          gps_latitude: number | null
          gps_longitude: number | null
          gps_missing_reason: string | null
          id: string
          landmark: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          site_address: string | null
          site_contact_name: string | null
          site_contact_phone: string | null
          site_contact_role: string | null
          state: string | null
          submitted_at: string | null
          updated_at: string
          user_id: string | null
          zoho_deal_id: string | null
          zoho_upload_status: string | null
        }
        Insert: {
          area_city?: string | null
          audit_reference?: string | null
          audit_status?: Database["public"]["Enums"]["audit_status"]
          business_type?: string | null
          client_name?: string | null
          client_notes?: string | null
          created_at?: string
          electrician_id?: string | null
          gps_captured?: boolean
          gps_captured_at?: string | null
          gps_latitude?: number | null
          gps_longitude?: number | null
          gps_missing_reason?: string | null
          id?: string
          landmark?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          site_address?: string | null
          site_contact_name?: string | null
          site_contact_phone?: string | null
          site_contact_role?: string | null
          state?: string | null
          submitted_at?: string | null
          updated_at?: string
          user_id?: string | null
          zoho_deal_id?: string | null
          zoho_upload_status?: string | null
        }
        Update: {
          area_city?: string | null
          audit_reference?: string | null
          audit_status?: Database["public"]["Enums"]["audit_status"]
          business_type?: string | null
          client_name?: string | null
          client_notes?: string | null
          created_at?: string
          electrician_id?: string | null
          gps_captured?: boolean
          gps_captured_at?: string | null
          gps_latitude?: number | null
          gps_longitude?: number | null
          gps_missing_reason?: string | null
          id?: string
          landmark?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          site_address?: string | null
          site_contact_name?: string | null
          site_contact_phone?: string | null
          site_contact_role?: string | null
          state?: string | null
          submitted_at?: string | null
          updated_at?: string
          user_id?: string | null
          zoho_deal_id?: string | null
          zoho_upload_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audits_electrician_id_fkey"
            columns: ["electrician_id"]
            isOneToOne: false
            referencedRelation: "electricians"
            referencedColumns: ["id"]
          },
        ]
      }
      electricians: {
        Row: {
          company: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          last_login_at: string | null
          phone: string | null
          user_id: string | null
        }
        Insert: {
          company?: string | null
          created_at?: string
          email: string
          full_name: string
          id?: string
          last_login_at?: string | null
          phone?: string | null
          user_id?: string | null
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          last_login_at?: string | null
          phone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      generator_info: {
        Row: {
          audit_id: string
          created_at: string
          current_fuel_price: number | null
          estimated_generator_kw: number | null
          fuel_price_unknown: boolean | null
          fuel_usage_period: string | null
          fuel_usage_quantity: number | null
          generator_condition: string | null
          generator_location: string | null
          generator_runtime_hours_per_day: number | null
          generator_size: number | null
          generator_size_unit: string | null
          generator_spend_unknown: boolean | null
          generator_type: string | null
          has_generator: string | null
          id: string
          monthly_generator_spend_ngn: number | null
          updated_at: string
        }
        Insert: {
          audit_id: string
          created_at?: string
          current_fuel_price?: number | null
          estimated_generator_kw?: number | null
          fuel_price_unknown?: boolean | null
          fuel_usage_period?: string | null
          fuel_usage_quantity?: number | null
          generator_condition?: string | null
          generator_location?: string | null
          generator_runtime_hours_per_day?: number | null
          generator_size?: number | null
          generator_size_unit?: string | null
          generator_spend_unknown?: boolean | null
          generator_type?: string | null
          has_generator?: string | null
          id?: string
          monthly_generator_spend_ngn?: number | null
          updated_at?: string
        }
        Update: {
          audit_id?: string
          created_at?: string
          current_fuel_price?: number | null
          estimated_generator_kw?: number | null
          fuel_price_unknown?: boolean | null
          fuel_usage_period?: string | null
          fuel_usage_quantity?: number | null
          generator_condition?: string | null
          generator_location?: string | null
          generator_runtime_hours_per_day?: number | null
          generator_size?: number | null
          generator_size_unit?: string | null
          generator_spend_unknown?: boolean | null
          generator_type?: string | null
          has_generator?: string | null
          id?: string
          monthly_generator_spend_ngn?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "generator_info_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: true
            referencedRelation: "audits"
            referencedColumns: ["id"]
          },
        ]
      }
      grid_info: {
        Row: {
          additional_power_equipment: string[]
          additional_power_equipment_other_note: string | null
          audit_id: string
          created_at: string
          grid_hours_per_day: number | null
          grid_hours_unknown: boolean | null
          grid_reliability: string | null
          grid_spend_unknown: boolean | null
          has_grid: string | null
          id: string
          meter_type: string | null
          monthly_grid_kwh: number | null
          monthly_grid_kwh_unknown: boolean
          monthly_grid_spend_ngn: number | null
          updated_at: string
        }
        Insert: {
          additional_power_equipment?: string[]
          additional_power_equipment_other_note?: string | null
          audit_id: string
          created_at?: string
          grid_hours_per_day?: number | null
          grid_hours_unknown?: boolean | null
          grid_reliability?: string | null
          grid_spend_unknown?: boolean | null
          has_grid?: string | null
          id?: string
          meter_type?: string | null
          monthly_grid_kwh?: number | null
          monthly_grid_kwh_unknown?: boolean
          monthly_grid_spend_ngn?: number | null
          updated_at?: string
        }
        Update: {
          additional_power_equipment?: string[]
          additional_power_equipment_other_note?: string | null
          audit_id?: string
          created_at?: string
          grid_hours_per_day?: number | null
          grid_hours_unknown?: boolean | null
          grid_reliability?: string | null
          grid_spend_unknown?: boolean | null
          has_grid?: string | null
          id?: string
          meter_type?: string | null
          monthly_grid_kwh?: number | null
          monthly_grid_kwh_unknown?: boolean
          monthly_grid_spend_ngn?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grid_info_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: true
            referencedRelation: "audits"
            referencedColumns: ["id"]
          },
        ]
      }
      load_items: {
        Row: {
          appliance_name: string
          appliance_type: string | null
          audit_id: string
          calculated_daily_kwh: number | null
          calculated_total_connected_kw: number | null
          calculated_unit_kw: number | null
          created_at: string
          days_used_per_week: number | null
          daytime_nighttime_usage: string | null
          hours_used_per_day: number | null
          id: string
          load_unit: string | null
          needs_review: boolean | null
          notes: string | null
          outage_priority: string | null
          phase: string | null
          proposed_for_solar: string | null
          quantity: number
          review_reason: string | null
          unit_load: number | null
          updated_at: string
          voltage: number | null
        }
        Insert: {
          appliance_name: string
          appliance_type?: string | null
          audit_id: string
          calculated_daily_kwh?: number | null
          calculated_total_connected_kw?: number | null
          calculated_unit_kw?: number | null
          created_at?: string
          days_used_per_week?: number | null
          daytime_nighttime_usage?: string | null
          hours_used_per_day?: number | null
          id?: string
          load_unit?: string | null
          needs_review?: boolean | null
          notes?: string | null
          outage_priority?: string | null
          phase?: string | null
          proposed_for_solar?: string | null
          quantity?: number
          review_reason?: string | null
          unit_load?: number | null
          updated_at?: string
          voltage?: number | null
        }
        Update: {
          appliance_name?: string
          appliance_type?: string | null
          audit_id?: string
          calculated_daily_kwh?: number | null
          calculated_total_connected_kw?: number | null
          calculated_unit_kw?: number | null
          created_at?: string
          days_used_per_week?: number | null
          daytime_nighttime_usage?: string | null
          hours_used_per_day?: number | null
          id?: string
          load_unit?: string | null
          needs_review?: boolean | null
          notes?: string | null
          outage_priority?: string | null
          phase?: string | null
          proposed_for_solar?: string | null
          quantity?: number
          review_reason?: string | null
          unit_load?: number | null
          updated_at?: string
          voltage?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "load_items_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "audits"
            referencedColumns: ["id"]
          },
        ]
      }
      roof_site_info: {
        Row: {
          audit_id: string
          car_park_details: Json
          created_at: string
          distance_inverter_to_db_m: number | null
          distance_panels_to_inverter_m: number | null
          ground_mount_details: Json
          id: string
          installation_area_distances: Json
          number_of_building_floors: number | null
          proposed_installation_area: string | null
          proposed_installation_areas: string[]
          proposed_inverter_battery_location: string | null
          roof_access_notes: string | null
          roof_access_possible: string | null
          roof_condition: string | null
          roof_direction: string | null
          roof_follow_up_required: boolean | null
          roof_material: string | null
          roof_slope_degrees: number | null
          shading_concerns: string[] | null
          unsafe_roof_flag: boolean | null
          updated_at: string
          usable_roof_area_sqm: number | null
        }
        Insert: {
          audit_id: string
          car_park_details?: Json
          created_at?: string
          distance_inverter_to_db_m?: number | null
          distance_panels_to_inverter_m?: number | null
          ground_mount_details?: Json
          id?: string
          installation_area_distances?: Json
          number_of_building_floors?: number | null
          proposed_installation_area?: string | null
          proposed_installation_areas?: string[]
          proposed_inverter_battery_location?: string | null
          roof_access_notes?: string | null
          roof_access_possible?: string | null
          roof_condition?: string | null
          roof_direction?: string | null
          roof_follow_up_required?: boolean | null
          roof_material?: string | null
          roof_slope_degrees?: number | null
          shading_concerns?: string[] | null
          unsafe_roof_flag?: boolean | null
          updated_at?: string
          usable_roof_area_sqm?: number | null
        }
        Update: {
          audit_id?: string
          car_park_details?: Json
          created_at?: string
          distance_inverter_to_db_m?: number | null
          distance_panels_to_inverter_m?: number | null
          ground_mount_details?: Json
          id?: string
          installation_area_distances?: Json
          number_of_building_floors?: number | null
          proposed_installation_area?: string | null
          proposed_installation_areas?: string[]
          proposed_inverter_battery_location?: string | null
          roof_access_notes?: string | null
          roof_access_possible?: string | null
          roof_condition?: string | null
          roof_direction?: string | null
          roof_follow_up_required?: boolean | null
          roof_material?: string | null
          roof_slope_degrees?: number | null
          shading_concerns?: string[] | null
          unsafe_roof_flag?: boolean | null
          updated_at?: string
          usable_roof_area_sqm?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "roof_site_info_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: true
            referencedRelation: "audits"
            referencedColumns: ["id"]
          },
        ]
      }
      solar_ops_reviews: {
        Row: {
          audit_id: string
          clarification_message: string | null
          clarification_requested: boolean | null
          id: string
          review_notes: string | null
          review_status: string
          reviewed_at: string
          reviewer_id: string | null
          reviewer_name: string | null
        }
        Insert: {
          audit_id: string
          clarification_message?: string | null
          clarification_requested?: boolean | null
          id?: string
          review_notes?: string | null
          review_status: string
          reviewed_at?: string
          reviewer_id?: string | null
          reviewer_name?: string | null
        }
        Update: {
          audit_id?: string
          clarification_message?: string | null
          clarification_requested?: boolean | null
          id?: string
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string
          reviewer_id?: string | null
          reviewer_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solar_ops_reviews_audit_id_fkey"
            columns: ["audit_id"]
            isOneToOne: false
            referencedRelation: "audits"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      audit_is_editable: { Args: { _audit_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      owns_audit: { Args: { _audit_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "electrician"
      audit_status:
        | "draft"
        | "submitted"
        | "in_review"
        | "needs_clarification"
        | "approved"
        | "uploaded_to_zoho"
        | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "electrician"],
      audit_status: [
        "draft",
        "submitted",
        "in_review",
        "needs_clarification",
        "approved",
        "uploaded_to_zoho",
        "rejected",
      ],
    },
  },
} as const
