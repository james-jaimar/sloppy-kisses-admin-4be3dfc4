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
      activity_log: {
        Row: {
          activity_type: string
          actor_profile_id: string | null
          booking_id: string | null
          created_at: string
          customer_id: string | null
          description: string | null
          id: string
          metadata: NonNullable<Json>
          pet_id: string | null
          tenant_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          actor_profile_id?: string | null
          booking_id?: string | null
          created_at?: string
          customer_id?: string | null
          description?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pet_id?: string | null
          tenant_id: string
          title: string
        }
        Update: {
          activity_type?: string
          actor_profile_id?: string | null
          booking_id?: string | null
          created_at?: string
          customer_id?: string | null
          description?: string | null
          id?: string
          metadata?: NonNullable<Json>
          pet_id?: string | null
          tenant_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_profile_id: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: NonNullable<Json>
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_profile_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: NonNullable<Json>
          tenant_id?: string | null
        }
        Update: {
          action?: string
          actor_profile_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: NonNullable<Json>
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_statement_lines: {
        Row: {
          amount: number
          balance: number | null
          created_at: string
          customer_id: string | null
          description: string
          id: string
          invoice_id: string | null
          line_hash: string
          match_reason: string | null
          payment_id: string | null
          reconciled_at: string | null
          reconciled_by: string | null
          source: string
          source_receipt: string | null
          statement_name: string | null
          status: string
          tenant_id: string
          transaction_time: string | null
          txn_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance?: number | null
          created_at?: string
          customer_id?: string | null
          description: string
          id?: string
          invoice_id?: string | null
          line_hash: string
          match_reason?: string | null
          payment_id?: string | null
          reconciled_at?: string | null
          reconciled_by?: string | null
          source?: string
          source_receipt?: string | null
          statement_name?: string | null
          status?: string
          tenant_id: string
          transaction_time?: string | null
          txn_date: string
          updated_at?: string
        }
        Update: {
          amount?: number
          balance?: number | null
          created_at?: string
          customer_id?: string | null
          description?: string
          id?: string
          invoice_id?: string | null
          line_hash?: string
          match_reason?: string | null
          payment_id?: string | null
          reconciled_at?: string | null
          reconciled_by?: string | null
          source?: string
          source_receipt?: string | null
          statement_name?: string | null
          status?: string
          tenant_id?: string
          transaction_time?: string | null
          txn_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_statement_lines_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_statement_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_statement_lines_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_statement_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_item_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          kind: string
          label: string
          ref_key: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          kind: string
          label: string
          ref_key: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          kind?: string
          label?: string
          ref_key?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_item_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_runs: {
        Row: {
          created_at: string
          id: string
          invoices_created: number
          invoices_updated: number
          issued_count: number
          notes: string | null
          period_end: string
          period_start: string
          run_by: string | null
          service: string
          tenant_id: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          invoices_created?: number
          invoices_updated?: number
          issued_count?: number
          notes?: string | null
          period_end: string
          period_start: string
          run_by?: string | null
          service?: string
          tenant_id: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          invoices_created?: number
          invoices_updated?: number
          issued_count?: number
          notes?: string | null
          period_end?: string
          period_start?: string
          run_by?: string | null
          service?: string
          tenant_id?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_runs_run_by_fkey"
            columns: ["run_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_runs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_brief_checks: {
        Row: {
          booking_id: string
          created_at: string
          done: boolean
          done_at: string | null
          done_by: string | null
          group_code: string
          id: string
          pet_id: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          done_by?: string | null
          group_code: string
          id?: string
          pet_id?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          done_by?: string | null
          group_code?: string
          id?: string
          pet_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_brief_checks_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_brief_checks_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_brief_checks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_checklist_items: {
        Row: {
          booking_id: string
          created_at: string
          done: boolean
          done_at: string | null
          done_by: string | null
          id: string
          label: string
          note: string | null
          sort_order: number
          template_id: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          done_by?: string | null
          id?: string
          label: string
          note?: string | null
          sort_order?: number
          template_id?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          done?: boolean
          done_at?: string | null
          done_by?: string | null
          id?: string
          label?: string
          note?: string | null
          sort_order?: number
          template_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_checklist_items_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_checklist_items_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_checklist_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "job_checklist_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_checklist_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_pets: {
        Row: {
          accommodation_type: string | null
          booking_id: string
          created_at: string
          id: string
          pet_id: string
          rate_card_id: string | null
          resource_id: string | null
          sort_order: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          accommodation_type?: string | null
          booking_id: string
          created_at?: string
          id?: string
          pet_id: string
          rate_card_id?: string | null
          resource_id?: string | null
          sort_order?: number
          tenant_id: string
        }
        Update: {
          accommodation_type?: string | null
          booking_id?: string
          created_at?: string
          id?: string
          pet_id?: string
          rate_card_id?: string | null
          resource_id?: string | null
          sort_order?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_pets_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_pets_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_pets_rate_card_id_fkey"
            columns: ["rate_card_id"]
            isOneToOne: false
            referencedRelation: "hotel_rate_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_pets_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_pets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_photos: {
        Row: {
          booking_id: string
          caption: string | null
          created_at: string
          document_id: string | null
          id: string
          kind: Database["public"]["Enums"]["booking_photo_kind"]
          pet_id: string | null
          tenant_id: string
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          caption?: string | null
          created_at?: string
          document_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["booking_photo_kind"]
          pet_id?: string | null
          tenant_id: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          booking_id?: string
          caption?: string | null
          created_at?: string
          document_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["booking_photo_kind"]
          pet_id?: string | null
          tenant_id?: string
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_photos_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_photos_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_photos_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_requests: {
        Row: {
          admin_notes: string | null
          alternative_start_at_1: string | null
          alternative_start_at_2: string | null
          converted_booking_id: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          customer_notes: string | null
          id: string
          kind: Database["public"]["Enums"]["booking_request_kind"]
          pet_id: string | null
          preferred_end_at: string | null
          preferred_start_at: string | null
          related_booking_id: string | null
          request_payload: NonNullable<Json>
          reviewed_at: string | null
          reviewed_by: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          source: Database["public"]["Enums"]["booking_source"]
          status: Database["public"]["Enums"]["booking_request_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          alternative_start_at_1?: string | null
          alternative_start_at_2?: string | null
          converted_booking_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_notes?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["booking_request_kind"]
          pet_id?: string | null
          preferred_end_at?: string | null
          preferred_start_at?: string | null
          related_booking_id?: string | null
          request_payload?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          source: Database["public"]["Enums"]["booking_source"]
          status?: Database["public"]["Enums"]["booking_request_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admin_notes?: string | null
          alternative_start_at_1?: string | null
          alternative_start_at_2?: string | null
          converted_booking_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          customer_notes?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["booking_request_kind"]
          pet_id?: string | null
          preferred_end_at?: string | null
          preferred_start_at?: string | null
          related_booking_id?: string | null
          request_payload?: NonNullable<Json>
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_type?: Database["public"]["Enums"]["service_type"]
          source?: Database["public"]["Enums"]["booking_source"]
          status?: Database["public"]["Enums"]["booking_request_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_requests_converted_booking_id_fkey"
            columns: ["converted_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_related_booking_id_fkey"
            columns: ["related_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_requests_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_signoffs: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          profile_id: string | null
          signed_at: string
          signed_name: string
          summary_note: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          profile_id?: string | null
          signed_at?: string
          signed_name: string
          summary_note?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          profile_id?: string | null
          signed_at?: string
          signed_name?: string
          summary_note?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_signoffs_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_signoffs_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_signoffs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_status_events: {
        Row: {
          actor_user_id: string | null
          booking_id: string
          created_at: string
          event_kind: string
          from_status: Database["public"]["Enums"]["booking_status"] | null
          id: string
          note: string | null
          tenant_id: string
          to_status: Database["public"]["Enums"]["booking_status"]
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          booking_id: string
          created_at?: string
          event_kind?: string
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          note?: string | null
          tenant_id: string
          to_status: Database["public"]["Enums"]["booking_status"]
        }
        Update: {
          actor_user_id?: string | null
          booking_id?: string
          created_at?: string
          event_kind?: string
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          note?: string | null
          tenant_id?: string
          to_status?: Database["public"]["Enums"]["booking_status"]
        }
        Relationships: [
          {
            foreignKeyName: "booking_status_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_status_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          amendment_count: number
          assigned_staff_id: string | null
          booking_group_id: string | null
          booking_number: string
          booking_request_id: string | null
          cancellation_fee_note: string | null
          cancellation_fee_waived: boolean
          cancellation_fee_zar: number | null
          cancellation_reason: string | null
          closure_override: boolean
          created_at: string
          created_by: string | null
          customer_id: string
          deposit_invoice_id: string | null
          deposit_waived: boolean
          end_at: string | null
          end_date: string | null
          estimate_id: string | null
          id: string
          invoice_id: string | null
          invoice_review_needed: boolean
          invoice_review_reason: string | null
          link_kind: string | null
          notes_customer: string | null
          notes_internal: string | null
          parent_booking_id: string | null
          payment_hold_expires_at: string | null
          recurring_rule_id: string | null
          release_reason: string | null
          released_at: string | null
          requires_grooming: boolean
          requires_transport: boolean
          resource_id: string | null
          service_address_id: string | null
          service_address_text: string | null
          service_city: string | null
          service_place_id: string | null
          service_postcode: string | null
          service_suburb: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          shift_note: string | null
          source: Database["public"]["Enums"]["booking_source"] | null
          start_at: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["booking_status"]
          suppress_initial_emails: boolean
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vax_override_at: string | null
          vax_override_by: string | null
          vax_override_reason: string | null
        }
        ComputedFields: never
        Insert: {
          amendment_count?: number
          assigned_staff_id?: string | null
          booking_group_id?: string | null
          booking_number: string
          booking_request_id?: string | null
          cancellation_fee_note?: string | null
          cancellation_fee_waived?: boolean
          cancellation_fee_zar?: number | null
          cancellation_reason?: string | null
          closure_override?: boolean
          created_at?: string
          created_by?: string | null
          customer_id: string
          deposit_invoice_id?: string | null
          deposit_waived?: boolean
          end_at?: string | null
          end_date?: string | null
          estimate_id?: string | null
          id?: string
          invoice_id?: string | null
          invoice_review_needed?: boolean
          invoice_review_reason?: string | null
          link_kind?: string | null
          notes_customer?: string | null
          notes_internal?: string | null
          parent_booking_id?: string | null
          payment_hold_expires_at?: string | null
          recurring_rule_id?: string | null
          release_reason?: string | null
          released_at?: string | null
          requires_grooming?: boolean
          requires_transport?: boolean
          resource_id?: string | null
          service_address_id?: string | null
          service_address_text?: string | null
          service_city?: string | null
          service_place_id?: string | null
          service_postcode?: string | null
          service_suburb?: string | null
          service_type: Database["public"]["Enums"]["service_type"]
          shift_note?: string | null
          source?: Database["public"]["Enums"]["booking_source"] | null
          start_at?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          suppress_initial_emails?: boolean
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vax_override_at?: string | null
          vax_override_by?: string | null
          vax_override_reason?: string | null
        }
        Update: {
          amendment_count?: number
          assigned_staff_id?: string | null
          booking_group_id?: string | null
          booking_number?: string
          booking_request_id?: string | null
          cancellation_fee_note?: string | null
          cancellation_fee_waived?: boolean
          cancellation_fee_zar?: number | null
          cancellation_reason?: string | null
          closure_override?: boolean
          created_at?: string
          created_by?: string | null
          customer_id?: string
          deposit_invoice_id?: string | null
          deposit_waived?: boolean
          end_at?: string | null
          end_date?: string | null
          estimate_id?: string | null
          id?: string
          invoice_id?: string | null
          invoice_review_needed?: boolean
          invoice_review_reason?: string | null
          link_kind?: string | null
          notes_customer?: string | null
          notes_internal?: string | null
          parent_booking_id?: string | null
          payment_hold_expires_at?: string | null
          recurring_rule_id?: string | null
          release_reason?: string | null
          released_at?: string | null
          requires_grooming?: boolean
          requires_transport?: boolean
          resource_id?: string | null
          service_address_id?: string | null
          service_address_text?: string | null
          service_city?: string | null
          service_place_id?: string | null
          service_postcode?: string | null
          service_suburb?: string | null
          service_type?: Database["public"]["Enums"]["service_type"]
          shift_note?: string | null
          source?: Database["public"]["Enums"]["booking_source"] | null
          start_at?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          suppress_initial_emails?: boolean
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vax_override_at?: string | null
          vax_override_by?: string | null
          vax_override_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_assigned_staff_id_fkey"
            columns: ["assigned_staff_id"]
            isOneToOne: false
            referencedRelation: "tenant_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_booking_request_id_fkey"
            columns: ["booking_request_id"]
            isOneToOne: false
            referencedRelation: "booking_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_deposit_invoice_id_fkey"
            columns: ["deposit_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_estimate_id_fkey"
            columns: ["estimate_id"]
            isOneToOne: false
            referencedRelation: "estimates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_parent_booking_id_fkey"
            columns: ["parent_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_recurring_rule_id_fkey"
            columns: ["recurring_rule_id"]
            isOneToOne: false
            referencedRelation: "recurring_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_address_id_fkey"
            columns: ["service_address_id"]
            isOneToOne: false
            referencedRelation: "customer_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_vax_override_by_fkey"
            columns: ["vax_override_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      care_rounds: {
        Row: {
          booking_id: string
          created_at: string
          done_at: string
          done_by: string | null
          id: string
          note: string | null
          pet_id: string | null
          round_date: string
          round_kind: Database["public"]["Enums"]["care_round_kind"]
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          done_at?: string
          done_by?: string | null
          id?: string
          note?: string | null
          pet_id?: string | null
          round_date?: string
          round_kind: Database["public"]["Enums"]["care_round_kind"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          done_at?: string
          done_by?: string | null
          id?: string
          note?: string | null
          pet_id?: string | null
          round_date?: string
          round_kind?: Database["public"]["Enums"]["care_round_kind"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_rounds_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_rounds_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_rounds_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "care_rounds_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      closures: {
        Row: {
          bill_anyway: boolean
          created_at: string
          end_date: string
          id: string
          name: string
          notes: string | null
          services: string[]
          start_date: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bill_anyway?: boolean
          created_at?: string
          end_date: string
          id?: string
          name: string
          notes?: string | null
          services?: string[]
          start_date: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          bill_anyway?: boolean
          created_at?: string
          end_date?: string
          id?: string
          name?: string
          notes?: string | null
          services?: string[]
          start_date?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "closures_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comms_settings: {
        Row: {
          created_at: string
          from_email: string
          from_name: string
          quiet_end: string
          quiet_start: string
          reply_to: string | null
          sending_enabled: boolean
          sms_from: string | null
          tenant_id: string
          test_recipient: string | null
          test_recipient_allowlist: string[]
          timezone: string
          updated_at: string
          whatsapp_from: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_email?: string
          from_name?: string
          quiet_end?: string
          quiet_start?: string
          reply_to?: string | null
          sending_enabled?: boolean
          sms_from?: string | null
          tenant_id: string
          test_recipient?: string | null
          test_recipient_allowlist?: string[]
          timezone?: string
          updated_at?: string
          whatsapp_from?: string | null
        }
        Update: {
          created_at?: string
          from_email?: string
          from_name?: string
          quiet_end?: string
          quiet_start?: string
          reply_to?: string | null
          sending_enabled?: boolean
          sms_from?: string | null
          tenant_id?: string
          test_recipient?: string | null
          test_recipient_allowlist?: string[]
          timezone?: string
          updated_at?: string
          whatsapp_from?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comms_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_note_applications: {
        Row: {
          amount: number
          applied_at: string
          applied_by: string | null
          created_at: string
          credit_note_id: string
          id: string
          invoice_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          applied_at?: string
          applied_by?: string | null
          created_at?: string
          credit_note_id: string
          id?: string
          invoice_id: string
          tenant_id: string
        }
        Update: {
          amount?: number
          applied_at?: string
          applied_by?: string | null
          created_at?: string
          credit_note_id?: string
          id?: string
          invoice_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_note_applications_credit_note_id_fkey"
            columns: ["credit_note_id"]
            isOneToOne: false
            referencedRelation: "credit_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_note_applications_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_note_applications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_note_items: {
        Row: {
          created_at: string
          credit_note_id: string
          description: string
          id: string
          item_code: string | null
          line_total: number
          quantity: number
          sort_order: number
          tenant_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_note_id: string
          description: string
          id?: string
          item_code?: string | null
          line_total?: number
          quantity?: number
          sort_order?: number
          tenant_id: string
          unit_price?: number
        }
        Update: {
          created_at?: string
          credit_note_id?: string
          description?: string
          id?: string
          item_code?: string | null
          line_total?: number
          quantity?: number
          sort_order?: number
          tenant_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "credit_note_items_credit_note_id_fkey"
            columns: ["credit_note_id"]
            isOneToOne: false
            referencedRelation: "credit_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_note_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_notes: {
        Row: {
          amount_applied: number
          balance: number
          created_at: string
          created_by: string | null
          credit_note_number: string
          customer_id: string
          id: string
          invoice_id: string | null
          issue_date: string | null
          notes: string | null
          reason: string | null
          status: Database["public"]["Enums"]["credit_note_status"]
          subtotal: number
          tenant_id: string
          total: number
          updated_at: string
          updated_by: string | null
          xero_credit_note_id: string | null
          xero_credit_note_number: string | null
        }
        ComputedFields: never
        Insert: {
          amount_applied?: number
          balance?: number
          created_at?: string
          created_by?: string | null
          credit_note_number: string
          customer_id: string
          id?: string
          invoice_id?: string | null
          issue_date?: string | null
          notes?: string | null
          reason?: string | null
          status?: Database["public"]["Enums"]["credit_note_status"]
          subtotal?: number
          tenant_id: string
          total?: number
          updated_at?: string
          updated_by?: string | null
          xero_credit_note_id?: string | null
          xero_credit_note_number?: string | null
        }
        Update: {
          amount_applied?: number
          balance?: number
          created_at?: string
          created_by?: string | null
          credit_note_number?: string
          customer_id?: string
          id?: string
          invoice_id?: string | null
          issue_date?: string | null
          notes?: string | null
          reason?: string | null
          status?: Database["public"]["Enums"]["credit_note_status"]
          subtotal?: number
          tenant_id?: string
          total?: number
          updated_at?: string
          updated_by?: string | null
          xero_credit_note_id?: string | null
          xero_credit_note_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credit_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_notes_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credit_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          access_notes: string | null
          address_line_1: string | null
          address_line_2: string | null
          address_type: string | null
          city: string | null
          country_code: string
          created_at: string
          customer_id: string
          formatted_address: string | null
          gate_code: string | null
          google_place_id: string | null
          id: string
          is_mobile_grooming_address: boolean
          is_primary: boolean
          label: string
          latitude: number | null
          longitude: number | null
          parking_notes: string | null
          postcode: string | null
          province: string | null
          suburb: string | null
          tenant_id: string
          updated_at: string
          verification_error: string | null
          verification_failed_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_notes?: string | null
          address_line_1?: string | null
          address_line_2?: string | null
          address_type?: string | null
          city?: string | null
          country_code?: string
          created_at?: string
          customer_id: string
          formatted_address?: string | null
          gate_code?: string | null
          google_place_id?: string | null
          id?: string
          is_mobile_grooming_address?: boolean
          is_primary?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
          parking_notes?: string | null
          postcode?: string | null
          province?: string | null
          suburb?: string | null
          tenant_id: string
          updated_at?: string
          verification_error?: string | null
          verification_failed_at?: string | null
        }
        Update: {
          access_notes?: string | null
          address_line_1?: string | null
          address_line_2?: string | null
          address_type?: string | null
          city?: string | null
          country_code?: string
          created_at?: string
          customer_id?: string
          formatted_address?: string | null
          gate_code?: string | null
          google_place_id?: string | null
          id?: string
          is_mobile_grooming_address?: boolean
          is_primary?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
          parking_notes?: string | null
          postcode?: string | null
          province?: string | null
          suburb?: string | null
          tenant_id?: string
          updated_at?: string
          verification_error?: string | null
          verification_failed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_addresses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_consents: {
        Row: {
          accepted_at: string
          created_at: string
          customer_id: string
          id: string
          ip_address: unknown
          kind: string
          signature_name: string
          tenant_id: string
          user_agent: string | null
          version_id: string
          version_label: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          created_at?: string
          customer_id: string
          id?: string
          ip_address?: unknown
          kind: string
          signature_name: string
          tenant_id: string
          user_agent?: string | null
          version_id: string
          version_label: string
        }
        Update: {
          accepted_at?: string
          created_at?: string
          customer_id?: string
          id?: string
          ip_address?: unknown
          kind?: string
          signature_name?: string
          tenant_id?: string
          user_agent?: string | null
          version_id?: string
          version_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_consents_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_consents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_consents_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "tenant_terms_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_contacts: {
        Row: {
          created_at: string
          customer_id: string
          email: string | null
          full_name: string
          id: string
          mobile: string | null
          notes: string | null
          receives_emails: boolean
          relationship: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          email?: string | null
          full_name: string
          id?: string
          mobile?: string | null
          notes?: string | null
          receives_emails?: boolean
          relationship?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          email?: string | null
          full_name?: string
          id?: string
          mobile?: string | null
          notes?: string | null
          receives_emails?: boolean
          relationship?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_contacts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_contacts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_credit_ledger: {
        Row: {
          amount: number
          auto_applied: boolean
          created_at: string
          created_by: string | null
          currency: string
          customer_id: string
          entry_date: string
          entry_type: Database["public"]["Enums"]["customer_credit_entry_type"]
          id: string
          notes: string | null
          source_credit_note_id: string | null
          source_invoice_id: string | null
          source_payment_id: string | null
          source_refund_id: string | null
          tenant_id: string
          xero_amount: number | null
          xero_ref_id: string | null
          xero_sync_note: string | null
          xero_synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          auto_applied?: boolean
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id: string
          entry_date?: string
          entry_type: Database["public"]["Enums"]["customer_credit_entry_type"]
          id?: string
          notes?: string | null
          source_credit_note_id?: string | null
          source_invoice_id?: string | null
          source_payment_id?: string | null
          source_refund_id?: string | null
          tenant_id: string
          xero_amount?: number | null
          xero_ref_id?: string | null
          xero_sync_note?: string | null
          xero_synced_at?: string | null
        }
        Update: {
          amount?: number
          auto_applied?: boolean
          created_at?: string
          created_by?: string | null
          currency?: string
          customer_id?: string
          entry_date?: string
          entry_type?: Database["public"]["Enums"]["customer_credit_entry_type"]
          id?: string
          notes?: string | null
          source_credit_note_id?: string | null
          source_invoice_id?: string | null
          source_payment_id?: string | null
          source_refund_id?: string | null
          tenant_id?: string
          xero_amount?: number | null
          xero_ref_id?: string | null
          xero_sync_note?: string | null
          xero_synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_credit_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_credit_ledger_source_credit_note_id_fkey"
            columns: ["source_credit_note_id"]
            isOneToOne: false
            referencedRelation: "credit_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_credit_ledger_source_invoice_id_fkey"
            columns: ["source_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_credit_ledger_source_payment_id_fkey"
            columns: ["source_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_credit_ledger_source_refund_id_fkey"
            columns: ["source_refund_id"]
            isOneToOne: false
            referencedRelation: "payment_refunds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_notes: {
        Row: {
          alert: boolean
          author_profile_id: string | null
          body: string
          created_at: string
          customer_id: string
          id: string
          pinned: boolean
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alert?: boolean
          author_profile_id?: string | null
          body: string
          created_at?: string
          customer_id: string
          id?: string
          pinned?: boolean
          tenant_id: string
          updated_at?: string
        }
        Update: {
          alert?: boolean
          author_profile_id?: string | null
          body?: string
          created_at?: string
          customer_id?: string
          id?: string
          pinned?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_notes_author_profile_id_fkey"
            columns: ["author_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address_line_1: string | null
          address_line_2: string | null
          city: string | null
          collections_hold: boolean
          collections_hold_note: string | null
          consent_prompted_at: string | null
          created_at: string
          created_by: string | null
          customer_number: string
          customer_types: string[]
          customer_types_excluded: string[]
          email: string | null
          emergency_contact_mobile: string | null
          emergency_contact_name: string | null
          emergency_contact_relationship: string | null
          employer: string | null
          first_name: string | null
          full_name: string
          home_address: string | null
          id: string
          id_number: string | null
          import_batch: string | null
          import_source: string | null
          imported_at: string | null
          last_name: string | null
          legacy_customer_pet_count: number | null
          linked_profile_id: string | null
          mobile: string | null
          notes_internal: string | null
          notify_email: boolean
          notify_sms: boolean
          notify_whatsapp: boolean
          occupation: string | null
          phone_alt: string | null
          portal_access_enabled: boolean
          postcode: string | null
          preferred_groomer_resource_id: string | null
          province: string | null
          signup_status: string
          status: Database["public"]["Enums"]["customer_status"]
          suburb: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vet_clinic_address: string | null
          vet_clinic_contact: string | null
          vet_clinic_name: string | null
          work_address: string | null
          xero_customer_id: string | null
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string | null
          address_line_2?: string | null
          city?: string | null
          collections_hold?: boolean
          collections_hold_note?: string | null
          consent_prompted_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_number: string
          customer_types?: string[]
          customer_types_excluded?: string[]
          email?: string | null
          emergency_contact_mobile?: string | null
          emergency_contact_name?: string | null
          emergency_contact_relationship?: string | null
          employer?: string | null
          first_name?: string | null
          full_name: string
          home_address?: string | null
          id?: string
          id_number?: string | null
          import_batch?: string | null
          import_source?: string | null
          imported_at?: string | null
          last_name?: string | null
          legacy_customer_pet_count?: number | null
          linked_profile_id?: string | null
          mobile?: string | null
          notes_internal?: string | null
          notify_email?: boolean
          notify_sms?: boolean
          notify_whatsapp?: boolean
          occupation?: string | null
          phone_alt?: string | null
          portal_access_enabled?: boolean
          postcode?: string | null
          preferred_groomer_resource_id?: string | null
          province?: string | null
          signup_status?: string
          status?: Database["public"]["Enums"]["customer_status"]
          suburb?: string | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vet_clinic_address?: string | null
          vet_clinic_contact?: string | null
          vet_clinic_name?: string | null
          work_address?: string | null
          xero_customer_id?: string | null
        }
        Update: {
          address_line_1?: string | null
          address_line_2?: string | null
          city?: string | null
          collections_hold?: boolean
          collections_hold_note?: string | null
          consent_prompted_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_number?: string
          customer_types?: string[]
          customer_types_excluded?: string[]
          email?: string | null
          emergency_contact_mobile?: string | null
          emergency_contact_name?: string | null
          emergency_contact_relationship?: string | null
          employer?: string | null
          first_name?: string | null
          full_name?: string
          home_address?: string | null
          id?: string
          id_number?: string | null
          import_batch?: string | null
          import_source?: string | null
          imported_at?: string | null
          last_name?: string | null
          legacy_customer_pet_count?: number | null
          linked_profile_id?: string | null
          mobile?: string | null
          notes_internal?: string | null
          notify_email?: boolean
          notify_sms?: boolean
          notify_whatsapp?: boolean
          occupation?: string | null
          phone_alt?: string | null
          portal_access_enabled?: boolean
          postcode?: string | null
          preferred_groomer_resource_id?: string | null
          province?: string | null
          signup_status?: string
          status?: Database["public"]["Enums"]["customer_status"]
          suburb?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vet_clinic_address?: string | null
          vet_clinic_contact?: string | null
          vet_clinic_name?: string | null
          work_address?: string | null
          xero_customer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_linked_profile_id_fkey"
            columns: ["linked_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_preferred_groomer_resource_id_fkey"
            columns: ["preferred_groomer_resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_attendance: {
        Row: {
          attendance_date: string
          checked_in_at: string | null
          checked_in_by: string | null
          checked_out_at: string | null
          checked_out_by: string | null
          created_at: string
          customer_id: string
          expected: boolean
          id: string
          notes: string | null
          pet_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendance_date: string
          checked_in_at?: string | null
          checked_in_by?: string | null
          checked_out_at?: string | null
          checked_out_by?: string | null
          created_at?: string
          customer_id: string
          expected?: boolean
          id?: string
          notes?: string | null
          pet_id: string
          status?: Database["public"]["Enums"]["attendance_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          attendance_date?: string
          checked_in_at?: string | null
          checked_in_by?: string | null
          checked_out_at?: string | null
          checked_out_by?: string | null
          created_at?: string
          customer_id?: string
          expected?: boolean
          id?: string
          notes?: string | null
          pet_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daycare_attendance_checked_in_by_fkey"
            columns: ["checked_in_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_attendance_checked_out_by_fkey"
            columns: ["checked_out_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_attendance_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_attendance_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_attendance_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_catchup_credits: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string
          enrolment_id: string | null
          expires_on: string
          id: string
          missed_date: string
          notes: string | null
          pet_id: string | null
          reason: string
          status: string
          tenant_id: string
          updated_at: string
          used_booking_id: string | null
          used_on: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id: string
          enrolment_id?: string | null
          expires_on: string
          id?: string
          missed_date: string
          notes?: string | null
          pet_id?: string | null
          reason?: string
          status?: string
          tenant_id: string
          updated_at?: string
          used_booking_id?: string | null
          used_on?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string
          enrolment_id?: string | null
          expires_on?: string
          id?: string
          missed_date?: string
          notes?: string | null
          pet_id?: string | null
          reason?: string
          status?: string
          tenant_id?: string
          updated_at?: string
          used_booking_id?: string | null
          used_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daycare_catchup_credits_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_catchup_credits_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_catchup_credits_enrolment_id_fkey"
            columns: ["enrolment_id"]
            isOneToOne: false
            referencedRelation: "daycare_enrolments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_catchup_credits_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_catchup_credits_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_catchup_credits_used_booking_id_fkey"
            columns: ["used_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_day_notes: {
        Row: {
          author_profile_id: string | null
          body: string
          created_at: string
          customer_id: string | null
          handled_at: string | null
          handled_by: string | null
          id: string
          note_date: string
          office_flag: boolean
          pet_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_profile_id?: string | null
          body: string
          created_at?: string
          customer_id?: string | null
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          note_date?: string
          office_flag?: boolean
          pet_id: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          author_profile_id?: string | null
          body?: string
          created_at?: string
          customer_id?: string | null
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          note_date?: string
          office_flag?: boolean
          pet_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daycare_day_notes_author_profile_id_fkey"
            columns: ["author_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_day_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_day_notes_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_day_notes_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_day_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_day_swaps: {
        Row: {
          created_at: string
          created_by: string | null
          daycare_enrolment_id: string
          id: string
          new_date: string
          original_date: string
          pet_id: string
          reason: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          daycare_enrolment_id: string
          id?: string
          new_date: string
          original_date: string
          pet_id: string
          reason?: string | null
          status?: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          daycare_enrolment_id?: string
          id?: string
          new_date?: string
          original_date?: string
          pet_id?: string
          reason?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daycare_day_swaps_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_day_swaps_daycare_enrolment_id_fkey"
            columns: ["daycare_enrolment_id"]
            isOneToOne: false
            referencedRelation: "daycare_enrolments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_day_swaps_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_day_swaps_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_enrolments: {
        Row: {
          active: boolean
          assessment_booking_id: string | null
          assessment_waived: boolean
          created_at: string
          customer_id: string
          daycare_plan_id: string | null
          end_date: string | null
          end_reason: string | null
          id: string
          invoice_id: string | null
          monthly_price_override: number | null
          notes: string | null
          notice_given_at: string | null
          paused_from: string | null
          paused_to: string | null
          pet_id: string
          selected_days: string[]
          start_date: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          assessment_booking_id?: string | null
          assessment_waived?: boolean
          created_at?: string
          customer_id: string
          daycare_plan_id?: string | null
          end_date?: string | null
          end_reason?: string | null
          id?: string
          invoice_id?: string | null
          monthly_price_override?: number | null
          notes?: string | null
          notice_given_at?: string | null
          paused_from?: string | null
          paused_to?: string | null
          pet_id: string
          selected_days?: string[]
          start_date: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          assessment_booking_id?: string | null
          assessment_waived?: boolean
          created_at?: string
          customer_id?: string
          daycare_plan_id?: string | null
          end_date?: string | null
          end_reason?: string | null
          id?: string
          invoice_id?: string | null
          monthly_price_override?: number | null
          notes?: string | null
          notice_given_at?: string | null
          paused_from?: string | null
          paused_to?: string | null
          pet_id?: string
          selected_days?: string[]
          start_date?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daycare_enrolments_assessment_booking_id_fkey"
            columns: ["assessment_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_enrolments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_enrolments_daycare_plan_id_fkey"
            columns: ["daycare_plan_id"]
            isOneToOne: false
            referencedRelation: "daycare_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_enrolments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_enrolments_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_enrolments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_import_rows: {
        Row: {
          batch_id: string
          breed: string | null
          candidates: NonNullable<Json>
          commit_result: Json | null
          created_at: string
          days_per_week: number | null
          dog_full_name: string
          id: string
          match_confidence: number | null
          match_status: string
          matched_customer_id: string | null
          matched_pet_id: string | null
          notes: string | null
          owner_surname: string
          pet_first: string
          selected_days: string[]
          sex: string | null
          size: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          breed?: string | null
          candidates?: NonNullable<Json>
          commit_result?: Json | null
          created_at?: string
          days_per_week?: number | null
          dog_full_name: string
          id?: string
          match_confidence?: number | null
          match_status?: string
          matched_customer_id?: string | null
          matched_pet_id?: string | null
          notes?: string | null
          owner_surname: string
          pet_first: string
          selected_days?: string[]
          sex?: string | null
          size?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          batch_id?: string
          breed?: string | null
          candidates?: NonNullable<Json>
          commit_result?: Json | null
          created_at?: string
          days_per_week?: number | null
          dog_full_name?: string
          id?: string
          match_confidence?: number | null
          match_status?: string
          matched_customer_id?: string | null
          matched_pet_id?: string | null
          notes?: string | null
          owner_surname?: string
          pet_first?: string
          selected_days?: string[]
          sex?: string | null
          size?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daycare_import_rows_matched_customer_id_fkey"
            columns: ["matched_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_import_rows_matched_pet_id_fkey"
            columns: ["matched_pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daycare_import_rows_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_plans: {
        Row: {
          active: boolean
          billing_period: string
          created_at: string
          days_per_week: number | null
          free_grooms_per_month: number
          id: string
          name: string
          price: number | null
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          billing_period?: string
          created_at?: string
          days_per_week?: number | null
          free_grooms_per_month?: number
          id?: string
          name: string
          price?: number | null
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          billing_period?: string
          created_at?: string
          days_per_week?: number | null
          free_grooms_per_month?: number
          id?: string
          name?: string
          price?: number | null
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daycare_plans_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      daycare_workflow_settings: {
        Row: {
          arrival_window_end: string
          arrival_window_start: string
          auto_checkout_time: string
          block_unvaccinated: boolean
          created_at: string
          daily_capacity: number | null
          extra_dog_discount_pct: number
          id: string
          late_arrival_cutoff: string
          photo_gate_mode: string
          require_assessment: boolean
          saturday_existing_clients_only: boolean
          saturday_price_zar: number
          stay_play_default_collect_time: string
          stay_play_grace_minutes: number
          tenant_id: string
          trials_weekdays_only: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arrival_window_end?: string
          arrival_window_start?: string
          auto_checkout_time?: string
          block_unvaccinated?: boolean
          created_at?: string
          daily_capacity?: number | null
          extra_dog_discount_pct?: number
          id?: string
          late_arrival_cutoff?: string
          photo_gate_mode?: string
          require_assessment?: boolean
          saturday_existing_clients_only?: boolean
          saturday_price_zar?: number
          stay_play_default_collect_time?: string
          stay_play_grace_minutes?: number
          tenant_id: string
          trials_weekdays_only?: boolean
          updated_at?: string
        }
        Update: {
          arrival_window_end?: string
          arrival_window_start?: string
          auto_checkout_time?: string
          block_unvaccinated?: boolean
          created_at?: string
          daily_capacity?: number | null
          extra_dog_discount_pct?: number
          id?: string
          late_arrival_cutoff?: string
          photo_gate_mode?: string
          require_assessment?: boolean
          saturday_existing_clients_only?: boolean
          saturday_price_zar?: number
          stay_play_default_collect_time?: string
          stay_play_grace_minutes?: number
          tenant_id?: string
          trials_weekdays_only?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daycare_workflow_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      document_settings: {
        Row: {
          archive_grace_days: number
          auto_purge_enabled: boolean
          created_at: string
          default_retention_days: number
          max_upload_mb: number
          snap_expiry_minutes: number
          snap_max_files: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archive_grace_days?: number
          auto_purge_enabled?: boolean
          created_at?: string
          default_retention_days?: number
          max_upload_mb?: number
          snap_expiry_minutes?: number
          snap_max_files?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          archive_grace_days?: number
          auto_purge_enabled?: boolean
          created_at?: string
          default_retention_days?: number
          max_upload_mb?: number
          snap_expiry_minutes?: number
          snap_max_files?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          archive_reason: string | null
          archived_at: string | null
          booking_id: string | null
          booking_request_id: string | null
          checksum: string | null
          content_type: string | null
          created_at: string
          customer_id: string | null
          deleted_at: string | null
          expires_at: string | null
          file_name: string
          file_path: string | null
          file_size_bytes: number | null
          id: string
          invoice_id: string | null
          mime_type: string | null
          notes: string | null
          pet_id: string | null
          s3_bucket: string | null
          s3_key: string | null
          size_bytes: number | null
          status: Database["public"]["Enums"]["document_status"]
          storage_provider: string
          tenant_id: string
          type: string
          updated_at: string
          upload_session_id: string | null
          uploaded_by: string | null
          uploaded_by_profile_id: string | null
          uploaded_via: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          archive_reason?: string | null
          archived_at?: string | null
          booking_id?: string | null
          booking_request_id?: string | null
          checksum?: string | null
          content_type?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          file_name: string
          file_path?: string | null
          file_size_bytes?: number | null
          id?: string
          invoice_id?: string | null
          mime_type?: string | null
          notes?: string | null
          pet_id?: string | null
          s3_bucket?: string | null
          s3_key?: string | null
          size_bytes?: number | null
          status?: Database["public"]["Enums"]["document_status"]
          storage_provider?: string
          tenant_id: string
          type: string
          updated_at?: string
          upload_session_id?: string | null
          uploaded_by?: string | null
          uploaded_by_profile_id?: string | null
          uploaded_via?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          archive_reason?: string | null
          archived_at?: string | null
          booking_id?: string | null
          booking_request_id?: string | null
          checksum?: string | null
          content_type?: string | null
          created_at?: string
          customer_id?: string | null
          deleted_at?: string | null
          expires_at?: string | null
          file_name?: string
          file_path?: string | null
          file_size_bytes?: number | null
          id?: string
          invoice_id?: string | null
          mime_type?: string | null
          notes?: string | null
          pet_id?: string | null
          s3_bucket?: string | null
          s3_key?: string | null
          size_bytes?: number | null
          status?: Database["public"]["Enums"]["document_status"]
          storage_provider?: string
          tenant_id?: string
          type?: string
          updated_at?: string
          upload_session_id?: string | null
          uploaded_by?: string | null
          uploaded_by_profile_id?: string | null
          uploaded_via?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_booking_request_id_fkey"
            columns: ["booking_request_id"]
            isOneToOne: false
            referencedRelation: "booking_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_upload_session_id_fkey"
            columns: ["upload_session_id"]
            isOneToOne: false
            referencedRelation: "upload_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_uploaded_by_profile_id_fkey"
            columns: ["uploaded_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dog_breeds: {
        Row: {
          active: boolean
          created_at: string
          id: string
          is_power_breed: boolean
          name: string
          size_band: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          is_power_breed?: boolean
          name: string
          size_band: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          is_power_breed?: boolean
          name?: string
          size_band?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_log: {
        Row: {
          attachments: Json | null
          body_html: string | null
          body_text: string | null
          booking_id: string | null
          booking_request_id: string | null
          cc_email: string | null
          created_at: string
          created_by: string | null
          customer_id: string | null
          error_message: string | null
          estimate_id: string | null
          from_email: string | null
          id: string
          invoice_id: string | null
          notification_event_id: string | null
          provider_message_id: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["email_status"]
          subject: string
          template_code: string | null
          tenant_id: string
          to_email: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          body_html?: string | null
          body_text?: string | null
          booking_id?: string | null
          booking_request_id?: string | null
          cc_email?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          error_message?: string | null
          estimate_id?: string | null
          from_email?: string | null
          id?: string
          invoice_id?: string | null
          notification_event_id?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_status"]
          subject: string
          template_code?: string | null
          tenant_id: string
          to_email: string
        }
        Update: {
          attachments?: Json | null
          body_html?: string | null
          body_text?: string | null
          booking_id?: string | null
          booking_request_id?: string | null
          cc_email?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          error_message?: string | null
          estimate_id?: string | null
          from_email?: string | null
          id?: string
          invoice_id?: string | null
          notification_event_id?: string | null
          provider_message_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_status"]
          subject?: string
          template_code?: string | null
          tenant_id?: string
          to_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_log_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_booking_request_id_fkey"
            columns: ["booking_request_id"]
            isOneToOne: false
            referencedRelation: "booking_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_estimate_id_fkey"
            columns: ["estimate_id"]
            isOneToOne: false
            referencedRelation: "estimates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          active: boolean
          code: string
          created_at: string
          html_template: string
          id: string
          name: string
          subject_template: string
          tenant_id: string | null
          text_template: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          html_template: string
          id?: string
          name: string
          subject_template: string
          tenant_id?: string | null
          text_template?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          html_template?: string
          id?: string
          name?: string
          subject_template?: string
          tenant_id?: string | null
          text_template?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      email_transport_settings: {
        Row: {
          created_at: string
          from_email: string | null
          from_name: string | null
          last_test_at: string | null
          last_test_error: string | null
          last_test_ok: boolean | null
          provider: string
          reply_to: string | null
          smtp_host: string | null
          smtp_password: string | null
          smtp_port: number | null
          smtp_secure: string
          smtp_username: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_email?: string | null
          from_name?: string | null
          last_test_at?: string | null
          last_test_error?: string | null
          last_test_ok?: boolean | null
          provider?: string
          reply_to?: string | null
          smtp_host?: string | null
          smtp_password?: string | null
          smtp_port?: number | null
          smtp_secure?: string
          smtp_username?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          from_email?: string | null
          from_name?: string | null
          last_test_at?: string | null
          last_test_error?: string | null
          last_test_ok?: boolean | null
          provider?: string
          reply_to?: string | null
          smtp_host?: string | null
          smtp_password?: string | null
          smtp_port?: number | null
          smtp_secure?: string
          smtp_username?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_transport_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_contacts: {
        Row: {
          created_at: string
          customer_id: string
          email: string | null
          full_name: string
          id: string
          mobile: string | null
          relationship: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          email?: string | null
          full_name: string
          id?: string
          mobile?: string | null
          relationship?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          email?: string | null
          full_name?: string
          id?: string
          mobile?: string | null
          relationship?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_contacts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_contacts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      estimate_items: {
        Row: {
          booking_id: string | null
          created_at: string
          description: string
          estimate_id: string
          id: string
          line_total: number
          product_id: string | null
          quantity: number
          sort_order: number
          source_id: string | null
          source_type: string | null
          tenant_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          description: string
          estimate_id: string
          id?: string
          line_total?: number
          product_id?: string | null
          quantity?: number
          sort_order?: number
          source_id?: string | null
          source_type?: string | null
          tenant_id: string
          unit_price?: number
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          description?: string
          estimate_id?: string
          id?: string
          line_total?: number
          product_id?: string | null
          quantity?: number
          sort_order?: number
          source_id?: string | null
          source_type?: string | null
          tenant_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "estimate_items_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimate_items_estimate_id_fkey"
            columns: ["estimate_id"]
            isOneToOne: false
            referencedRelation: "estimates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimate_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimate_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      estimates: {
        Row: {
          accepted_at: string | null
          accommodation_type: string | null
          booking_id: string | null
          converted_invoice_id: string | null
          created_at: string
          created_by: string | null
          created_via: string | null
          customer_id: string
          declined_at: string | null
          end_at: string | null
          enrolment_id: string | null
          estimate_number: string
          expiry_date: string | null
          extras: NonNullable<Json>
          hold_expires_at: string | null
          hold_until: string | null
          id: string
          issue_date: string | null
          notes: string | null
          pdf_path: string | null
          pet_ids: string[]
          public_token: string
          sent_at: string | null
          service_type: Database["public"]["Enums"]["service_type"] | null
          start_at: string | null
          status: Database["public"]["Enums"]["billing_status"]
          subtotal: number
          tenant_id: string
          total: number
          updated_at: string
          updated_by: string | null
          xero_quote_id: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accommodation_type?: string | null
          booking_id?: string | null
          converted_invoice_id?: string | null
          created_at?: string
          created_by?: string | null
          created_via?: string | null
          customer_id: string
          declined_at?: string | null
          end_at?: string | null
          enrolment_id?: string | null
          estimate_number: string
          expiry_date?: string | null
          extras?: NonNullable<Json>
          hold_expires_at?: string | null
          hold_until?: string | null
          id?: string
          issue_date?: string | null
          notes?: string | null
          pdf_path?: string | null
          pet_ids?: string[]
          public_token?: string
          sent_at?: string | null
          service_type?: Database["public"]["Enums"]["service_type"] | null
          start_at?: string | null
          status?: Database["public"]["Enums"]["billing_status"]
          subtotal?: number
          tenant_id: string
          total?: number
          updated_at?: string
          updated_by?: string | null
          xero_quote_id?: string | null
        }
        Update: {
          accepted_at?: string | null
          accommodation_type?: string | null
          booking_id?: string | null
          converted_invoice_id?: string | null
          created_at?: string
          created_by?: string | null
          created_via?: string | null
          customer_id?: string
          declined_at?: string | null
          end_at?: string | null
          enrolment_id?: string | null
          estimate_number?: string
          expiry_date?: string | null
          extras?: NonNullable<Json>
          hold_expires_at?: string | null
          hold_until?: string | null
          id?: string
          issue_date?: string | null
          notes?: string | null
          pdf_path?: string | null
          pet_ids?: string[]
          public_token?: string
          sent_at?: string | null
          service_type?: Database["public"]["Enums"]["service_type"] | null
          start_at?: string | null
          status?: Database["public"]["Enums"]["billing_status"]
          subtotal?: number
          tenant_id?: string
          total?: number
          updated_at?: string
          updated_by?: string | null
          xero_quote_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estimates_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_converted_invoice_id_fkey"
            columns: ["converted_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_enrolment_id_fkey"
            columns: ["enrolment_id"]
            isOneToOne: false
            referencedRelation: "daycare_enrolments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estimates_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      form_submissions: {
        Row: {
          booking_request_id: string | null
          created_at: string
          customer_id: string | null
          error_message: string | null
          form_type: string
          id: string
          payload: NonNullable<Json>
          pet_id: string | null
          processed_at: string | null
          source: Database["public"]["Enums"]["booking_source"]
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          booking_request_id?: string | null
          created_at?: string
          customer_id?: string | null
          error_message?: string | null
          form_type: string
          id?: string
          payload: NonNullable<Json>
          pet_id?: string | null
          processed_at?: string | null
          source?: Database["public"]["Enums"]["booking_source"]
          status?: string
          tenant_id: string
        }
        Update: {
          booking_request_id?: string | null
          created_at?: string
          customer_id?: string | null
          error_message?: string | null
          form_type?: string
          id?: string
          payload?: NonNullable<Json>
          pet_id?: string | null
          processed_at?: string | null
          source?: Database["public"]["Enums"]["booking_source"]
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "form_submissions_booking_request_id_fkey"
            columns: ["booking_request_id"]
            isOneToOne: false
            referencedRelation: "booking_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_submissions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_submissions_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_submissions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_addons: {
        Row: {
          active: boolean
          bookable_standalone: boolean
          code: string
          created_at: string
          duration_minutes: number
          id: string
          kind: string
          name: string
          price_zar: number
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          bookable_standalone?: boolean
          code: string
          created_at?: string
          duration_minutes?: number
          id?: string
          kind: string
          name: string
          price_zar: number
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          bookable_standalone?: boolean
          code?: string
          created_at?: string
          duration_minutes?: number
          id?: string
          kind?: string
          name?: string
          price_zar?: number
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_addons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_booking_addons: {
        Row: {
          addon_code: string
          addon_id: string | null
          addon_name: string
          booking_id: string
          created_at: string
          id: string
          note: string | null
          price_zar_snapshot: number
          qty: number
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          addon_code: string
          addon_id?: string | null
          addon_name: string
          booking_id: string
          created_at?: string
          id?: string
          note?: string | null
          price_zar_snapshot: number
          qty?: number
          tenant_id: string
        }
        Update: {
          addon_code?: string
          addon_id?: string | null
          addon_name?: string
          booking_id?: string
          created_at?: string
          id?: string
          note?: string | null
          price_zar_snapshot?: number
          qty?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_booking_addons_addon_id_fkey"
            columns: ["addon_id"]
            isOneToOne: false
            referencedRelation: "grooming_addons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_addons_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_addons_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_booking_details: {
        Row: {
          actual_end_at: string | null
          actual_start_at: string | null
          booking_id: string
          cancellation_fee_waived: boolean
          cancellation_fee_zar: number
          cancellation_waive_reason: string | null
          created_at: string
          duration_minutes: number | null
          finished_by_kiosk_staff_id: string | null
          groomer_name: string | null
          grooming_mode: string
          grooming_notes: string | null
          hotel_checkout_discount_pct: number
          id: string
          loyalty_free_groom: boolean
          matted_surcharge_zar: number | null
          overtime_minutes: number
          package_id: string | null
          pensioner_discount: boolean
          pensioner_discount_applied: boolean
          recurring: boolean
          sedation_consent_at: string | null
          sedation_consent_channel: string | null
          sedation_consent_note: string | null
          sedation_consent_state: string
          sedation_surcharge_zar: number | null
          service_package: string | null
          started_by_kiosk_staff_id: string | null
          stay_and_play_after: boolean
          surcharge_amount: number
          tenant_id: string
          travel_fee: number
          updated_at: string
          visit_discount_pct: number | null
          visit_discount_reason: string | null
          visit_discount_zar: number
        }
        ComputedFields: never
        Insert: {
          actual_end_at?: string | null
          actual_start_at?: string | null
          booking_id: string
          cancellation_fee_waived?: boolean
          cancellation_fee_zar?: number
          cancellation_waive_reason?: string | null
          created_at?: string
          duration_minutes?: number | null
          finished_by_kiosk_staff_id?: string | null
          groomer_name?: string | null
          grooming_mode: string
          grooming_notes?: string | null
          hotel_checkout_discount_pct?: number
          id?: string
          loyalty_free_groom?: boolean
          matted_surcharge_zar?: number | null
          overtime_minutes?: number
          package_id?: string | null
          pensioner_discount?: boolean
          pensioner_discount_applied?: boolean
          recurring?: boolean
          sedation_consent_at?: string | null
          sedation_consent_channel?: string | null
          sedation_consent_note?: string | null
          sedation_consent_state?: string
          sedation_surcharge_zar?: number | null
          service_package?: string | null
          started_by_kiosk_staff_id?: string | null
          stay_and_play_after?: boolean
          surcharge_amount?: number
          tenant_id: string
          travel_fee?: number
          updated_at?: string
          visit_discount_pct?: number | null
          visit_discount_reason?: string | null
          visit_discount_zar?: number
        }
        Update: {
          actual_end_at?: string | null
          actual_start_at?: string | null
          booking_id?: string
          cancellation_fee_waived?: boolean
          cancellation_fee_zar?: number
          cancellation_waive_reason?: string | null
          created_at?: string
          duration_minutes?: number | null
          finished_by_kiosk_staff_id?: string | null
          groomer_name?: string | null
          grooming_mode?: string
          grooming_notes?: string | null
          hotel_checkout_discount_pct?: number
          id?: string
          loyalty_free_groom?: boolean
          matted_surcharge_zar?: number | null
          overtime_minutes?: number
          package_id?: string | null
          pensioner_discount?: boolean
          pensioner_discount_applied?: boolean
          recurring?: boolean
          sedation_consent_at?: string | null
          sedation_consent_channel?: string | null
          sedation_consent_note?: string | null
          sedation_consent_state?: string
          sedation_surcharge_zar?: number | null
          service_package?: string | null
          started_by_kiosk_staff_id?: string | null
          stay_and_play_after?: boolean
          surcharge_amount?: number
          tenant_id?: string
          travel_fee?: number
          updated_at?: string
          visit_discount_pct?: number | null
          visit_discount_reason?: string | null
          visit_discount_zar?: number
        }
        Relationships: [
          {
            foreignKeyName: "grooming_booking_details_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_details_finished_by_kiosk_staff_id_fkey"
            columns: ["finished_by_kiosk_staff_id"]
            isOneToOne: false
            referencedRelation: "grooming_kiosk_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_details_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "grooming_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_details_started_by_kiosk_staff_id_fkey"
            columns: ["started_by_kiosk_staff_id"]
            isOneToOne: false
            referencedRelation: "grooming_kiosk_staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_details_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_booking_instructions: {
        Row: {
          booking_id: string
          created_at: string
          medical_flags: string[]
          notes: string | null
          reference_photo_path: string | null
          selections: NonNullable<Json>
          style_id: string | null
          tenant_id: string
          told_office_to_call: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          medical_flags?: string[]
          notes?: string | null
          reference_photo_path?: string | null
          selections?: NonNullable<Json>
          style_id?: string | null
          tenant_id: string
          told_office_to_call?: string | null
          updated_at?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          medical_flags?: string[]
          notes?: string | null
          reference_photo_path?: string | null
          selections?: NonNullable<Json>
          style_id?: string | null
          tenant_id?: string
          told_office_to_call?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_booking_instructions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_instructions_style_id_fkey"
            columns: ["style_id"]
            isOneToOne: false
            referencedRelation: "grooming_boutique_styles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_booking_instructions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_boutique_styles: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          image_path: string | null
          medical_flags: string[]
          name: string
          notes: string | null
          selections: NonNullable<Json>
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          medical_flags?: string[]
          name: string
          notes?: string | null
          selections?: NonNullable<Json>
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          image_path?: string | null
          medical_flags?: string[]
          name?: string
          notes?: string | null
          selections?: NonNullable<Json>
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_boutique_styles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_day_numbers: {
        Row: {
          created_at: string
          family_key: string
          service_day: string
          tenant_id: string
          waiting_number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_key: string
          service_day: string
          tenant_id: string
          waiting_number: number
        }
        Update: {
          created_at?: string
          family_key?: string
          service_day?: string
          tenant_id?: string
          waiting_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "grooming_day_numbers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_instruction_groups: {
        Row: {
          active: boolean
          code: string
          colour: string | null
          created_at: string
          icon: string | null
          id: string
          is_medical: boolean
          kind: string
          label: string
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          colour?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_medical?: boolean
          kind?: string
          label: string
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          colour?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          is_medical?: boolean
          kind?: string
          label?: string
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_instruction_groups_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_instruction_options: {
        Row: {
          active: boolean
          addon_code: string | null
          code: string
          created_at: string
          group_id: string
          id: string
          is_alert: boolean
          label: string
          no_action: boolean
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          addon_code?: string | null
          code: string
          created_at?: string
          group_id: string
          id?: string
          is_alert?: boolean
          label: string
          no_action?: boolean
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          addon_code?: string | null
          code?: string
          created_at?: string
          group_id?: string
          id?: string
          is_alert?: boolean
          label?: string
          no_action?: boolean
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_instruction_options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "grooming_instruction_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_instruction_options_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_kiosk_staff: {
        Row: {
          active: boolean
          created_at: string
          display_name: string
          id: string
          pin_hash: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          display_name: string
          id?: string
          pin_hash?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          display_name?: string
          id?: string
          pin_hash?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_kiosk_staff_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_packages: {
        Row: {
          active: boolean
          code: string
          created_at: string
          expected_minutes: number
          id: string
          name: string
          package_type: string
          price_zar: number
          size_band: string | null
          sort_order: number
          species: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          expected_minutes?: number
          id?: string
          name: string
          package_type: string
          price_zar: number
          size_band?: string | null
          sort_order?: number
          species: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          expected_minutes?: number
          id?: string
          name?: string
          package_type?: string
          price_zar?: number
          size_band?: string | null
          sort_order?: number
          species?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_packages_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_route_runs: {
        Row: {
          applied_at: string | null
          applied_by: string | null
          created_at: string
          created_by: string | null
          google_request_metadata: Json | null
          google_response_summary: Json | null
          id: string
          route_date: string
          status: string
          tenant_id: string
          total_distance_meters: number | null
          total_travel_seconds: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string | null
          applied_by?: string | null
          created_at?: string
          created_by?: string | null
          google_request_metadata?: Json | null
          google_response_summary?: Json | null
          id?: string
          route_date: string
          status?: string
          tenant_id: string
          total_distance_meters?: number | null
          total_travel_seconds?: number | null
          updated_at?: string
        }
        Update: {
          applied_at?: string | null
          applied_by?: string | null
          created_at?: string
          created_by?: string | null
          google_request_metadata?: Json | null
          google_response_summary?: Json | null
          id?: string
          route_date?: string
          status?: string
          tenant_id?: string
          total_distance_meters?: number | null
          total_travel_seconds?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_route_runs_applied_by_fkey"
            columns: ["applied_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_route_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_route_runs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_route_stops: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          planned_arrival: string | null
          planned_departure: string | null
          resource_id: string
          route_run_id: string
          stop_sequence: number
          tenant_id: string
          travel_distance_meters: number | null
          travel_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          planned_arrival?: string | null
          planned_departure?: string | null
          resource_id: string
          route_run_id: string
          stop_sequence: number
          tenant_id: string
          travel_distance_meters?: number | null
          travel_seconds?: number | null
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          planned_arrival?: string | null
          planned_departure?: string | null
          resource_id?: string
          route_run_id?: string
          stop_sequence?: number
          tenant_id?: string
          travel_distance_meters?: number | null
          travel_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "grooming_route_stops_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_route_stops_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_route_stops_route_run_id_fkey"
            columns: ["route_run_id"]
            isOneToOne: false
            referencedRelation: "grooming_route_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grooming_route_stops_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      grooming_workflow_settings: {
        Row: {
          after_grooming_stay_play_zar: number
          cancellation_fee_pct: number
          cancellation_notice_hours: number
          created_at: string
          daycare_enrolled_discount_pct: number
          default_mobile_travel_fee_zar: number
          id: string
          manual_discount_enabled: boolean
          manual_discount_max_pct: number
          matted_rate_per_15min_zar: number
          min_lead_hours: number
          overtime_threshold_minutes: number
          payment_hold_hours: number
          pensioner_discount_days: number[]
          pensioner_discount_pct: number
          photo_gate_mode: string
          pickup_dropoff_fee_zar: number
          puppy_discount_pct: number
          puppy_half_price_max_months: number
          rebook_nudge_enabled: boolean
          rebook_weeks_max: number
          rebook_weeks_min: number
          require_payment_to_confirm: boolean
          require_prepayment_short_notice: boolean
          sedation_default_fee_zar: number
          sedation_enabled: boolean
          sedation_fasting_hours: number
          sedation_instructions_md: string | null
          sedation_vet_location: string | null
          senior_pet_age_years: number
          senior_vet_check_mode: string
          tenant_id: string
          updated_at: string
          vax_gate_mode: string
        }
        ComputedFields: never
        Insert: {
          after_grooming_stay_play_zar?: number
          cancellation_fee_pct?: number
          cancellation_notice_hours?: number
          created_at?: string
          daycare_enrolled_discount_pct?: number
          default_mobile_travel_fee_zar?: number
          id?: string
          manual_discount_enabled?: boolean
          manual_discount_max_pct?: number
          matted_rate_per_15min_zar?: number
          min_lead_hours?: number
          overtime_threshold_minutes?: number
          payment_hold_hours?: number
          pensioner_discount_days?: number[]
          pensioner_discount_pct?: number
          photo_gate_mode?: string
          pickup_dropoff_fee_zar?: number
          puppy_discount_pct?: number
          puppy_half_price_max_months?: number
          rebook_nudge_enabled?: boolean
          rebook_weeks_max?: number
          rebook_weeks_min?: number
          require_payment_to_confirm?: boolean
          require_prepayment_short_notice?: boolean
          sedation_default_fee_zar?: number
          sedation_enabled?: boolean
          sedation_fasting_hours?: number
          sedation_instructions_md?: string | null
          sedation_vet_location?: string | null
          senior_pet_age_years?: number
          senior_vet_check_mode?: string
          tenant_id: string
          updated_at?: string
          vax_gate_mode?: string
        }
        Update: {
          after_grooming_stay_play_zar?: number
          cancellation_fee_pct?: number
          cancellation_notice_hours?: number
          created_at?: string
          daycare_enrolled_discount_pct?: number
          default_mobile_travel_fee_zar?: number
          id?: string
          manual_discount_enabled?: boolean
          manual_discount_max_pct?: number
          matted_rate_per_15min_zar?: number
          min_lead_hours?: number
          overtime_threshold_minutes?: number
          payment_hold_hours?: number
          pensioner_discount_days?: number[]
          pensioner_discount_pct?: number
          photo_gate_mode?: string
          pickup_dropoff_fee_zar?: number
          puppy_discount_pct?: number
          puppy_half_price_max_months?: number
          rebook_nudge_enabled?: boolean
          rebook_weeks_max?: number
          rebook_weeks_min?: number
          require_payment_to_confirm?: boolean
          require_prepayment_short_notice?: boolean
          sedation_default_fee_zar?: number
          sedation_enabled?: boolean
          sedation_fasting_hours?: number
          sedation_instructions_md?: string | null
          sedation_vet_location?: string | null
          senior_pet_age_years?: number
          senior_vet_check_mode?: string
          tenant_id?: string
          updated_at?: string
          vax_gate_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "grooming_workflow_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_booking_details: {
        Row: {
          accommodation_type: string | null
          additional_notes: string | null
          agreed_collection_time: string | null
          belongings_notes: string | null
          booking_id: string
          check_in_window: string | null
          check_out_window: string | null
          created_at: string
          discount_amount_zar: number
          discount_mode: string
          discount_pct: number
          discount_reason: string | null
          dropoff_required: boolean
          emergency_notes: string | null
          feeding_instructions: string | null
          form_received_at: string | null
          form_submission_id: string | null
          grooming_instructions: string | null
          grooming_required: boolean
          id: string
          medication_instructions: string | null
          pickup_required: boolean
          separate_rooms: boolean
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accommodation_type?: string | null
          additional_notes?: string | null
          agreed_collection_time?: string | null
          belongings_notes?: string | null
          booking_id: string
          check_in_window?: string | null
          check_out_window?: string | null
          created_at?: string
          discount_amount_zar?: number
          discount_mode?: string
          discount_pct?: number
          discount_reason?: string | null
          dropoff_required?: boolean
          emergency_notes?: string | null
          feeding_instructions?: string | null
          form_received_at?: string | null
          form_submission_id?: string | null
          grooming_instructions?: string | null
          grooming_required?: boolean
          id?: string
          medication_instructions?: string | null
          pickup_required?: boolean
          separate_rooms?: boolean
          tenant_id: string
          updated_at?: string
        }
        Update: {
          accommodation_type?: string | null
          additional_notes?: string | null
          agreed_collection_time?: string | null
          belongings_notes?: string | null
          booking_id?: string
          check_in_window?: string | null
          check_out_window?: string | null
          created_at?: string
          discount_amount_zar?: number
          discount_mode?: string
          discount_pct?: number
          discount_reason?: string | null
          dropoff_required?: boolean
          emergency_notes?: string | null
          feeding_instructions?: string | null
          form_received_at?: string | null
          form_submission_id?: string | null
          grooming_instructions?: string | null
          grooming_required?: boolean
          id?: string
          medication_instructions?: string | null
          pickup_required?: boolean
          separate_rooms?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_booking_details_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_booking_details_form_submission_id_fkey"
            columns: ["form_submission_id"]
            isOneToOne: false
            referencedRelation: "form_submissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_booking_details_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_booking_reviews: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          booking_id: string
          checklist: NonNullable<Json>
          collection_time: string | null
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          customer_message: string | null
          estimate_id: string | null
          id: string
          override_reason: string | null
          payment_percent_override: number | null
          tenant_id: string
          updated_at: string
          verified_payment_id: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          booking_id: string
          checklist?: NonNullable<Json>
          collection_time?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          customer_message?: string | null
          estimate_id?: string | null
          id?: string
          override_reason?: string | null
          payment_percent_override?: number | null
          tenant_id: string
          updated_at?: string
          verified_payment_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          booking_id?: string
          checklist?: NonNullable<Json>
          collection_time?: string | null
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          customer_message?: string | null
          estimate_id?: string | null
          id?: string
          override_reason?: string | null
          payment_percent_override?: number | null
          tenant_id?: string
          updated_at?: string
          verified_payment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hotel_booking_reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_booking_reviews_estimate_id_fkey"
            columns: ["estimate_id"]
            isOneToOne: false
            referencedRelation: "estimates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_booking_reviews_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_booking_reviews_verified_payment_id_fkey"
            columns: ["verified_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_booking_surcharges: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          price_override_zar: number | null
          quantity: number
          quantity_basis: string
          surcharge_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          price_override_zar?: number | null
          quantity?: number
          quantity_basis?: string
          surcharge_id: string
          tenant_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          price_override_zar?: number | null
          quantity?: number
          quantity_basis?: string
          surcharge_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_booking_surcharges_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_booking_surcharges_surcharge_id_fkey"
            columns: ["surcharge_id"]
            isOneToOne: false
            referencedRelation: "hotel_surcharges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_booking_surcharges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_daycare_credits: {
        Row: {
          amount_zar: number
          applied_invoice_id: string | null
          booking_id: string
          created_at: string
          customer_id: string
          daily_rate_zar: number
          enrolment_id: string | null
          id: string
          nights: number
          pet_id: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_zar?: number
          applied_invoice_id?: string | null
          booking_id: string
          created_at?: string
          customer_id: string
          daily_rate_zar?: number
          enrolment_id?: string | null
          id?: string
          nights?: number
          pet_id?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          amount_zar?: number
          applied_invoice_id?: string | null
          booking_id?: string
          created_at?: string
          customer_id?: string
          daily_rate_zar?: number
          enrolment_id?: string | null
          id?: string
          nights?: number
          pet_id?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_daycare_credits_applied_invoice_id_fkey"
            columns: ["applied_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_daycare_credits_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_daycare_credits_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_daycare_credits_enrolment_id_fkey"
            columns: ["enrolment_id"]
            isOneToOne: false
            referencedRelation: "daycare_enrolments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_daycare_credits_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_daycare_credits_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_desk_prep: {
        Row: {
          booking_id: string
          checkin_card: boolean
          gift: boolean
          notes: string | null
          ribbon_made: boolean
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          checkin_card?: boolean
          gift?: boolean
          notes?: string | null
          ribbon_made?: boolean
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          booking_id?: string
          checkin_card?: boolean
          gift?: boolean
          notes?: string | null
          ribbon_made?: boolean
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hotel_desk_prep_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_grooming_requests: {
        Row: {
          addon_ids: string[]
          billed_invoice_id: string | null
          created_at: string
          customer_id: string | null
          customer_notes: string | null
          daycare_free_groom_applied: boolean
          daycare_free_groom_day: string | null
          decline_reason: string | null
          grooming_booking_id: string | null
          handled_by: string | null
          hotel_booking_id: string
          id: string
          is_additional: boolean
          package_id: string | null
          pet_id: string | null
          pet_name: string | null
          scheduled_at: string | null
          status: string
          tenant_id: string
          updated_at: string
          use_daycare_free_groom: boolean
          window_end: string | null
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          addon_ids?: string[]
          billed_invoice_id?: string | null
          created_at?: string
          customer_id?: string | null
          customer_notes?: string | null
          daycare_free_groom_applied?: boolean
          daycare_free_groom_day?: string | null
          decline_reason?: string | null
          grooming_booking_id?: string | null
          handled_by?: string | null
          hotel_booking_id: string
          id?: string
          is_additional?: boolean
          package_id?: string | null
          pet_id?: string | null
          pet_name?: string | null
          scheduled_at?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
          use_daycare_free_groom?: boolean
          window_end?: string | null
          window_start?: string | null
        }
        Update: {
          addon_ids?: string[]
          billed_invoice_id?: string | null
          created_at?: string
          customer_id?: string | null
          customer_notes?: string | null
          daycare_free_groom_applied?: boolean
          daycare_free_groom_day?: string | null
          decline_reason?: string | null
          grooming_booking_id?: string | null
          handled_by?: string | null
          hotel_booking_id?: string
          id?: string
          is_additional?: boolean
          package_id?: string | null
          pet_id?: string | null
          pet_name?: string | null
          scheduled_at?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
          use_daycare_free_groom?: boolean
          window_end?: string | null
          window_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hotel_grooming_requests_billed_invoice_id_fkey"
            columns: ["billed_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_grooming_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_grooming_requests_grooming_booking_id_fkey"
            columns: ["grooming_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_grooming_requests_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_grooming_requests_hotel_booking_id_fkey"
            columns: ["hotel_booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_grooming_requests_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "grooming_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_grooming_requests_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel_grooming_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_quote_email_settings: {
        Row: {
          cards: NonNullable<Json>
          created_at: string
          cta_label: string
          cta_subtext: string
          deposit_label: string
          hero_headline: string
          hero_label: string
          hold_line: string
          id: string
          section_heading: string
          show_guidelines: boolean
          signoff_html: string
          tenant_id: string
          total_label: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cards?: NonNullable<Json>
          created_at?: string
          cta_label?: string
          cta_subtext?: string
          deposit_label?: string
          hero_headline?: string
          hero_label?: string
          hold_line?: string
          id?: string
          section_heading?: string
          show_guidelines?: boolean
          signoff_html?: string
          tenant_id: string
          total_label?: string
          updated_at?: string
        }
        Update: {
          cards?: NonNullable<Json>
          created_at?: string
          cta_label?: string
          cta_subtext?: string
          deposit_label?: string
          hero_headline?: string
          hero_label?: string
          hold_line?: string
          id?: string
          section_heading?: string
          show_guidelines?: boolean
          signoff_html?: string
          tenant_id?: string
          total_label?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_quote_email_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_rate_cards: {
        Row: {
          accommodation_type: string
          active: boolean
          created_at: string
          display_name: string
          extra_pet_rate_zar: number
          id: string
          max_size_band: Database["public"]["Enums"]["pet_size"] | null
          min_size_band: Database["public"]["Enums"]["pet_size"] | null
          nightly_rate_zar: number
          peak_uplift_pct: number
          sort_order: number
          species: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accommodation_type: string
          active?: boolean
          created_at?: string
          display_name: string
          extra_pet_rate_zar?: number
          id?: string
          max_size_band?: Database["public"]["Enums"]["pet_size"] | null
          min_size_band?: Database["public"]["Enums"]["pet_size"] | null
          nightly_rate_zar?: number
          peak_uplift_pct?: number
          sort_order?: number
          species: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          accommodation_type?: string
          active?: boolean
          created_at?: string
          display_name?: string
          extra_pet_rate_zar?: number
          id?: string
          max_size_band?: Database["public"]["Enums"]["pet_size"] | null
          min_size_band?: Database["public"]["Enums"]["pet_size"] | null
          nightly_rate_zar?: number
          peak_uplift_pct?: number
          sort_order?: number
          species?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_rate_cards_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_surcharges: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          name: string
          per_night: boolean
          price_zar: number
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          name: string
          per_night?: boolean
          price_zar?: number
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          name?: string
          per_night?: boolean
          price_zar?: number
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_surcharges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel_workflow_settings: {
        Row: {
          advance_deposit_pct: number
          approval_checklist: NonNullable<Json>
          check_in_close_time: string
          check_in_open_time: string
          check_out_by_time: string
          checkout_groom_discount_pct: number
          created_at: string
          daycare_credit_enabled: boolean
          deposit_split_enabled: boolean
          extra_food_fee_zar: number
          guidelines_md: string
          guidelines_version: number
          id: string
          late_checkout_fee_zar: number
          long_stay_discount_pct: number
          long_stay_min_nights: number | null
          min_lead_hours: number
          no_refund_early_checkout: boolean
          overbooking_mode: string
          payment_cutoff_days: number
          payment_hold_hours: number
          peak_end_month_day: string | null
          peak_start_month_day: string | null
          photo_gate_mode: string
          photo_policy_note: string | null
          portal_activate_on_quote_accept: boolean
          portal_quote_hold_hours: number
          portal_quote_max_active: number
          portal_quotes_enabled: boolean
          quote_validity_days: number
          require_labelling_checklist: boolean
          require_payment_to_confirm: boolean
          require_prepayment_short_notice: boolean
          staff_quote_accept_email: string | null
          staff_quote_accept_email_enabled: boolean
          tenant_id: string
          updated_at: string
          vax_gate_mode: string
        }
        ComputedFields: never
        Insert: {
          advance_deposit_pct?: number
          approval_checklist?: NonNullable<Json>
          check_in_close_time?: string
          check_in_open_time?: string
          check_out_by_time?: string
          checkout_groom_discount_pct?: number
          created_at?: string
          daycare_credit_enabled?: boolean
          deposit_split_enabled?: boolean
          extra_food_fee_zar?: number
          guidelines_md?: string
          guidelines_version?: number
          id?: string
          late_checkout_fee_zar?: number
          long_stay_discount_pct?: number
          long_stay_min_nights?: number | null
          min_lead_hours?: number
          no_refund_early_checkout?: boolean
          overbooking_mode?: string
          payment_cutoff_days?: number
          payment_hold_hours?: number
          peak_end_month_day?: string | null
          peak_start_month_day?: string | null
          photo_gate_mode?: string
          photo_policy_note?: string | null
          portal_activate_on_quote_accept?: boolean
          portal_quote_hold_hours?: number
          portal_quote_max_active?: number
          portal_quotes_enabled?: boolean
          quote_validity_days?: number
          require_labelling_checklist?: boolean
          require_payment_to_confirm?: boolean
          require_prepayment_short_notice?: boolean
          staff_quote_accept_email?: string | null
          staff_quote_accept_email_enabled?: boolean
          tenant_id: string
          updated_at?: string
          vax_gate_mode?: string
        }
        Update: {
          advance_deposit_pct?: number
          approval_checklist?: NonNullable<Json>
          check_in_close_time?: string
          check_in_open_time?: string
          check_out_by_time?: string
          checkout_groom_discount_pct?: number
          created_at?: string
          daycare_credit_enabled?: boolean
          deposit_split_enabled?: boolean
          extra_food_fee_zar?: number
          guidelines_md?: string
          guidelines_version?: number
          id?: string
          late_checkout_fee_zar?: number
          long_stay_discount_pct?: number
          long_stay_min_nights?: number | null
          min_lead_hours?: number
          no_refund_early_checkout?: boolean
          overbooking_mode?: string
          payment_cutoff_days?: number
          payment_hold_hours?: number
          peak_end_month_day?: string | null
          peak_start_month_day?: string | null
          photo_gate_mode?: string
          photo_policy_note?: string | null
          portal_activate_on_quote_accept?: boolean
          portal_quote_hold_hours?: number
          portal_quote_max_active?: number
          portal_quotes_enabled?: boolean
          quote_validity_days?: number
          require_labelling_checklist?: boolean
          require_payment_to_confirm?: boolean
          require_prepayment_short_notice?: boolean
          staff_quote_accept_email?: string | null
          staff_quote_accept_email_enabled?: boolean
          tenant_id?: string
          updated_at?: string
          vax_gate_mode?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_workflow_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      import_customers_raw: {
        Row: {
          address_line_1: string | null
          address_line_2: string | null
          customer_category: string | null
          customer_id: string | null
          customer_pet_number: string | null
          customer_suburb: string | null
          customer_type: string | null
          email: string | null
          first_name: string | null
          id: number
          import_batch: string
          imported_at: string
          last_name: string | null
          last_seen_date: string | null
          mobile: string | null
          phone_alt: string | null
          postcode: string | null
          raw_row_number: number | null
          suburb_extra: string | null
          xero_customer_id: string | null
        }
        ComputedFields: never
        Insert: {
          address_line_1?: string | null
          address_line_2?: string | null
          customer_category?: string | null
          customer_id?: string | null
          customer_pet_number?: string | null
          customer_suburb?: string | null
          customer_type?: string | null
          email?: string | null
          first_name?: string | null
          id?: number
          import_batch: string
          imported_at?: string
          last_name?: string | null
          last_seen_date?: string | null
          mobile?: string | null
          phone_alt?: string | null
          postcode?: string | null
          raw_row_number?: number | null
          suburb_extra?: string | null
          xero_customer_id?: string | null
        }
        Update: {
          address_line_1?: string | null
          address_line_2?: string | null
          customer_category?: string | null
          customer_id?: string | null
          customer_pet_number?: string | null
          customer_suburb?: string | null
          customer_type?: string | null
          email?: string | null
          first_name?: string | null
          id?: number
          import_batch?: string
          imported_at?: string
          last_name?: string | null
          last_seen_date?: string | null
          mobile?: string | null
          phone_alt?: string | null
          postcode?: string | null
          raw_row_number?: number | null
          suburb_extra?: string | null
          xero_customer_id?: string | null
        }
        Relationships: []
      }
      import_pets_raw: {
        Row: {
          age: string | null
          breed: string | null
          customer_id: string | null
          gender: string | null
          id: number
          import_batch: string
          imported_at: string
          notes: string | null
          pet_id: string | null
          pet_name: string | null
          photo_file: string | null
          raw_row_number: number | null
          size: string | null
          temperament: string | null
          vaccinated: string | null
        }
        ComputedFields: never
        Insert: {
          age?: string | null
          breed?: string | null
          customer_id?: string | null
          gender?: string | null
          id?: number
          import_batch: string
          imported_at?: string
          notes?: string | null
          pet_id?: string | null
          pet_name?: string | null
          photo_file?: string | null
          raw_row_number?: number | null
          size?: string | null
          temperament?: string | null
          vaccinated?: string | null
        }
        Update: {
          age?: string | null
          breed?: string | null
          customer_id?: string | null
          gender?: string | null
          id?: number
          import_batch?: string
          imported_at?: string
          notes?: string | null
          pet_id?: string | null
          pet_name?: string | null
          photo_file?: string | null
          raw_row_number?: number | null
          size?: string | null
          temperament?: string | null
          vaccinated?: string | null
        }
        Relationships: []
      }
      import_source_evidence: {
        Row: {
          batch: string
          booking_id: string | null
          created_at: string
          evidence: NonNullable<Json>
          id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          batch: string
          booking_id?: string | null
          created_at?: string
          evidence: NonNullable<Json>
          id?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          batch?: string
          booking_id?: string | null
          created_at?: string
          evidence?: NonNullable<Json>
          id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      incident_photos: {
        Row: {
          created_at: string
          document_id: string | null
          id: string
          incident_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          document_id?: string | null
          id?: string
          incident_id: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          document_id?: string | null
          id?: string
          incident_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "incident_photos_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incident_photos_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incident_photos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      incidents: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          booking_id: string | null
          category: Database["public"]["Enums"]["incident_category"]
          created_at: string
          customer_id: string | null
          description: string
          id: string
          pet_id: string | null
          raised_by: string | null
          resolution_note: string | null
          resolved_at: string | null
          severity: Database["public"]["Enums"]["incident_severity"]
          state: Database["public"]["Enums"]["incident_state"]
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          booking_id?: string | null
          category?: Database["public"]["Enums"]["incident_category"]
          created_at?: string
          customer_id?: string | null
          description: string
          id?: string
          pet_id?: string | null
          raised_by?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["incident_severity"]
          state?: Database["public"]["Enums"]["incident_state"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          booking_id?: string | null
          category?: Database["public"]["Enums"]["incident_category"]
          created_at?: string
          customer_id?: string | null
          description?: string
          id?: string
          pet_id?: string | null
          raised_by?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          severity?: Database["public"]["Enums"]["incident_severity"]
          state?: Database["public"]["Enums"]["incident_state"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidents_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_raised_by_fkey"
            columns: ["raised_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_events: {
        Row: {
          actor_label: string | null
          actor_profile_id: string | null
          created_at: string
          event_type: string
          id: string
          invoice_id: string
          notes: string | null
          payload: NonNullable<Json>
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_label?: string | null
          actor_profile_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          invoice_id: string
          notes?: string | null
          payload?: NonNullable<Json>
          tenant_id: string
        }
        Update: {
          actor_label?: string | null
          actor_profile_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          invoice_id?: string
          notes?: string | null
          payload?: NonNullable<Json>
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoice_events_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_events_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          booking_id: string | null
          created_at: string
          description: string
          discount_amount: number
          discount_pct: number
          id: string
          invoice_id: string
          item_code: string | null
          line_total: number
          product_id: string | null
          quantity: number
          sort_order: number
          source_id: string | null
          source_type: string | null
          stock_movement_id: string | null
          tenant_id: string
          unit_price: number
          vat_amount: number
          vat_inclusive: boolean | null
          vat_rate: number | null
          xero_account_code: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          description: string
          discount_amount?: number
          discount_pct?: number
          id?: string
          invoice_id: string
          item_code?: string | null
          line_total?: number
          product_id?: string | null
          quantity?: number
          sort_order?: number
          source_id?: string | null
          source_type?: string | null
          stock_movement_id?: string | null
          tenant_id: string
          unit_price?: number
          vat_amount?: number
          vat_inclusive?: boolean | null
          vat_rate?: number | null
          xero_account_code?: string | null
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          description?: string
          discount_amount?: number
          discount_pct?: number
          id?: string
          invoice_id?: string
          item_code?: string | null
          line_total?: number
          product_id?: string | null
          quantity?: number
          sort_order?: number
          source_id?: string | null
          source_type?: string | null
          stock_movement_id?: string | null
          tenant_id?: string
          unit_price?: number
          vat_amount?: number
          vat_inclusive?: boolean | null
          vat_rate?: number | null
          xero_account_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_stock_movement_id_fkey"
            columns: ["stock_movement_id"]
            isOneToOne: false
            referencedRelation: "stock_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount_paid: number
          balance_due: number
          billing_period_end: string | null
          billing_period_start: string | null
          booking_id: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          deposit_due: number | null
          deposit_due_date: string | null
          discount_total: number
          due_date: string | null
          id: string
          invoice_kind: string
          invoice_number: string
          issue_date: string | null
          last_prearrival_offset: number | null
          last_reminder_at: string | null
          last_reminder_offset: number | null
          last_sent_at: string | null
          notes: string | null
          payment_reference: string | null
          pdf_path: string | null
          public_view_token: string
          rebill_credit_note_id: string | null
          rebill_reason: string | null
          recurring_hold: boolean
          reminders_paused: boolean
          replaces_invoice_id: string | null
          scheduled_release_date: string | null
          send_count: number
          sent_at: string | null
          status: Database["public"]["Enums"]["billing_status"]
          subtotal: number
          tax_total: number
          tenant_id: string
          total: number
          updated_at: string
          updated_by: string | null
          viewed_at: string | null
          xero_invoice_id: string | null
          xero_invoice_number: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          balance_due?: number
          billing_period_end?: string | null
          billing_period_start?: string | null
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_id: string
          deposit_due?: number | null
          deposit_due_date?: string | null
          discount_total?: number
          due_date?: string | null
          id?: string
          invoice_kind?: string
          invoice_number: string
          issue_date?: string | null
          last_prearrival_offset?: number | null
          last_reminder_at?: string | null
          last_reminder_offset?: number | null
          last_sent_at?: string | null
          notes?: string | null
          payment_reference?: string | null
          pdf_path?: string | null
          public_view_token?: string
          rebill_credit_note_id?: string | null
          rebill_reason?: string | null
          recurring_hold?: boolean
          reminders_paused?: boolean
          replaces_invoice_id?: string | null
          scheduled_release_date?: string | null
          send_count?: number
          sent_at?: string | null
          status?: Database["public"]["Enums"]["billing_status"]
          subtotal?: number
          tax_total?: number
          tenant_id: string
          total?: number
          updated_at?: string
          updated_by?: string | null
          viewed_at?: string | null
          xero_invoice_id?: string | null
          xero_invoice_number?: string | null
        }
        Update: {
          amount_paid?: number
          balance_due?: number
          billing_period_end?: string | null
          billing_period_start?: string | null
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string
          deposit_due?: number | null
          deposit_due_date?: string | null
          discount_total?: number
          due_date?: string | null
          id?: string
          invoice_kind?: string
          invoice_number?: string
          issue_date?: string | null
          last_prearrival_offset?: number | null
          last_reminder_at?: string | null
          last_reminder_offset?: number | null
          last_sent_at?: string | null
          notes?: string | null
          payment_reference?: string | null
          pdf_path?: string | null
          public_view_token?: string
          rebill_credit_note_id?: string | null
          rebill_reason?: string | null
          recurring_hold?: boolean
          reminders_paused?: boolean
          replaces_invoice_id?: string | null
          scheduled_release_date?: string | null
          send_count?: number
          sent_at?: string | null
          status?: Database["public"]["Enums"]["billing_status"]
          subtotal?: number
          tax_total?: number
          tenant_id?: string
          total?: number
          updated_at?: string
          updated_by?: string | null
          viewed_at?: string | null
          xero_invoice_id?: string | null
          xero_invoice_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_rebill_credit_note_id_fkey"
            columns: ["rebill_credit_note_id"]
            isOneToOne: false
            referencedRelation: "credit_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_replaces_invoice_id_fkey"
            columns: ["replaces_invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoicing_settings: {
        Row: {
          address: string | null
          auto_apply_customer_credit: boolean
          auto_invoice_daycare: boolean
          auto_invoice_grooming: boolean
          auto_invoice_hotel: boolean
          auto_invoice_transport: boolean
          banking_details: string | null
          billing_cycle: string
          billing_due_day: number
          billing_run_day: number
          company_name: string | null
          created_at: string
          credit_note_prefix: string
          daycare_prorata_enabled: boolean
          default_vat_rate: number
          estimate_prefix: string
          footer_notes: string | null
          grooming_invoice_lead_days: number
          grooming_invoice_release_mode: string
          id: string
          invoice_prefix: string
          next_credit_note_number: number
          next_estimate_number: number
          next_number: number
          payment_terms_days: number
          prices_include_vat: boolean
          recurring_invoice_reminder_days: number
          reminder_days: number[]
          service_terms: NonNullable<Json>
          tenant_id: string
          updated_at: string
          vat_number: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          auto_apply_customer_credit?: boolean
          auto_invoice_daycare?: boolean
          auto_invoice_grooming?: boolean
          auto_invoice_hotel?: boolean
          auto_invoice_transport?: boolean
          banking_details?: string | null
          billing_cycle?: string
          billing_due_day?: number
          billing_run_day?: number
          company_name?: string | null
          created_at?: string
          credit_note_prefix?: string
          daycare_prorata_enabled?: boolean
          default_vat_rate?: number
          estimate_prefix?: string
          footer_notes?: string | null
          grooming_invoice_lead_days?: number
          grooming_invoice_release_mode?: string
          id?: string
          invoice_prefix?: string
          next_credit_note_number?: number
          next_estimate_number?: number
          next_number?: number
          payment_terms_days?: number
          prices_include_vat?: boolean
          recurring_invoice_reminder_days?: number
          reminder_days?: number[]
          service_terms?: NonNullable<Json>
          tenant_id: string
          updated_at?: string
          vat_number?: string | null
        }
        Update: {
          address?: string | null
          auto_apply_customer_credit?: boolean
          auto_invoice_daycare?: boolean
          auto_invoice_grooming?: boolean
          auto_invoice_hotel?: boolean
          auto_invoice_transport?: boolean
          banking_details?: string | null
          billing_cycle?: string
          billing_due_day?: number
          billing_run_day?: number
          company_name?: string | null
          created_at?: string
          credit_note_prefix?: string
          daycare_prorata_enabled?: boolean
          default_vat_rate?: number
          estimate_prefix?: string
          footer_notes?: string | null
          grooming_invoice_lead_days?: number
          grooming_invoice_release_mode?: string
          id?: string
          invoice_prefix?: string
          next_credit_note_number?: number
          next_estimate_number?: number
          next_number?: number
          payment_terms_days?: number
          prices_include_vat?: boolean
          recurring_invoice_reminder_days?: number
          reminder_days?: number[]
          service_terms?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
          vat_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoicing_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      job_checklist_templates: {
        Row: {
          created_at: string
          icon_key: string | null
          id: string
          is_active: boolean
          label: string
          requires_note: boolean
          service_type: Database["public"]["Enums"]["service_type"]
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon_key?: string | null
          id?: string
          is_active?: boolean
          label: string
          requires_note?: boolean
          service_type: Database["public"]["Enums"]["service_type"]
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon_key?: string | null
          id?: string
          is_active?: boolean
          label?: string
          requires_note?: boolean
          service_type?: Database["public"]["Enums"]["service_type"]
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_checklist_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          auto_send: boolean
          body: string
          body_format: string
          channel: Database["public"]["Enums"]["comms_channel"]
          created_at: string
          event_code: string
          id: string
          is_active: boolean
          name: string
          send_to: string
          subject: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_send?: boolean
          body: string
          body_format?: string
          channel?: Database["public"]["Enums"]["comms_channel"]
          created_at?: string
          event_code: string
          id?: string
          is_active?: boolean
          name: string
          send_to?: string
          subject?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          auto_send?: boolean
          body?: string
          body_format?: string
          channel?: Database["public"]["Enums"]["comms_channel"]
          created_at?: string
          event_code?: string
          id?: string
          is_active?: boolean
          name?: string
          send_to?: string
          subject?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_events: {
        Row: {
          attempts: number
          body_rendered: string | null
          booking_id: string | null
          booking_request_id: string | null
          channel: Database["public"]["Enums"]["comms_channel"]
          created_at: string
          customer_id: string | null
          error: string | null
          event_type: Database["public"]["Enums"]["notification_event_type"]
          id: string
          invoice_id: string | null
          payload: NonNullable<Json>
          pet_id: string | null
          provider_message_id: string | null
          recipient_email: string | null
          recipient_phone: string | null
          scheduled_for: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["notification_status"]
          subject: string | null
          template_key: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          body_rendered?: string | null
          booking_id?: string | null
          booking_request_id?: string | null
          channel?: Database["public"]["Enums"]["comms_channel"]
          created_at?: string
          customer_id?: string | null
          error?: string | null
          event_type: Database["public"]["Enums"]["notification_event_type"]
          id?: string
          invoice_id?: string | null
          payload?: NonNullable<Json>
          pet_id?: string | null
          provider_message_id?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          scheduled_for?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          subject?: string | null
          template_key?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          body_rendered?: string | null
          booking_id?: string | null
          booking_request_id?: string | null
          channel?: Database["public"]["Enums"]["comms_channel"]
          created_at?: string
          customer_id?: string | null
          error?: string | null
          event_type?: Database["public"]["Enums"]["notification_event_type"]
          id?: string
          invoice_id?: string | null
          payload?: NonNullable<Json>
          pet_id?: string | null
          provider_message_id?: string | null
          recipient_email?: string | null
          recipient_phone?: string | null
          scheduled_for?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["notification_status"]
          subject?: string | null
          template_key?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_events_booking_request_id_fkey"
            columns: ["booking_request_id"]
            isOneToOne: false
            referencedRelation: "booking_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_events_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_events_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_events_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      parasite_treatment_rules: {
        Row: {
          active: boolean
          chargeable_on_arrival: boolean
          created_at: string
          gate_mode: string
          grace_days: number
          id: string
          interval_days: number
          kind: string
          label: string
          sort_order: number
          species: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          chargeable_on_arrival?: boolean
          created_at?: string
          gate_mode?: string
          grace_days?: number
          id?: string
          interval_days?: number
          kind: string
          label: string
          sort_order?: number
          species?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          chargeable_on_arrival?: boolean
          created_at?: string
          gate_mode?: string
          grace_days?: number
          id?: string
          interval_days?: number
          kind?: string
          label?: string
          sort_order?: number
          species?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parasite_treatment_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_allocations: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          invoice_id: string
          payment_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id: string
          payment_id: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_id?: string
          payment_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_attempts: {
        Row: {
          amount: number
          created_at: string
          customer_id: string | null
          id: string
          invoice_id: string
          origin: string | null
          payment_id: string | null
          provider: string
          provider_mode: string
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          customer_id?: string | null
          id?: string
          invoice_id: string
          origin?: string | null
          payment_id?: string | null
          provider?: string
          provider_mode?: string
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          customer_id?: string | null
          id?: string
          invoice_id?: string
          origin?: string | null
          payment_id?: string | null
          provider?: string
          provider_mode?: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_attempts_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_attempts_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_attempts_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_attempts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          label: string
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          label: string
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_methods_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_providers: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          mode: Database["public"]["Enums"]["payment_provider_mode"]
          provider: string
          settings: NonNullable<Json>
          tenant_id: string
          updated_at: string
          webhook_secret_ref: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          mode?: Database["public"]["Enums"]["payment_provider_mode"]
          provider: string
          settings?: NonNullable<Json>
          tenant_id: string
          updated_at?: string
          webhook_secret_ref?: string | null
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          mode?: Database["public"]["Enums"]["payment_provider_mode"]
          provider?: string
          settings?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
          webhook_secret_ref?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_providers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_refunds: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          credit_note_id: string | null
          currency: string
          customer_id: string | null
          id: string
          invoice_id: string | null
          method: Database["public"]["Enums"]["payment_method"] | null
          notes: string | null
          payment_id: string | null
          provider: string
          provider_error: string | null
          provider_payload: Json | null
          provider_refund_id: string | null
          provider_status: string | null
          reference: string | null
          refund_date: string
          status: Database["public"]["Enums"]["refund_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          credit_note_id?: string | null
          currency?: string
          customer_id?: string | null
          id?: string
          invoice_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"] | null
          notes?: string | null
          payment_id?: string | null
          provider?: string
          provider_error?: string | null
          provider_payload?: Json | null
          provider_refund_id?: string | null
          provider_status?: string | null
          reference?: string | null
          refund_date?: string
          status?: Database["public"]["Enums"]["refund_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          credit_note_id?: string | null
          currency?: string
          customer_id?: string | null
          id?: string
          invoice_id?: string | null
          method?: Database["public"]["Enums"]["payment_method"] | null
          notes?: string | null
          payment_id?: string | null
          provider?: string
          provider_error?: string | null
          provider_payload?: Json | null
          provider_refund_id?: string | null
          provider_status?: string | null
          reference?: string | null
          refund_date?: string
          status?: Database["public"]["Enums"]["refund_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_refunds_credit_note_id_fkey"
            columns: ["credit_note_id"]
            isOneToOne: false
            referencedRelation: "credit_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_refunds_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_refunds_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_refunds_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_webhook_events: {
        Row: {
          amount_gross: number | null
          created_at: string
          error_text: string | null
          id: string
          invoice_id: string | null
          m_payment_id: string | null
          outcome: string
          payload: NonNullable<Json>
          payment_id: string | null
          payment_status: string | null
          pf_payment_id: string | null
          provider: string
          provider_mode: string | null
          raw_body: string | null
          source_ip: string | null
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_gross?: number | null
          created_at?: string
          error_text?: string | null
          id?: string
          invoice_id?: string | null
          m_payment_id?: string | null
          outcome?: string
          payload?: NonNullable<Json>
          payment_id?: string | null
          payment_status?: string | null
          pf_payment_id?: string | null
          provider?: string
          provider_mode?: string | null
          raw_body?: string | null
          source_ip?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_gross?: number | null
          created_at?: string
          error_text?: string | null
          id?: string
          invoice_id?: string | null
          m_payment_id?: string | null
          outcome?: string
          payload?: NonNullable<Json>
          payment_id?: string | null
          payment_status?: string | null
          pf_payment_id?: string | null
          provider?: string
          provider_mode?: string | null
          raw_body?: string | null
          source_ip?: string | null
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_webhook_events_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_webhook_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_webhook_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          amount_refunded: number
          created_at: string
          customer_id: string
          id: string
          invoice_id: string | null
          notes: string | null
          paid_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_reference: string | null
          pf_payment_id: string | null
          proof_document_id: string | null
          provider: string
          provider_mode: string | null
          provider_payload: Json | null
          recorded_by: string | null
          refund_status: Database["public"]["Enums"]["payment_refund_state"]
          status: string
          tenant_id: string
          updated_at: string
          xero_payment_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_refunded?: number
          created_at?: string
          customer_id: string
          id?: string
          invoice_id?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_reference?: string | null
          pf_payment_id?: string | null
          proof_document_id?: string | null
          provider?: string
          provider_mode?: string | null
          provider_payload?: Json | null
          recorded_by?: string | null
          refund_status?: Database["public"]["Enums"]["payment_refund_state"]
          status?: string
          tenant_id: string
          updated_at?: string
          xero_payment_id?: string | null
        }
        Update: {
          amount?: number
          amount_refunded?: number
          created_at?: string
          customer_id?: string
          id?: string
          invoice_id?: string | null
          notes?: string | null
          paid_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_reference?: string | null
          pf_payment_id?: string | null
          proof_document_id?: string | null
          provider?: string
          provider_mode?: string | null
          provider_payload?: Json | null
          recorded_by?: string | null
          refund_status?: Database["public"]["Enums"]["payment_refund_state"]
          status?: string
          tenant_id?: string
          updated_at?: string
          xero_payment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_proof_document_id_fkey"
            columns: ["proof_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      permissions: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          label: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          label: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          label?: string
        }
        Relationships: []
      }
      pet_grooming_defaults: {
        Row: {
          created_at: string
          medical_flags: string[]
          notes: string | null
          pet_id: string
          reference_photo_path: string | null
          selections: NonNullable<Json>
          style_id: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          medical_flags?: string[]
          notes?: string | null
          pet_id: string
          reference_photo_path?: string | null
          selections?: NonNullable<Json>
          style_id?: string | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          medical_flags?: string[]
          notes?: string | null
          pet_id?: string
          reference_photo_path?: string | null
          selections?: NonNullable<Json>
          style_id?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pet_grooming_defaults_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: true
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_grooming_defaults_style_id_fkey"
            columns: ["style_id"]
            isOneToOne: false
            referencedRelation: "grooming_boutique_styles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_grooming_defaults_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_health_holds: {
        Row: {
          blocks_attendance: boolean
          clearance_document_id: string | null
          clearance_notes: string | null
          cleared_at: string | null
          cleared_by: string | null
          created_at: string
          created_by: string | null
          expected_clear_on: string | null
          id: string
          notes: string | null
          pet_id: string
          reason: string
          started_on: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocks_attendance?: boolean
          clearance_document_id?: string | null
          clearance_notes?: string | null
          cleared_at?: string | null
          cleared_by?: string | null
          created_at?: string
          created_by?: string | null
          expected_clear_on?: string | null
          id?: string
          notes?: string | null
          pet_id: string
          reason: string
          started_on?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          blocks_attendance?: boolean
          clearance_document_id?: string | null
          clearance_notes?: string | null
          cleared_at?: string | null
          cleared_by?: string | null
          created_at?: string
          created_by?: string | null
          expected_clear_on?: string | null
          id?: string
          notes?: string | null
          pet_id?: string
          reason?: string
          started_on?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_health_holds_clearance_document_id_fkey"
            columns: ["clearance_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_health_holds_cleared_by_fkey"
            columns: ["cleared_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_health_holds_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_health_holds_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_health_holds_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pet_parasite_treatments: {
        Row: {
          administered_on: string
          created_at: string
          id: string
          kind: string
          next_due_date: string | null
          notes: string | null
          pet_id: string
          product_name: string | null
          recorded_by: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          administered_on: string
          created_at?: string
          id?: string
          kind: string
          next_due_date?: string | null
          notes?: string | null
          pet_id: string
          product_name?: string | null
          recorded_by?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          administered_on?: string
          created_at?: string
          id?: string
          kind?: string
          next_due_date?: string | null
          notes?: string | null
          pet_id?: string
          product_name?: string | null
          recorded_by?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pet_parasite_treatments_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pet_parasite_treatments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pets: {
        Row: {
          age_years: number | null
          aggression_flag: boolean
          barker: boolean
          behaviour_aggressive_history: boolean
          behaviour_barker: boolean
          behaviour_jumps: boolean
          behaviour_nervous: boolean
          behaviour_notes: string | null
          behaviour_social: boolean
          breed: string | null
          created_at: string
          created_by: string | null
          customer_id: string
          date_of_birth: string | null
          deceased_at: string | null
          id: string
          import_batch: string | null
          import_source: string | null
          imported_at: string | null
          insurance_number: string | null
          insurance_provider: string | null
          is_power_breed: boolean
          is_spayed_neutered: boolean | null
          jumper: boolean
          legacy_customer_number: string | null
          marks_colour: string | null
          medical_aid_number: string | null
          medical_aid_provider: string | null
          medical_notes: string | null
          microchip_number: string | null
          microchipped: boolean
          name: string
          nervous: boolean
          pet_number: string | null
          photo_url: string | null
          photo_waived_until: string | null
          photo_waiver_at: string | null
          photo_waiver_by: string | null
          photo_waiver_reason: string | null
          raw_gender_label: string | null
          raw_size_label: string | null
          raw_temperament_label: string | null
          raw_vaccinated_label: string | null
          sex: Database["public"]["Enums"]["pet_sex"]
          size: Database["public"]["Enums"]["pet_size"] | null
          size_override: Database["public"]["Enums"]["pet_size"] | null
          size_override_at: string | null
          size_override_by: string | null
          size_override_reason: string | null
          social: boolean | null
          special_handling_flag: boolean
          species: Database["public"]["Enums"]["pet_species"]
          status: Database["public"]["Enums"]["customer_status"]
          sterilised_status: Database["public"]["Enums"]["sterilised_status"]
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vax_waived_until: string | null
          vax_waiver_at: string | null
          vax_waiver_by: string | null
          vax_waiver_reason: string | null
        }
        ComputedFields: never
        Insert: {
          age_years?: number | null
          aggression_flag?: boolean
          barker?: boolean
          behaviour_aggressive_history?: boolean
          behaviour_barker?: boolean
          behaviour_jumps?: boolean
          behaviour_nervous?: boolean
          behaviour_notes?: string | null
          behaviour_social?: boolean
          breed?: string | null
          created_at?: string
          created_by?: string | null
          customer_id: string
          date_of_birth?: string | null
          deceased_at?: string | null
          id?: string
          import_batch?: string | null
          import_source?: string | null
          imported_at?: string | null
          insurance_number?: string | null
          insurance_provider?: string | null
          is_power_breed?: boolean
          is_spayed_neutered?: boolean | null
          jumper?: boolean
          legacy_customer_number?: string | null
          marks_colour?: string | null
          medical_aid_number?: string | null
          medical_aid_provider?: string | null
          medical_notes?: string | null
          microchip_number?: string | null
          microchipped?: boolean
          name: string
          nervous?: boolean
          pet_number?: string | null
          photo_url?: string | null
          photo_waived_until?: string | null
          photo_waiver_at?: string | null
          photo_waiver_by?: string | null
          photo_waiver_reason?: string | null
          raw_gender_label?: string | null
          raw_size_label?: string | null
          raw_temperament_label?: string | null
          raw_vaccinated_label?: string | null
          sex?: Database["public"]["Enums"]["pet_sex"]
          size?: Database["public"]["Enums"]["pet_size"] | null
          size_override?: Database["public"]["Enums"]["pet_size"] | null
          size_override_at?: string | null
          size_override_by?: string | null
          size_override_reason?: string | null
          social?: boolean | null
          special_handling_flag?: boolean
          species: Database["public"]["Enums"]["pet_species"]
          status?: Database["public"]["Enums"]["customer_status"]
          sterilised_status?: Database["public"]["Enums"]["sterilised_status"]
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vax_waived_until?: string | null
          vax_waiver_at?: string | null
          vax_waiver_by?: string | null
          vax_waiver_reason?: string | null
        }
        Update: {
          age_years?: number | null
          aggression_flag?: boolean
          barker?: boolean
          behaviour_aggressive_history?: boolean
          behaviour_barker?: boolean
          behaviour_jumps?: boolean
          behaviour_nervous?: boolean
          behaviour_notes?: string | null
          behaviour_social?: boolean
          breed?: string | null
          created_at?: string
          created_by?: string | null
          customer_id?: string
          date_of_birth?: string | null
          deceased_at?: string | null
          id?: string
          import_batch?: string | null
          import_source?: string | null
          imported_at?: string | null
          insurance_number?: string | null
          insurance_provider?: string | null
          is_power_breed?: boolean
          is_spayed_neutered?: boolean | null
          jumper?: boolean
          legacy_customer_number?: string | null
          marks_colour?: string | null
          medical_aid_number?: string | null
          medical_aid_provider?: string | null
          medical_notes?: string | null
          microchip_number?: string | null
          microchipped?: boolean
          name?: string
          nervous?: boolean
          pet_number?: string | null
          photo_url?: string | null
          photo_waived_until?: string | null
          photo_waiver_at?: string | null
          photo_waiver_by?: string | null
          photo_waiver_reason?: string | null
          raw_gender_label?: string | null
          raw_size_label?: string | null
          raw_temperament_label?: string | null
          raw_vaccinated_label?: string | null
          sex?: Database["public"]["Enums"]["pet_sex"]
          size?: Database["public"]["Enums"]["pet_size"] | null
          size_override?: Database["public"]["Enums"]["pet_size"] | null
          size_override_at?: string | null
          size_override_by?: string | null
          size_override_reason?: string | null
          social?: boolean | null
          special_handling_flag?: boolean
          species?: Database["public"]["Enums"]["pet_species"]
          status?: Database["public"]["Enums"]["customer_status"]
          sterilised_status?: Database["public"]["Enums"]["sterilised_status"]
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vax_waived_until?: string | null
          vax_waiver_at?: string | null
          vax_waiver_by?: string | null
          vax_waiver_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_photo_waiver_by_fkey"
            columns: ["photo_waiver_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_size_override_by_fkey"
            columns: ["size_override_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pets_vax_waiver_by_fkey"
            columns: ["vax_waiver_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_audit: {
        Row: {
          action: string
          actor_profile_id: string | null
          created_at: string
          id: string
          payload: Json | null
          target: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_profile_id?: string | null
          created_at?: string
          id?: string
          payload?: Json | null
          target?: string | null
          tenant_id?: string | null
        }
        Update: {
          action?: string
          actor_profile_id?: string | null
          created_at?: string
          id?: string
          payload?: Json | null
          target?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_audit_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_audit_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_flags: {
        Row: {
          description: string | null
          enabled: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          enabled?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json | null
        }
        Update: {
          description?: string | null
          enabled?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_flags_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_settings: {
        Row: {
          abandonment_hours: number
          annual_increase_percent: number
          consent_grace_days: number
          created_at: string
          daycare_catchup_window_days: number
          daycare_notice_months: number
          failed_collection_fee_zar: number
          grooming_cancellation_hours: number
          hide_customer_phone_from_staff: boolean
          hotel_amendment_fee: number
          hotel_balance_due_days_before: number
          hotel_cancellation_cutoff_days: number
          hotel_deposit_percent: number
          hotel_free_amendments: number
          hotel_prearrival_reminder_days: number[]
          late_pickup_cutoff_time: string
          late_pickup_fee_per_15min: number
          late_pickup_fee_zar: number
          late_pickup_grace_minutes: number
          overdue_interest_percent_per_month: number
          overnight_conversion_after_time: string
          overnight_conversion_rate_zar: number
          parasite_treatment_fee_zar: number
          tenant_id: string
          transport_radius_km: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abandonment_hours?: number
          annual_increase_percent?: number
          consent_grace_days?: number
          created_at?: string
          daycare_catchup_window_days?: number
          daycare_notice_months?: number
          failed_collection_fee_zar?: number
          grooming_cancellation_hours?: number
          hide_customer_phone_from_staff?: boolean
          hotel_amendment_fee?: number
          hotel_balance_due_days_before?: number
          hotel_cancellation_cutoff_days?: number
          hotel_deposit_percent?: number
          hotel_free_amendments?: number
          hotel_prearrival_reminder_days?: number[]
          late_pickup_cutoff_time?: string
          late_pickup_fee_per_15min?: number
          late_pickup_fee_zar?: number
          late_pickup_grace_minutes?: number
          overdue_interest_percent_per_month?: number
          overnight_conversion_after_time?: string
          overnight_conversion_rate_zar?: number
          parasite_treatment_fee_zar?: number
          tenant_id: string
          transport_radius_km?: number
          updated_at?: string
        }
        Update: {
          abandonment_hours?: number
          annual_increase_percent?: number
          consent_grace_days?: number
          created_at?: string
          daycare_catchup_window_days?: number
          daycare_notice_months?: number
          failed_collection_fee_zar?: number
          grooming_cancellation_hours?: number
          hide_customer_phone_from_staff?: boolean
          hotel_amendment_fee?: number
          hotel_balance_due_days_before?: number
          hotel_cancellation_cutoff_days?: number
          hotel_deposit_percent?: number
          hotel_free_amendments?: number
          hotel_prearrival_reminder_days?: number[]
          late_pickup_cutoff_time?: string
          late_pickup_fee_per_15min?: number
          late_pickup_fee_zar?: number
          late_pickup_grace_minutes?: number
          overdue_interest_percent_per_month?: number
          overnight_conversion_after_time?: string
          overnight_conversion_rate_zar?: number
          parasite_treatment_fee_zar?: number
          tenant_id?: string
          transport_radius_km?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_barcode_queue: {
        Row: {
          code: string
          created_at: string
          first_seen_at: string
          id: string
          last_scanned_by: string | null
          last_seen_at: string
          note: string | null
          resolved_at: string | null
          resolved_by: string | null
          resolved_product_id: string | null
          scan_count: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          first_seen_at?: string
          id?: string
          last_scanned_by?: string | null
          last_seen_at?: string
          note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_product_id?: string | null
          scan_count?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          first_seen_at?: string
          id?: string
          last_scanned_by?: string | null
          last_seen_at?: string
          note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          resolved_product_id?: string | null
          scan_count?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_barcode_queue_last_scanned_by_fkey"
            columns: ["last_scanned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_barcode_queue_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_barcode_queue_resolved_product_id_fkey"
            columns: ["resolved_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_barcode_queue_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_parked_sales: {
        Row: {
          cart: NonNullable<Json>
          created_at: string
          created_by: string | null
          customer_id: string | null
          id: string
          label: string | null
          tenant_id: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cart?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          id?: string
          label?: string | null
          tenant_id: string
          total?: number
          updated_at?: string
        }
        Update: {
          cart?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          id?: string
          label?: string | null
          tenant_id?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_parked_sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_parked_sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_barcodes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          id: string
          is_primary: boolean
          product_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_primary?: boolean
          product_id: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_primary?: boolean
          product_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_barcodes_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_barcodes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_brands: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_brands_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          parent_id: string | null
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          barcode: string | null
          brand_id: string | null
          category: string | null
          category_id: string | null
          cost_price: number | null
          created_at: string
          description: string | null
          external_code: string | null
          id: string
          image_url: string | null
          name: string
          notes: string | null
          parent_product_id: string | null
          reorder_level: number | null
          sell_in_pos: boolean
          sell_price: number | null
          size_pack: string | null
          sku: string | null
          sort_order: number
          source_ref: string | null
          species: string | null
          tenant_id: string
          unit: string | null
          updated_at: string
          variant_label: string | null
          vat_rate: number
          xero_account_code: string | null
          xero_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          barcode?: string | null
          brand_id?: string | null
          category?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          external_code?: string | null
          id?: string
          image_url?: string | null
          name: string
          notes?: string | null
          parent_product_id?: string | null
          reorder_level?: number | null
          sell_in_pos?: boolean
          sell_price?: number | null
          size_pack?: string | null
          sku?: string | null
          sort_order?: number
          source_ref?: string | null
          species?: string | null
          tenant_id: string
          unit?: string | null
          updated_at?: string
          variant_label?: string | null
          vat_rate?: number
          xero_account_code?: string | null
          xero_item_id?: string | null
        }
        Update: {
          active?: boolean
          barcode?: string | null
          brand_id?: string | null
          category?: string | null
          category_id?: string | null
          cost_price?: number | null
          created_at?: string
          description?: string | null
          external_code?: string | null
          id?: string
          image_url?: string | null
          name?: string
          notes?: string | null
          parent_product_id?: string | null
          reorder_level?: number | null
          sell_in_pos?: boolean
          sell_price?: number | null
          size_pack?: string | null
          sku?: string | null
          sort_order?: number
          source_ref?: string | null
          species?: string | null
          tenant_id?: string
          unit?: string | null
          updated_at?: string
          variant_label?: string | null
          vat_rate?: number
          xero_account_code?: string | null
          xero_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "product_brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_parent_product_id_fkey"
            columns: ["parent_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          auth_user_id: string | null
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
          user_type: Database["public"]["Enums"]["user_type"]
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
        }
        Update: {
          auth_user_id?: string | null
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
        }
        Relationships: []
      }
      public_holidays: {
        Row: {
          blocks_collection: boolean
          blocks_dropoff: boolean
          created_at: string
          holiday_date: string
          id: string
          name: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocks_collection?: boolean
          blocks_dropoff?: boolean
          created_at?: string
          holiday_date: string
          id?: string
          name: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          blocks_collection?: boolean
          blocks_dropoff?: boolean
          created_at?: string
          holiday_date?: string
          id?: string
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_holidays_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_rules: {
        Row: {
          active: boolean
          created_at: string
          days_of_week: string[] | null
          end_date: string | null
          frequency: string
          id: string
          interval: number
          next_occurrence: string | null
          notes: string | null
          start_date: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          days_of_week?: string[] | null
          end_date?: string | null
          frequency: string
          id?: string
          interval?: number
          next_occurrence?: string | null
          notes?: string | null
          start_date: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          days_of_week?: string[] | null
          end_date?: string | null
          frequency?: string
          id?: string
          interval?: number
          next_occurrence?: string | null
          notes?: string | null
          start_date?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      resource_staff: {
        Row: {
          created_at: string
          id: string
          profile_id: string
          resource_id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          profile_id: string
          resource_id: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          profile_id?: string
          resource_id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resource_staff_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_staff_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resource_staff_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      resources: {
        Row: {
          active: boolean
          capacity: number | null
          colour: string | null
          created_at: string
          description: string | null
          end_address_text: string | null
          end_place_id: string | null
          home_suburb: string | null
          hotel_species: string | null
          id: string
          name: string
          registration: string | null
          sort_order: number
          start_address_text: string | null
          start_place_id: string | null
          tenant_id: string
          type: Database["public"]["Enums"]["resource_type"]
          updated_at: string
          workday_end: string | null
          workday_start: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          capacity?: number | null
          colour?: string | null
          created_at?: string
          description?: string | null
          end_address_text?: string | null
          end_place_id?: string | null
          home_suburb?: string | null
          hotel_species?: string | null
          id?: string
          name: string
          registration?: string | null
          sort_order?: number
          start_address_text?: string | null
          start_place_id?: string | null
          tenant_id: string
          type: Database["public"]["Enums"]["resource_type"]
          updated_at?: string
          workday_end?: string | null
          workday_start?: string | null
        }
        Update: {
          active?: boolean
          capacity?: number | null
          colour?: string | null
          created_at?: string
          description?: string | null
          end_address_text?: string | null
          end_place_id?: string | null
          home_suburb?: string | null
          hotel_species?: string | null
          id?: string
          name?: string
          registration?: string | null
          sort_order?: number
          start_address_text?: string | null
          start_place_id?: string | null
          tenant_id?: string
          type?: Database["public"]["Enums"]["resource_type"]
          updated_at?: string
          workday_end?: string | null
          workday_start?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "resources_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      retail_settings: {
        Row: {
          allow_multi_barcode: boolean
          allow_negative_stock: boolean
          auto_email_paid_receipt: boolean
          created_at: string
          default_vat_rate: number
          label_height_mm: number
          label_width_mm: number
          low_stock_notify_emails: string | null
          pos_location_id: string | null
          pos_page_size: number
          prices_include_vat: boolean
          receipt_footer: string | null
          scan_beep: boolean
          tenant_id: string
          till_name: string
          till_resource_id: string | null
          unknown_barcode_action: string
          updated_at: string
          walkin_customer_id: string | null
        }
        ComputedFields: never
        Insert: {
          allow_multi_barcode?: boolean
          allow_negative_stock?: boolean
          auto_email_paid_receipt?: boolean
          created_at?: string
          default_vat_rate?: number
          label_height_mm?: number
          label_width_mm?: number
          low_stock_notify_emails?: string | null
          pos_location_id?: string | null
          pos_page_size?: number
          prices_include_vat?: boolean
          receipt_footer?: string | null
          scan_beep?: boolean
          tenant_id: string
          till_name?: string
          till_resource_id?: string | null
          unknown_barcode_action?: string
          updated_at?: string
          walkin_customer_id?: string | null
        }
        Update: {
          allow_multi_barcode?: boolean
          allow_negative_stock?: boolean
          auto_email_paid_receipt?: boolean
          created_at?: string
          default_vat_rate?: number
          label_height_mm?: number
          label_width_mm?: number
          low_stock_notify_emails?: string | null
          pos_location_id?: string | null
          pos_page_size?: number
          prices_include_vat?: boolean
          receipt_footer?: string | null
          scan_beep?: boolean
          tenant_id?: string
          till_name?: string
          till_resource_id?: string | null
          unknown_barcode_action?: string
          updated_at?: string
          walkin_customer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "retail_settings_pos_location_id_fkey"
            columns: ["pos_location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retail_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retail_settings_till_resource_id_fkey"
            columns: ["till_resource_id"]
            isOneToOne: false
            referencedRelation: "resources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "retail_settings_walkin_customer_id_fkey"
            columns: ["walkin_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string
          id: string
          permission_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permission_id: string
          role_id: string
        }
        Update: {
          created_at?: string
          id?: string
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          is_system_role: boolean
          label: string
          tenant_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_system_role?: boolean
          label: string
          tenant_id?: string | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_system_role?: boolean
          label?: string
          tenant_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      stay_play_sessions: {
        Row: {
          booking_id: string | null
          collected_at: string | null
          collected_by: string | null
          created_at: string
          customer_id: string | null
          expected_collect_at: string | null
          id: string
          notes: string | null
          origin: string
          pet_id: string
          session_date: string
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          collected_at?: string | null
          collected_by?: string | null
          created_at?: string
          customer_id?: string | null
          expected_collect_at?: string | null
          id?: string
          notes?: string | null
          origin?: string
          pet_id: string
          session_date: string
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          collected_at?: string | null
          collected_by?: string | null
          created_at?: string
          customer_id?: string | null
          expected_collect_at?: string | null
          id?: string
          notes?: string | null
          origin?: string
          pet_id?: string
          session_date?: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stay_play_sessions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stay_play_sessions_collected_by_fkey"
            columns: ["collected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stay_play_sessions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stay_play_sessions_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stay_play_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_locations: {
        Row: {
          active: boolean
          created_at: string
          id: string
          is_default: boolean
          name: string
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_locations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          location_id: string
          notes: string | null
          product_id: string
          qty_delta: number
          reason: Database["public"]["Enums"]["stock_movement_reason"]
          ref_id: string | null
          ref_type: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          location_id: string
          notes?: string | null
          product_id: string
          qty_delta: number
          reason: Database["public"]["Enums"]["stock_movement_reason"]
          ref_id?: string | null
          ref_type?: string | null
          tenant_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          location_id?: string
          notes?: string | null
          product_id?: string
          qty_delta?: number
          reason?: Database["public"]["Enums"]["stock_movement_reason"]
          ref_id?: string | null
          ref_type?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_features: {
        Row: {
          enabled: boolean
          feature_key: string
          id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          feature_key: string
          id?: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          enabled?: boolean
          feature_key?: string
          id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_features_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_features_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_terms_versions: {
        Row: {
          body_markdown: string | null
          created_at: string
          created_by: string | null
          effective_from: string
          id: string
          is_current: boolean
          kind: string
          pdf_document_id: string | null
          tenant_id: string
          title: string | null
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          body_markdown?: string | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          is_current?: boolean
          kind: string
          pdf_document_id?: string | null
          tenant_id: string
          title?: string | null
          updated_at?: string
          version: string
        }
        Update: {
          body_markdown?: string | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          id?: string
          is_current?: boolean
          kind?: string
          pdf_document_id?: string | null
          tenant_id?: string
          title?: string | null
          updated_at?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_terms_versions_pdf_document_id_fkey"
            columns: ["pdf_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_terms_versions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_users: {
        Row: {
          created_at: string
          id: string
          is_primary_contact: boolean
          profile_id: string
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary_contact?: boolean
          profile_id: string
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary_contact?: boolean
          profile_id?: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_users_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_users_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          accent_colour: string | null
          app_url: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          favicon_url: string | null
          id: string
          logo_dark_url: string | null
          logo_url: string | null
          name: string
          primary_colour: string | null
          secondary_colour: string | null
          slug: string
          status: Database["public"]["Enums"]["tenant_status"]
          subdomain: string | null
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent_colour?: string | null
          app_url?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          favicon_url?: string | null
          id?: string
          logo_dark_url?: string | null
          logo_url?: string | null
          name: string
          primary_colour?: string | null
          secondary_colour?: string | null
          slug: string
          status?: Database["public"]["Enums"]["tenant_status"]
          subdomain?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          accent_colour?: string | null
          app_url?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          favicon_url?: string | null
          id?: string
          logo_dark_url?: string | null
          logo_url?: string | null
          name?: string
          primary_colour?: string | null
          secondary_colour?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["tenant_status"]
          subdomain?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      transport_details: {
        Row: {
          booking_id: string
          completed_at: string | null
          created_at: string
          direction: string
          driver_notes: string | null
          dropoff_address: string | null
          dropoff_address_id: string | null
          dropoff_place_id: string | null
          gate_code: string | null
          id: string
          pickup_address: string | null
          pickup_address_id: string | null
          pickup_place_id: string | null
          planned_window_end: string | null
          planned_window_start: string | null
          suburb: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          completed_at?: string | null
          created_at?: string
          direction: string
          driver_notes?: string | null
          dropoff_address?: string | null
          dropoff_address_id?: string | null
          dropoff_place_id?: string | null
          gate_code?: string | null
          id?: string
          pickup_address?: string | null
          pickup_address_id?: string | null
          pickup_place_id?: string | null
          planned_window_end?: string | null
          planned_window_start?: string | null
          suburb?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          booking_id?: string
          completed_at?: string | null
          created_at?: string
          direction?: string
          driver_notes?: string | null
          dropoff_address?: string | null
          dropoff_address_id?: string | null
          dropoff_place_id?: string | null
          gate_code?: string | null
          id?: string
          pickup_address?: string | null
          pickup_address_id?: string | null
          pickup_place_id?: string | null
          planned_window_end?: string | null
          planned_window_start?: string | null
          suburb?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transport_details_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_details_dropoff_address_id_fkey"
            columns: ["dropoff_address_id"]
            isOneToOne: false
            referencedRelation: "customer_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_details_pickup_address_id_fkey"
            columns: ["pickup_address_id"]
            isOneToOne: false
            referencedRelation: "customer_addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transport_details_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      transport_workflow_settings: {
        Row: {
          auto_create_hotel_legs: boolean
          base_address: string | null
          base_latitude: number | null
          base_longitude: number | null
          base_place_id: string | null
          created_at: string
          day_end_time: string
          day_start_time: string
          default_dropoff_trail_minutes: number
          default_fee_zar: number
          default_pickup_lead_minutes: number
          enforce_radius: boolean
          gate_code_required_by_time: string
          hotel_dropoff_time: string
          hotel_pickup_time: string
          id: string
          max_leg_gap_minutes: number
          max_stops_per_van_per_day: number
          min_lead_hours: number
          min_leg_gap_minutes: number
          overbooking_mode: string
          payment_hold_hours: number
          photo_gate_mode: string
          radius_gate_mode: string
          require_gate_code: boolean
          require_payment_to_confirm: boolean
          require_prepayment_short_notice: boolean
          round_trip_multiplier: number
          suburb_fees: NonNullable<Json>
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auto_create_hotel_legs?: boolean
          base_address?: string | null
          base_latitude?: number | null
          base_longitude?: number | null
          base_place_id?: string | null
          created_at?: string
          day_end_time?: string
          day_start_time?: string
          default_dropoff_trail_minutes?: number
          default_fee_zar?: number
          default_pickup_lead_minutes?: number
          enforce_radius?: boolean
          gate_code_required_by_time?: string
          hotel_dropoff_time?: string
          hotel_pickup_time?: string
          id?: string
          max_leg_gap_minutes?: number
          max_stops_per_van_per_day?: number
          min_lead_hours?: number
          min_leg_gap_minutes?: number
          overbooking_mode?: string
          payment_hold_hours?: number
          photo_gate_mode?: string
          radius_gate_mode?: string
          require_gate_code?: boolean
          require_payment_to_confirm?: boolean
          require_prepayment_short_notice?: boolean
          round_trip_multiplier?: number
          suburb_fees?: NonNullable<Json>
          tenant_id: string
          updated_at?: string
        }
        Update: {
          auto_create_hotel_legs?: boolean
          base_address?: string | null
          base_latitude?: number | null
          base_longitude?: number | null
          base_place_id?: string | null
          created_at?: string
          day_end_time?: string
          day_start_time?: string
          default_dropoff_trail_minutes?: number
          default_fee_zar?: number
          default_pickup_lead_minutes?: number
          enforce_radius?: boolean
          gate_code_required_by_time?: string
          hotel_dropoff_time?: string
          hotel_pickup_time?: string
          id?: string
          max_leg_gap_minutes?: number
          max_stops_per_van_per_day?: number
          min_lead_hours?: number
          min_leg_gap_minutes?: number
          overbooking_mode?: string
          payment_hold_hours?: number
          photo_gate_mode?: string
          radius_gate_mode?: string
          require_gate_code?: boolean
          require_payment_to_confirm?: boolean
          require_prepayment_short_notice?: boolean
          round_trip_multiplier?: number
          suburb_fees?: NonNullable<Json>
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transport_workflow_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      upload_sessions: {
        Row: {
          booking_id: string | null
          closed_at: string | null
          created_at: string
          created_by_profile_id: string | null
          customer_id: string | null
          doc_type: string
          expires_at: string
          files_uploaded: number
          id: string
          label: string | null
          max_files: number
          mode: string
          pet_id: string | null
          product_id: string | null
          tenant_id: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          closed_at?: string | null
          created_at?: string
          created_by_profile_id?: string | null
          customer_id?: string | null
          doc_type?: string
          expires_at: string
          files_uploaded?: number
          id?: string
          label?: string | null
          max_files?: number
          mode?: string
          pet_id?: string | null
          product_id?: string | null
          tenant_id: string
          token: string
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          closed_at?: string | null
          created_at?: string
          created_by_profile_id?: string | null
          customer_id?: string | null
          doc_type?: string
          expires_at?: string
          files_uploaded?: number
          id?: string
          label?: string | null
          max_files?: number
          mode?: string
          pet_id?: string | null
          product_id?: string | null
          tenant_id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "upload_sessions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upload_sessions_created_by_profile_id_fkey"
            columns: ["created_by_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upload_sessions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upload_sessions_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upload_sessions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "upload_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role_id: string
          tenant_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role_id: string
          tenant_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role_id?: string
          tenant_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_tenant_user_id_fkey"
            columns: ["tenant_user_id"]
            isOneToOne: false
            referencedRelation: "tenant_users"
            referencedColumns: ["id"]
          },
        ]
      }
      vaccination_rules: {
        Row: {
          created_at: string
          grace_days: number
          id: string
          required: boolean
          service_type: Database["public"]["Enums"]["service_type"]
          species: string
          tenant_id: string
          updated_at: string
          vaccine_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grace_days?: number
          id?: string
          required?: boolean
          service_type: Database["public"]["Enums"]["service_type"]
          species?: string
          tenant_id: string
          updated_at?: string
          vaccine_type: string
        }
        Update: {
          created_at?: string
          grace_days?: number
          id?: string
          required?: boolean
          service_type?: Database["public"]["Enums"]["service_type"]
          species?: string
          tenant_id?: string
          updated_at?: string
          vaccine_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "vaccination_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vaccinations: {
        Row: {
          administered_date: string | null
          card_document_id: string | null
          created_at: string
          document_id: string | null
          expiry_date: string | null
          id: string
          next_due_date: string | null
          notes: string | null
          pet_id: string
          product_name: string | null
          tenant_id: string
          updated_at: string
          vaccination_type: string
          verified: boolean
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          administered_date?: string | null
          card_document_id?: string | null
          created_at?: string
          document_id?: string | null
          expiry_date?: string | null
          id?: string
          next_due_date?: string | null
          notes?: string | null
          pet_id: string
          product_name?: string | null
          tenant_id: string
          updated_at?: string
          vaccination_type: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          administered_date?: string | null
          card_document_id?: string | null
          created_at?: string
          document_id?: string | null
          expiry_date?: string | null
          id?: string
          next_due_date?: string | null
          notes?: string | null
          pet_id?: string
          product_name?: string | null
          tenant_id?: string
          updated_at?: string
          vaccination_type?: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vaccinations_card_document_id_fkey"
            columns: ["card_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vaccinations_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vaccinations_pet_id_fkey"
            columns: ["pet_id"]
            isOneToOne: false
            referencedRelation: "pets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vaccinations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vaccinations_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vaccine_types: {
        Row: {
          active: boolean
          code: string
          created_at: string
          default_validity_months: number
          help_text: string | null
          id: string
          name: string
          sort_order: number
          species: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          default_validity_months?: number
          help_text?: string | null
          id?: string
          name: string
          sort_order?: number
          species?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          default_validity_months?: number
          help_text?: string | null
          id?: string
          name?: string
          sort_order?: number
          species?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vaccine_types_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      van_workflow_settings: {
        Row: {
          created_at: string
          day_end_time: string
          day_start_time: string
          id: string
          max_travel_gap_minutes: number
          min_travel_gap_minutes: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_end_time?: string
          day_start_time?: string
          id?: string
          max_travel_gap_minutes?: number
          min_travel_gap_minutes?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_end_time?: string
          day_start_time?: string
          id?: string
          max_travel_gap_minutes?: number
          min_travel_gap_minutes?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "van_workflow_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      vets: {
        Row: {
          clinic_address: string | null
          contact_number: string | null
          created_at: string
          customer_id: string | null
          email: string | null
          id: string
          practice_name: string | null
          tenant_id: string
          updated_at: string
          vet_name: string | null
        }
        ComputedFields: never
        Insert: {
          clinic_address?: string | null
          contact_number?: string | null
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          practice_name?: string | null
          tenant_id: string
          updated_at?: string
          vet_name?: string | null
        }
        Update: {
          clinic_address?: string | null
          contact_number?: string | null
          created_at?: string
          customer_id?: string | null
          email?: string | null
          id?: string
          practice_name?: string | null
          tenant_id?: string
          updated_at?: string
          vet_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      xero_contacts_staging: {
        Row: {
          account_number: string | null
          address_line_1: string | null
          address_line_2: string | null
          city: string | null
          contact_status: string | null
          created_at: string
          email: string | null
          first_name: string | null
          id: string
          last_name: string | null
          match_state: string
          match_type: string | null
          matched_customer_id: string | null
          name: string | null
          phone: string | null
          postcode: string | null
          province: string | null
          pulled_at: string
          tenant_id: string
          updated_at: string
          xero_contact_id: string
        }
        ComputedFields: never
        Insert: {
          account_number?: string | null
          address_line_1?: string | null
          address_line_2?: string | null
          city?: string | null
          contact_status?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          match_state?: string
          match_type?: string | null
          matched_customer_id?: string | null
          name?: string | null
          phone?: string | null
          postcode?: string | null
          province?: string | null
          pulled_at?: string
          tenant_id: string
          updated_at?: string
          xero_contact_id: string
        }
        Update: {
          account_number?: string | null
          address_line_1?: string | null
          address_line_2?: string | null
          city?: string | null
          contact_status?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          match_state?: string
          match_type?: string | null
          matched_customer_id?: string | null
          name?: string | null
          phone?: string | null
          postcode?: string | null
          province?: string | null
          pulled_at?: string
          tenant_id?: string
          updated_at?: string
          xero_contact_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "xero_contacts_staging_matched_customer_id_fkey"
            columns: ["matched_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xero_contacts_staging_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      xero_import_addresses: {
        Row: {
          batch: string
          city: string | null
          created_at: string
          customer_no: string
          id: string
          label: string | null
          line1: string | null
          line2: string | null
          postcode: string | null
          province: string | null
          suburb: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          batch?: string
          city?: string | null
          created_at?: string
          customer_no: string
          id?: string
          label?: string | null
          line1?: string | null
          line2?: string | null
          postcode?: string | null
          province?: string | null
          suburb?: string | null
          tenant_id?: string
        }
        Update: {
          batch?: string
          city?: string | null
          created_at?: string
          customer_no?: string
          id?: string
          label?: string | null
          line1?: string | null
          line2?: string | null
          postcode?: string | null
          province?: string | null
          suburb?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      xero_import_customers: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          alt_phone: string | null
          batch: string
          city: string | null
          created_at: string
          customer_no: string
          decision: string
          email: string | null
          first_name: string | null
          full_name: string | null
          id: string
          internal_notes: string | null
          last_name: string | null
          merge_into_customer_no: string | null
          mobile_clean: string | null
          mobile_raw: string | null
          postcode: string | null
          province: string | null
          suburb: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          alt_phone?: string | null
          batch?: string
          city?: string | null
          created_at?: string
          customer_no: string
          decision?: string
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string
          internal_notes?: string | null
          last_name?: string | null
          merge_into_customer_no?: string | null
          mobile_clean?: string | null
          mobile_raw?: string | null
          postcode?: string | null
          province?: string | null
          suburb?: string | null
          tenant_id?: string
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          alt_phone?: string | null
          batch?: string
          city?: string | null
          created_at?: string
          customer_no?: string
          decision?: string
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          id?: string
          internal_notes?: string | null
          last_name?: string | null
          merge_into_customer_no?: string | null
          mobile_clean?: string | null
          mobile_raw?: string | null
          postcode?: string | null
          province?: string | null
          suburb?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      xero_import_pets: {
        Row: {
          batch: string
          behaviour_notes: string | null
          breed: string | null
          created_at: string
          customer_no: string
          id: string
          pet_name: string | null
          pet_no: string
          special_handling: boolean
          species: string | null
          species_clean: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          batch?: string
          behaviour_notes?: string | null
          breed?: string | null
          created_at?: string
          customer_no: string
          id?: string
          pet_name?: string | null
          pet_no: string
          special_handling?: boolean
          species?: string | null
          species_clean?: string | null
          tenant_id?: string
        }
        Update: {
          batch?: string
          behaviour_notes?: string | null
          breed?: string | null
          created_at?: string
          customer_no?: string
          id?: string
          pet_name?: string | null
          pet_no?: string
          special_handling?: boolean
          species?: string | null
          species_clean?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      xero_settings: {
        Row: {
          auto_push: boolean
          branding_theme_id: string | null
          created_at: string
          credit_account: string | null
          credit_sync_from: string
          default_sales_account: string
          default_tax_type: string
          enabled: boolean
          id: string
          last_test_at: string | null
          last_test_result: string | null
          line_amount_type: string
          payment_accounts: NonNullable<Json>
          service_account_codes: NonNullable<Json>
          sync_payments: boolean
          tenant_id: string
          updated_at: string
          xero_tenant_id: string | null
          xero_tenant_name: string | null
          zero_rated_tax_type: string
        }
        ComputedFields: never
        Insert: {
          auto_push?: boolean
          branding_theme_id?: string | null
          created_at?: string
          credit_account?: string | null
          credit_sync_from?: string
          default_sales_account?: string
          default_tax_type?: string
          enabled?: boolean
          id?: string
          last_test_at?: string | null
          last_test_result?: string | null
          line_amount_type?: string
          payment_accounts?: NonNullable<Json>
          service_account_codes?: NonNullable<Json>
          sync_payments?: boolean
          tenant_id: string
          updated_at?: string
          xero_tenant_id?: string | null
          xero_tenant_name?: string | null
          zero_rated_tax_type?: string
        }
        Update: {
          auto_push?: boolean
          branding_theme_id?: string | null
          created_at?: string
          credit_account?: string | null
          credit_sync_from?: string
          default_sales_account?: string
          default_tax_type?: string
          enabled?: boolean
          id?: string
          last_test_at?: string | null
          last_test_result?: string | null
          line_amount_type?: string
          payment_accounts?: NonNullable<Json>
          service_account_codes?: NonNullable<Json>
          sync_payments?: boolean
          tenant_id?: string
          updated_at?: string
          xero_tenant_id?: string | null
          xero_tenant_name?: string | null
          zero_rated_tax_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "xero_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      xero_sync_log: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_label: string | null
          entity_type: string
          error_message: string | null
          id: string
          payload: Json | null
          status: string
          tenant_id: string
          triggered_by: string | null
          xero_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_label?: string | null
          entity_type: string
          error_message?: string | null
          id?: string
          payload?: Json | null
          status: string
          tenant_id: string
          triggered_by?: string | null
          xero_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_label?: string | null
          entity_type?: string
          error_message?: string | null
          id?: string
          payload?: Json | null
          status?: string
          tenant_id?: string
          triggered_by?: string | null
          xero_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "xero_sync_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "xero_sync_log_triggered_by_fkey"
            columns: ["triggered_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      xero_sync_queue: {
        Row: {
          attempts: number
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          last_error: string | null
          run_after: string
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          last_error?: string | null
          run_after?: string
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          last_error?: string | null
          run_after?: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "xero_sync_queue_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      customer_aging: {
        Row: {
          credit_balance: number | null
          current_bucket: number | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_number: string | null
          days_1_30: number | null
          days_31_60: number | null
          days_61_90: number | null
          days_over_90: number | null
          net_due: number | null
          tenant_id: string | null
          total_due: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_credit_balances: {
        Row: {
          balance: number | null
          customer_id: string | null
          last_entry_date: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "customer_credit_ledger_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_credit_ledger_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      email_transport_settings_safe: {
        Row: {
          created_at: string | null
          from_email: string | null
          from_name: string | null
          has_password: boolean | null
          last_test_at: string | null
          last_test_error: string | null
          last_test_ok: boolean | null
          provider: string | null
          reply_to: string | null
          smtp_host: string | null
          smtp_port: number | null
          smtp_secure: string | null
          smtp_username: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          from_email?: string | null
          from_name?: string | null
          has_password?: never
          last_test_at?: string | null
          last_test_error?: string | null
          last_test_ok?: boolean | null
          provider?: string | null
          reply_to?: string | null
          smtp_host?: string | null
          smtp_port?: number | null
          smtp_secure?: string | null
          smtp_username?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          from_email?: string | null
          from_name?: string | null
          has_password?: never
          last_test_at?: string | null
          last_test_error?: string | null
          last_test_ok?: boolean | null
          provider?: string | null
          reply_to?: string | null
          smtp_host?: string | null
          smtp_port?: number | null
          smtp_secure?: string | null
          smtp_username?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_transport_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      v_stock_on_hand: {
        Row: {
          last_movement_at: string | null
          location_id: string | null
          product_id: string | null
          qty_on_hand: number | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "stock_movements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "stock_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _auto_invoice_enabled: {
        Args: { p_service: string; p_tenant_id: string }
        Returns: boolean
      }
      _customer_notify_status: {
        Args: { target_customer_id: string }
        Returns: Database["public"]["Enums"]["notification_status"]
      }
      _daycare_billed_in_xero: {
        Args: {
          p_customer_id: string
          p_period_start: string
          p_tenant_id: string
        }
        Returns: boolean
      }
      _daycare_billing_rows: {
        Args: { p_period_start: string; p_tenant_id: string }
        Returns: {
          amount: number
          base_amount: number
          customer_email: string
          customer_id: string
          customer_name: string
          days_all: number
          days_used: number
          discount_pct: number
          end_date: string
          enrolment_id: string
          notice_label: string
          pet_name: string
          plan_name: string
        }[]
      }
      _daycare_count_days: {
        Args: { p_days: string[]; p_from: string; p_to: string }
        Returns: number
      }
      _grooming_kiosk_find: {
        Args: { p_pin: string; p_tenant: string }
        Returns: string
      }
      _invoice_locked: { Args: { p_invoice_id: string }; Returns: boolean }
      _period_bounds: {
        Args: { p_anchor: string }
        Returns: {
          period_end: string
          period_start: string
        }[]
      }
      _strip_auto_invoice_lines: {
        Args: { p_source_id: string; p_source_type: string }
        Returns: undefined
      }
      _strip_transport_leg_lines: {
        Args: { p_leg_id: string }
        Returns: undefined
      }
      accept_daycare_estimate: {
        Args: { p_estimate_id: string }
        Returns: string
      }
      accept_estimate: { Args: { p_estimate_id: string }; Returns: string }
      accept_public_quote: { Args: { p_token: string }; Returns: Json }
      adjust_customer_credit: {
        Args: { p_amount: number; p_customer_id: string; p_notes: string }
        Returns: string
      }
      allocate_customer_credit: {
        Args: {
          p_amount: number
          p_customer_id: string
          p_invoice_id: string
          p_notes?: string
        }
        Returns: string
      }
      allocate_grooming_day_numbers: {
        Args: { p_day: string; p_tenant: string }
        Returns: undefined
      }
      allocate_payment: {
        Args: { p_allocations: Json; p_payment_id: string }
        Returns: Json
      }
      apply_cancellation_fee: {
        Args: { p_booking_id: string; p_reason?: string; p_waive?: boolean }
        Returns: Json
      }
      apply_credit_note: {
        Args: {
          p_amount: number
          p_credit_note_id: string
          p_invoice_id: string
        }
        Returns: string
      }
      apply_late_collection: {
        Args: {
          p_booking_id: string
          p_collected_at?: string
          p_convert_overnight?: boolean
          p_note?: string
          p_waive?: boolean
        }
        Returns: Json
      }
      apply_price_increase: {
        Args: {
          p_dry_run?: boolean
          p_percent: number
          p_round_to?: number
          p_targets?: string[]
          p_tenant_id: string
        }
        Returns: Json
      }
      booking_cancellation_quote: {
        Args: { p_at?: string; p_booking_id: string }
        Returns: Json
      }
      booking_payment_gate: {
        Args: { p_service: string; p_tenant: string }
        Returns: {
          gated: boolean
          hold_hours: number
        }[]
      }
      booking_payment_satisfied: {
        Args: { p_booking_id: string }
        Returns: boolean
      }
      booking_photo_gate: {
        Args: { p_booking_id: string }
        Returns: {
          pet_id: string
          pet_name: string
          status: string
        }[]
      }
      booking_vaccination_gate: {
        Args: { p_booking_id: string }
        Returns: {
          expiry_date: string
          has_certificate: boolean
          label: string
          pet_id: string
          pet_name: string
          status: string
          vaccine_type: string
        }[]
      }
      charge_arrival_parasite_treatment: {
        Args: {
          p_booking_id: string
          p_kind?: string
          p_note?: string
          p_pet_id: string
          p_product?: string
        }
        Returns: Json
      }
      charge_failed_collection: {
        Args: { p_booking_id: string; p_note?: string; p_waive?: boolean }
        Returns: Json
      }
      charge_hotel_extra_food: {
        Args: { p_booking_id: string; p_days?: number; p_note?: string }
        Returns: Json
      }
      charge_overdue_interest: {
        Args: { p_as_of?: string; p_preview?: boolean; p_tenant_id: string }
        Returns: Json
      }
      complete_pos_sale: {
        Args: {
          p_customer_id: string
          p_discount?: number
          p_invoice_id?: string
          p_lines: Json
          p_location_id: string
          p_notes?: string
          p_tenant_id: string
          p_tenders?: Json
          p_till_name?: string
        }
        Returns: {
          change: number
          invoice_id: string
          invoice_number: string
          paid: number
          total: number
        }[]
      }
      create_checkout_groom: {
        Args: {
          p_hotel_booking_id: string
          p_package_id: string
          p_pet_id: string
          p_start_time?: string
        }
        Returns: string
      }
      current_customer_id: {
        Args: { target_tenant_id: string }
        Returns: string
      }
      current_profile_id: { Args: Record<PropertyKey, never>; Returns: string }
      customer_hotel_review: { Args: { p_booking_id: string }; Returns: Json }
      customer_type_for_service: {
        Args: { p_service: Database["public"]["Enums"]["service_type"] }
        Returns: string
      }
      daycare_day_availability: {
        Args: { p_end: string; p_start: string; p_tenant_id: string }
        Returns: {
          capacity: number
          day: string
          expected: number
        }[]
      }
      daycare_end_enrolment: {
        Args: {
          p_end_date: string
          p_enrolment_id: string
          p_notice_date?: string
          p_preview?: boolean
          p_reason?: string
        }
        Returns: Json
      }
      daycare_expire_catchup_credits: {
        Args: { p_tenant_id?: string }
        Returns: number
      }
      daycare_free_groom_available: {
        Args: {
          p_day: string
          p_exclude_booking?: string
          p_pet: string
          p_tenant: string
        }
        Returns: boolean
      }
      daycare_grant_closure_credits: {
        Args: { p_end: string; p_start: string; p_tenant_id: string }
        Returns: number
      }
      daycare_notice_quote: {
        Args: { p_enrolment_id: string; p_notice_date?: string }
        Returns: Json
      }
      daycare_prorata_quote: { Args: { p_enrolment_id: string }; Returns: Json }
      daycare_redeem_catchup_credit: {
        Args: { p_booking_id?: string; p_credit_id: string; p_used_on: string }
        Returns: {
          created_at: string
          created_by: string | null
          customer_id: string
          enrolment_id: string | null
          expires_on: string
          id: string
          missed_date: string
          notes: string | null
          pet_id: string | null
          reason: string
          status: string
          tenant_id: string
          updated_at: string
          used_booking_id: string | null
          used_on: string | null
        }
        SetofOptions: {
          from: "*"
          to: "daycare_catchup_credits"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decline_hotel_groom: {
        Args: { p_reason: string; p_request_id: string }
        Returns: undefined
      }
      delete_booking: { Args: { p_booking_id: string }; Returns: undefined }
      delete_customer: { Args: { p_customer_id: string }; Returns: undefined }
      delete_daycare_enrolment: {
        Args: { p_enrolment_id: string }
        Returns: undefined
      }
      delete_pet: { Args: { p_pet_id: string }; Returns: undefined }
      distance_km: {
        Args: { p_lat1: number; p_lat2: number; p_lng1: number; p_lng2: number }
        Returns: number
      }
      document_hard_delete: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      draft_hotel_pet_removal_credit: {
        Args: { p_booking_id: string; p_old_pets: Json }
        Returns: string
      }
      ensure_booking_invoice: {
        Args: { p_booking_id: string }
        Returns: string
      }
      ensure_booking_invoice_before_hotel_review: {
        Args: { p_booking_id: string }
        Returns: string
      }
      ensure_daycare_prorata_invoice: {
        Args: { p_enrolment_id: string }
        Returns: string
      }
      ensure_draft_invoice: {
        Args: {
          p_customer_id: string
          p_notes_label?: string
          p_period_end?: string
          p_period_start?: string
          p_tenant_id: string
        }
        Returns: string
      }
      expire_quote_holds: { Args: Record<PropertyKey, never>; Returns: number }
      export_customers_for_xero: {
        Args: { p_active_only?: boolean; p_tenant_id: string }
        Returns: {
          address_line_1: string
          address_line_2: string
          city: string
          customer_types: string
          date_added: string
          email: string
          first_name: string
          full_name: string
          last_name: string
          mobile: string
          original_xero_name: string
          pet_count: number
          phone_alt: string
          postcode: string
          province: string
          sk_number: string
          status: string
          suburb: string
        }[]
      }
      export_pets_for_xero: {
        Args: { p_active_only?: boolean; p_tenant_id: string }
        Returns: {
          breed: string
          date_of_birth: string
          owner_email: string
          owner_mobile: string
          owner_name: string
          owner_sk_number: string
          pet_name: string
          size: string
          sp_number: string
          species: string
        }[]
      }
      find_customer_email_duplicates: {
        Args: { target_customer_id: string }
        Returns: {
          customer_number: string
          email: string
          full_name: string
          id: string
          status: string
        }[]
      }
      generate_monthly_daycare_invoices: {
        Args: {
          p_issue?: boolean
          p_period_start: string
          p_preview?: boolean
          p_tenant_id: string
        }
        Returns: Json
      }
      get_hotel_guidelines: {
        Args: { p_tenant: string }
        Returns: {
          guidelines_md: string
          guidelines_version: number
        }[]
      }
      get_public_invoice: { Args: { p_token: string }; Returns: Json }
      get_public_quote: { Args: { p_token: string }; Returns: Json }
      grooming_auto_discount: {
        Args: { p_booking_id: string }
        Returns: {
          daycare_pct: number
          puppy_pct: number
        }[]
      }
      grooming_can_confirm_booking: {
        Args: { p_booking_id: string }
        Returns: {
          expiry_date: string
          pet_id: string
          pet_name: string
          status: string
          vaccine_type: string
        }[]
      }
      grooming_checkout_discount_pct: {
        Args: { p_booking_id: string }
        Returns: number
      }
      grooming_day_availability: {
        Args: { p_day: string; p_tenant_id: string }
        Returns: Json
      }
      grooming_invoice_release_day: {
        Args: { p_start: string; p_tenant: string }
        Returns: string
      }
      grooming_kiosk_action: {
        Args: {
          p_action: string
          p_booking_id: string
          p_notes?: string
          p_pin: string
        }
        Returns: string
      }
      grooming_kiosk_has_pin: {
        Args: { p_tenant: string }
        Returns: {
          has_pin: boolean
          id: string
        }[]
      }
      grooming_kiosk_set_pin: {
        Args: { p_pin: string; p_staff_id: string }
        Returns: undefined
      }
      grooming_kiosk_verify_pin: {
        Args: { p_pin: string; p_tenant: string }
        Returns: {
          display_name: string
          id: string
        }[]
      }
      grooming_numbers_for_day: {
        Args: { p_day: string; p_tenant: string }
        Returns: {
          booking_id: string
          waiting_number: number
        }[]
      }
      grooming_pick_resource: {
        Args: {
          p_customer_id?: string
          p_end: string
          p_exclude_booking_id?: string
          p_service_type?: string
          p_start: string
          p_tenant_id: string
        }
        Returns: string
      }
      grooming_sync_booking_addon_lines: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      grooming_sync_instruction_addons: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      grooming_sync_visit_discount: {
        Args: { p_invoice_id: string }
        Returns: undefined
      }
      hotel_booking_stay_lines: {
        Args: { p_booking_id: string }
        Returns: {
          description: string
          line_total: number
          quantity: number
          unit_price: number
        }[]
      }
      hotel_can_confirm_booking: {
        Args: { p_booking_id: string }
        Returns: {
          expiry_date: string
          pet_id: string
          pet_name: string
          status: string
          vaccine_type: string
        }[]
      }
      hotel_convert_enquiry: { Args: { p_request_id: string }; Returns: string }
      hotel_day_availability: {
        Args: {
          p_end: string
          p_exclude_booking_id?: string
          p_start: string
          p_tenant_id: string
        }
        Returns: {
          capacity: number
          day: string
          resource_id: string
          resource_name: string
          used: number
        }[]
      }
      hotel_daycare_free_groom_available: {
        Args: {
          p_day: string
          p_exclude_booking?: string
          p_exclude_request?: string
          p_pet: string
          p_tenant: string
        }
        Returns: boolean
      }
      hotel_early_checkout: {
        Args: { p_booking_id: string; p_collected_at?: string; p_note?: string }
        Returns: Json
      }
      hotel_house_availability: {
        Args: {
          p_end: string
          p_species?: string
          p_start: string
          p_tenant_id: string
        }
        Returns: {
          capacity: number
          day: string
          used: number
        }[]
      }
      hotel_movement_block: {
        Args: { p_date: string; p_kind: string; p_tenant_id: string }
        Returns: string
      }
      hotel_paperwork_alerts: {
        Args: { p_days?: number; p_tenant_id: string }
        Returns: {
          booking_id: string
          booking_number: string
          customer_name: string
          issues: string[]
          pet_names: string
          start_date: string
        }[]
      }
      hotel_pay_in_full: { Args: { p_booking_id: string }; Returns: string }
      hotel_pencilled_by_day: {
        Args: {
          p_end: string
          p_exclude_estimate_id?: string
          p_start: string
          p_tenant_id: string
        }
        Returns: {
          accommodation_type: string
          day: string
          pets: number
        }[]
      }
      hotel_quote_sync_grooms: {
        Args: { p_estimate_id: string }
        Returns: undefined
      }
      hotel_required_percent: {
        Args: {
          p_cutoff?: number
          p_deposit?: number
          p_override?: number
          p_start: string
          p_today: string
        }
        Returns: number
      }
      hotel_review_action: {
        Args: { p_action: string; p_booking_id: string; p_data?: Json }
        Returns: string
      }
      hotel_stay_lines: {
        Args: {
          p_accommodation_type: string
          p_end: string
          p_pet_count: number
          p_species: string
          p_start: string
          p_tenant_id: string
        }
        Returns: {
          description: string
          line_total: number
          quantity: number
          unit_price: number
        }[]
      }
      hotel_stay_lines_pets: {
        Args: {
          p_end: string
          p_pets: Json
          p_species: string
          p_start: string
          p_tenant_id: string
        }
        Returns: {
          description: string
          line_total: number
          quantity: number
          unit_price: number
        }[]
      }
      import_new_stock: {
        Args: {
          p_import_id: string
          p_location_id: string
          p_rows: Json
          p_tenant_id: string
        }
        Returns: number
      }
      invoice_yoco_enabled: { Args: { p_invoice_id: string }; Returns: boolean }
      is_closed: {
        Args: {
          p_billable_only?: boolean
          p_date: string
          p_service?: string
          p_tenant_id: string
        }
        Returns: boolean
      }
      is_hotel_groom_notification: {
        Args: { _booking_id: string; _event_type: string; _tenant_id: string }
        Returns: boolean
      }
      is_platform_owner: { Args: Record<PropertyKey, never>; Returns: boolean }
      issue_booking_invoice: { Args: { p_booking_id: string }; Returns: string }
      log_invoice_event: {
        Args: {
          p_event_type: string
          p_invoice_id: string
          p_notes?: string
          p_payload?: Json
          p_tenant_id: string
        }
        Returns: undefined
      }
      mark_invoice_sent: {
        Args: { p_invoice_id: string; p_kind?: string; p_recipient: string }
        Returns: undefined
      }
      next_booking_number: {
        Args: { target_tenant_id: string }
        Returns: string
      }
      next_credit_note_number: {
        Args: { target_tenant_id: string }
        Returns: string
      }
      next_customer_number: {
        Args: { target_tenant_id: string }
        Returns: string
      }
      next_estimate_number: {
        Args: { target_tenant_id: string }
        Returns: string
      }
      next_invoice_number: {
        Args: { target_tenant_id: string }
        Returns: string
      }
      next_pet_number: { Args: { target_tenant_id: string }; Returns: string }
      park_customer_credit: {
        Args: {
          p_amount: number
          p_customer_id: string
          p_entry_date?: string
          p_notes?: string
          p_source_payment_id?: string
        }
        Returns: string
      }
      payment_attempt_status: {
        Args: { p_attempt_id: string }
        Returns: {
          amount: number
          attempt_status: string
          balance_due: number
          invoice_number: string
          invoice_status: string
          paid: boolean
        }[]
      }
      pet_health_gate: {
        Args: { p_on?: string; p_pet_id: string }
        Returns: Json
      }
      pet_photo_status: {
        Args: { p_pet_ids: string[] }
        Returns: {
          document_id: string
          has_photo: boolean
          pet_id: string
          waived_until: string
        }[]
      }
      pet_vaccination_status: {
        Args: { p_on?: string; p_pet_id: string; p_service_type?: string }
        Returns: {
          expiry_date: string
          has_certificate: boolean
          label: string
          pet_id: string
          pet_name: string
          service_type: string
          status: string
          vaccine_type: string
        }[]
      }
      portal_cancel_booking: {
        Args: { p_booking_id: string; p_reason?: string }
        Returns: undefined
      }
      portal_hotel_quote_settings: {
        Args: { p_tenant_id: string }
        Returns: Json
      }
      portal_payment_options: {
        Args: { p_invoice_id: string }
        Returns: {
          mode: string
          payfast_enabled: boolean
        }[]
      }
      portal_reschedule_booking: {
        Args: { p_booking_id: string; p_end_at?: string; p_start_at: string }
        Returns: undefined
      }
      portal_service_gates: { Args: { p_tenant_id: string }; Returns: Json }
      preview_daycare_free_groom: {
        Args: {
          p_day: string
          p_exclude_booking?: string
          p_pet: string
          p_tenant: string
        }
        Returns: boolean
      }
      preview_hotel_daycare_free_groom: {
        Args: { p_day?: string; p_request_id: string }
        Returns: boolean
      }
      preview_monthly_daycare_breakdown: {
        Args: { p_period_start: string; p_tenant_id: string }
        Returns: {
          amount: number
          customer_email: string
          customer_id: string
          customer_name: string
          end_date: string
          enrolment_id: string
          pet_name: string
          plan_name: string
        }[]
      }
      public_daycare_info: {
        Args: { p_day?: string; p_tenant_id: string }
        Returns: Json
      }
      public_grooming_catalog: { Args: { p_tenant_id: string }; Returns: Json }
      public_grooming_slots: {
        Args: {
          p_day: string
          p_kind: string
          p_minutes: number
          p_tenant_id: string
        }
        Returns: Json
      }
      public_hotel_rates: { Args: { p_tenant_id: string }; Returns: Json }
      public_tenant_info: { Args: { p_slug?: string }; Returns: Json }
      public_transport_info: {
        Args: { p_day?: string; p_tenant_id: string }
        Returns: Json
      }
      rebill_invoice: {
        Args: { p_invoice_id: string; p_reason: string }
        Returns: string
      }
      recompute_invoice_payments: {
        Args: { p_invoice_id: string }
        Returns: undefined
      }
      record_bank_statement_payment: {
        Args: {
          p_allocations: Json
          p_customer_id: string
          p_line_id: string
          p_settled?: Json
        }
        Returns: Json
      }
      record_customer_prepayment: {
        Args: {
          p_amount: number
          p_customer_id: string
          p_method: string
          p_notes?: string
          p_paid_on?: string
          p_reference?: string
        }
        Returns: Json
      }
      record_manual_refund: {
        Args: {
          p_amount: number
          p_credit_note_id?: string
          p_method?: Database["public"]["Enums"]["payment_method"]
          p_notes?: string
          p_payment_id: string
          p_reference?: string
          p_refund_date?: string
        }
        Returns: string
      }
      release_due_grooming_invoices: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      release_expired_payment_holds: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      schedule_hotel_groom: {
        Args: {
          p_end_at: string
          p_notes?: string
          p_package_id?: string
          p_request_id: string
          p_resource_id?: string
          p_start_at: string
        }
        Returns: string
      }
      service_group: { Args: { p_service: string }; Returns: string }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      stay_play_ensure_sessions: {
        Args: { p_booking_id: string; p_origin: string }
        Returns: undefined
      }
      submit_accommodation_form: {
        Args: { p_booking_id: string; p_payload: Json }
        Returns: string
      }
      swap_customer_account_holder: {
        Args: { p_contact_id: string }
        Returns: undefined
      }
      sync_hotel_daycare_credits: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      sync_hotel_deposit_invoice: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      sync_hotel_grooming_requests: {
        Args: { p_booking_id: string; p_payload: Json }
        Returns: undefined
      }
      sync_hotel_transport_legs: {
        Args: { p_hotel_booking_id: string }
        Returns: undefined
      }
      tenant_gateway_enabled: {
        Args: { target_provider: string; target_tenant_id: string }
        Returns: boolean
      }
      transport_can_assign_leg: {
        Args: { _booking_id: string; _resource_id: string }
        Returns: Json
      }
      transport_day_load: {
        Args: {
          p_end: string
          p_exclude_booking_id?: string
          p_start: string
          p_tenant_id: string
        }
        Returns: {
          day: string
          max_stops: number
          resource_id: string
          resource_name: string
          stops: number
        }[]
      }
      transport_radius_check: {
        Args: { p_lat: number; p_lng: number; p_tenant_id: string }
        Returns: Json
      }
      user_can_access_customer: {
        Args: { target_customer_id: string; target_tenant_id: string }
        Returns: boolean
      }
      user_can_access_pet: {
        Args: { target_pet_id: string; target_tenant_id: string }
        Returns: boolean
      }
      user_has_permission: {
        Args: { permission_code: string; target_tenant_id: string }
        Returns: boolean
      }
      user_has_tenant_access: {
        Args: { target_tenant_id: string }
        Returns: boolean
      }
      van_can_assign_stop: {
        Args: { _booking_id: string; _resource_id: string }
        Returns: Json
      }
      vax_code_norm: { Args: { p: string }; Returns: string }
      vax_outstanding_by_pet: {
        Args: { p_customer?: string; p_tenant: string }
        Returns: {
          customer_id: string
          outstanding: number
          pet_id: string
          pet_name: string
        }[]
      }
      void_refund: { Args: { p_refund_id: string }; Returns: undefined }
      xero_drain_queue: { Args: Record<PropertyKey, never>; Returns: undefined }
      xero_enqueue: {
        Args: { _entity_id: string; _entity_type: string; _tenant_id: string }
        Returns: undefined
      }
      xero_reset_billing_data: {
        Args: { target_tenant_id: string }
        Returns: Json
      }
      yoco_department_selection_allows: {
        Args: { p_departments: string[]; p_settings: Json }
        Returns: boolean
      }
    }
    Enums: {
      attendance_status:
        | "expected"
        | "checked_in"
        | "checked_out"
        | "not_arrived"
        | "walk_in"
        | "cancelled"
      billing_status:
        | "draft"
        | "sent"
        | "accepted"
        | "issued"
        | "part_paid"
        | "paid"
        | "overdue"
        | "cancelled"
        | "expired"
      booking_photo_kind: "before" | "after" | "incident" | "general"
      booking_request_kind: "new" | "change" | "cancel"
      booking_request_status:
        | "pending_review"
        | "needs_info"
        | "approved"
        | "declined"
        | "converted"
      booking_source:
        | "website_form"
        | "customer_portal"
        | "staff_capture"
        | "email"
        | "phone"
        | "whatsapp"
      booking_status:
        | "draft"
        | "requested"
        | "needs_info"
        | "approved"
        | "confirmed"
        | "checked_in"
        | "in_progress"
        | "ready"
        | "checked_out"
        | "completed"
        | "cancelled"
        | "no_show"
        | "grooming"
        | "pending_payment"
      care_round_kind:
        | "fed_am"
        | "fed_pm"
        | "meds"
        | "walk"
        | "play"
        | "crate_clean"
        | "other"
      comms_channel: "email" | "whatsapp" | "sms"
      credit_note_status: "draft" | "issued" | "applied" | "cancelled"
      customer_credit_entry_type:
        | "overpayment"
        | "manual_adjustment"
        | "credit_note_unapplied"
        | "allocation"
        | "refund_out"
      customer_status: "active" | "inactive" | "archived"
      document_status:
        | "pending"
        | "uploaded"
        | "verified"
        | "rejected"
        | "expired"
      email_status: "queued" | "sent" | "failed" | "blocked"
      incident_category:
        | "vet"
        | "injury"
        | "escape"
        | "behaviour"
        | "illness"
        | "other"
      incident_severity: "note" | "concern" | "urgent"
      incident_state: "open" | "acknowledged" | "resolved"
      notification_event_type:
        | "booking_created"
        | "booking_rescheduled"
        | "booking_cancelled"
        | "booking_status_changed"
        | "booking_request_created"
        | "booking_request_status_changed"
        | "invoice_issued"
        | "invoice_reminder"
        | "invoice_paid"
        | "vax_expiring_30d"
        | "vax_expiring_7d"
        | "vax_expired"
        | "manual_message"
        | "customer_signup_pending"
        | "portal_invited"
        | "password_reset_requested"
        | "booking_cancellation_requested"
        | "booking_reminder_24h"
        | "payment_proof_uploaded"
        | "incident_raised"
      notification_status: "pending" | "sent" | "failed" | "skipped" | "blocked"
      payment_method: "eft" | "cash" | "card" | "yoko" | "payfast" | "other"
      payment_provider_mode: "test" | "live"
      payment_refund_state: "none" | "partial" | "full"
      pet_sex: "male" | "female" | "unknown"
      pet_size: "xsmall" | "small" | "medium" | "large" | "xlarge" | "xxlarge"
      pet_species: "dog" | "cat" | "other"
      refund_status:
        | "pending"
        | "processing"
        | "succeeded"
        | "failed"
        | "cancelled"
      resource_type:
        | "inhouse_grooming"
        | "mobile_van"
        | "transport_vehicle"
        | "daycare_area"
        | "hotel_area"
        | "cattery_area"
        | "retail_till"
      service_type:
        | "daycare"
        | "daycare_assessment"
        | "hotel_dog"
        | "hotel_cat"
        | "grooming_inhouse"
        | "grooming_mobile"
        | "pickup_dropoff"
      sterilised_status: "yes" | "no" | "unknown" | "not_applicable"
      stock_movement_reason:
        | "receive"
        | "sale"
        | "adjustment"
        | "wastage"
        | "return"
      tenant_status: "active" | "suspended" | "archived"
      user_type: "platform" | "staff" | "customer"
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
      attendance_status: [
        "expected",
        "checked_in",
        "checked_out",
        "not_arrived",
        "walk_in",
        "cancelled",
      ],
      billing_status: [
        "draft",
        "sent",
        "accepted",
        "issued",
        "part_paid",
        "paid",
        "overdue",
        "cancelled",
        "expired",
      ],
      booking_photo_kind: ["before", "after", "incident", "general"],
      booking_request_kind: ["new", "change", "cancel"],
      booking_request_status: [
        "pending_review",
        "needs_info",
        "approved",
        "declined",
        "converted",
      ],
      booking_source: [
        "website_form",
        "customer_portal",
        "staff_capture",
        "email",
        "phone",
        "whatsapp",
      ],
      booking_status: [
        "draft",
        "requested",
        "needs_info",
        "approved",
        "confirmed",
        "checked_in",
        "in_progress",
        "ready",
        "checked_out",
        "completed",
        "cancelled",
        "no_show",
        "grooming",
        "pending_payment",
      ],
      care_round_kind: [
        "fed_am",
        "fed_pm",
        "meds",
        "walk",
        "play",
        "crate_clean",
        "other",
      ],
      comms_channel: ["email", "whatsapp", "sms"],
      credit_note_status: ["draft", "issued", "applied", "cancelled"],
      customer_credit_entry_type: [
        "overpayment",
        "manual_adjustment",
        "credit_note_unapplied",
        "allocation",
        "refund_out",
      ],
      customer_status: ["active", "inactive", "archived"],
      document_status: [
        "pending",
        "uploaded",
        "verified",
        "rejected",
        "expired",
      ],
      email_status: ["queued", "sent", "failed", "blocked"],
      incident_category: [
        "vet",
        "injury",
        "escape",
        "behaviour",
        "illness",
        "other",
      ],
      incident_severity: ["note", "concern", "urgent"],
      incident_state: ["open", "acknowledged", "resolved"],
      notification_event_type: [
        "booking_created",
        "booking_rescheduled",
        "booking_cancelled",
        "booking_status_changed",
        "booking_request_created",
        "booking_request_status_changed",
        "invoice_issued",
        "invoice_reminder",
        "invoice_paid",
        "vax_expiring_30d",
        "vax_expiring_7d",
        "vax_expired",
        "manual_message",
        "customer_signup_pending",
        "portal_invited",
        "password_reset_requested",
        "booking_cancellation_requested",
        "booking_reminder_24h",
        "payment_proof_uploaded",
        "incident_raised",
      ],
      notification_status: ["pending", "sent", "failed", "skipped", "blocked"],
      payment_method: ["eft", "cash", "card", "yoko", "payfast", "other"],
      payment_provider_mode: ["test", "live"],
      payment_refund_state: ["none", "partial", "full"],
      pet_sex: ["male", "female", "unknown"],
      pet_size: ["xsmall", "small", "medium", "large", "xlarge", "xxlarge"],
      pet_species: ["dog", "cat", "other"],
      refund_status: [
        "pending",
        "processing",
        "succeeded",
        "failed",
        "cancelled",
      ],
      resource_type: [
        "inhouse_grooming",
        "mobile_van",
        "transport_vehicle",
        "daycare_area",
        "hotel_area",
        "cattery_area",
        "retail_till",
      ],
      service_type: [
        "daycare",
        "daycare_assessment",
        "hotel_dog",
        "hotel_cat",
        "grooming_inhouse",
        "grooming_mobile",
        "pickup_dropoff",
      ],
      sterilised_status: ["yes", "no", "unknown", "not_applicable"],
      stock_movement_reason: [
        "receive",
        "sale",
        "adjustment",
        "wastage",
        "return",
      ],
      tenant_status: ["active", "suspended", "archived"],
      user_type: ["platform", "staff", "customer"],
    },
  },
} as const
