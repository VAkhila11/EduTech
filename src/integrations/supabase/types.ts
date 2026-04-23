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
      colleges: {
        Row: {
          city: string | null
          code: string | null
          courses_offered: string[] | null
          created_at: string
          description: string | null
          district: string
          established_year: number | null
          facilities: string[] | null
          fees_max: number | null
          fees_min: number | null
          id: string
          name: string
          nirf_rank: number | null
          slug: string
          type: Database["public"]["Enums"]["college_type"]
          updated_at: string
          website: string | null
        }
        Insert: {
          city?: string | null
          code?: string | null
          courses_offered?: string[] | null
          created_at?: string
          description?: string | null
          district: string
          established_year?: number | null
          facilities?: string[] | null
          fees_max?: number | null
          fees_min?: number | null
          id?: string
          name: string
          nirf_rank?: number | null
          slug: string
          type: Database["public"]["Enums"]["college_type"]
          updated_at?: string
          website?: string | null
        }
        Update: {
          city?: string | null
          code?: string | null
          courses_offered?: string[] | null
          created_at?: string
          description?: string | null
          district?: string
          established_year?: number | null
          facilities?: string[] | null
          fees_max?: number | null
          fees_min?: number | null
          id?: string
          name?: string
          nirf_rank?: number | null
          slug?: string
          type?: Database["public"]["Enums"]["college_type"]
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      courses: {
        Row: {
          career_outcomes: string[] | null
          created_at: string
          description: string | null
          duration_years: number
          eligibility: string
          id: string
          level: Database["public"]["Enums"]["course_level"]
          name: string
          slug: string
          updated_at: string
        }
        Insert: {
          career_outcomes?: string[] | null
          created_at?: string
          description?: string | null
          duration_years: number
          eligibility: string
          id?: string
          level: Database["public"]["Enums"]["course_level"]
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          career_outcomes?: string[] | null
          created_at?: string
          description?: string | null
          duration_years?: number
          eligibility?: string
          id?: string
          level?: Database["public"]["Enums"]["course_level"]
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      cutoffs: {
        Row: {
          branch: string
          category: Database["public"]["Enums"]["user_category"]
          closing_rank: number
          college_id: string
          created_at: string
          exam_slug: string
          gender: Database["public"]["Enums"]["user_gender"]
          id: string
          year: number
        }
        Insert: {
          branch: string
          category: Database["public"]["Enums"]["user_category"]
          closing_rank: number
          college_id: string
          created_at?: string
          exam_slug: string
          gender: Database["public"]["Enums"]["user_gender"]
          id?: string
          year: number
        }
        Update: {
          branch?: string
          category?: Database["public"]["Enums"]["user_category"]
          closing_rank?: number
          college_id?: string
          created_at?: string
          exam_slug?: string
          gender?: Database["public"]["Enums"]["user_gender"]
          id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "cutoffs_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          conducting_body: string | null
          created_at: string
          description: string | null
          eligibility: string
          full_name: string
          id: string
          important_dates: Json | null
          name: string
          official_url: string | null
          slug: string
          syllabus: string | null
          updated_at: string
        }
        Insert: {
          conducting_body?: string | null
          created_at?: string
          description?: string | null
          eligibility: string
          full_name: string
          id?: string
          important_dates?: Json | null
          name: string
          official_url?: string | null
          slug: string
          syllabus?: string | null
          updated_at?: string
        }
        Update: {
          conducting_body?: string | null
          created_at?: string
          description?: string | null
          eligibility?: string
          full_name?: string
          id?: string
          important_dates?: Json | null
          name?: string
          official_url?: string | null
          slug?: string
          syllabus?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          category: string | null
          created_at: string
          display_order: number | null
          id: string
          question: string
          updated_at: string
        }
        Insert: {
          answer: string
          category?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          question: string
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          question?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          annual_family_income: number | null
          category: Database["public"]["Enums"]["user_category"] | null
          city: string | null
          class_level: string | null
          created_at: string
          email: string | null
          full_name: string | null
          gender: Database["public"]["Enums"]["user_gender"] | null
          id: string
          phone: string | null
          preferred_courses: string[] | null
          school: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          annual_family_income?: number | null
          category?: Database["public"]["Enums"]["user_category"] | null
          city?: string | null
          class_level?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["user_gender"] | null
          id?: string
          phone?: string | null
          preferred_courses?: string[] | null
          school?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          annual_family_income?: number | null
          category?: Database["public"]["Enums"]["user_category"] | null
          city?: string | null
          class_level?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          gender?: Database["public"]["Enums"]["user_gender"] | null
          id?: string
          phone?: string | null
          preferred_courses?: string[] | null
          school?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      queries: {
        Row: {
          answer: string | null
          answered_at: string | null
          answered_by: string | null
          created_at: string
          id: string
          question: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          id?: string
          question: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          answer?: string | null
          answered_at?: string | null
          answered_by?: string | null
          created_at?: string
          id?: string
          question?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scholarships: {
        Row: {
          amount: string | null
          created_at: string
          deadline: string | null
          description: string | null
          eligible_categories:
            | Database["public"]["Enums"]["user_category"][]
            | null
          eligible_courses: string[] | null
          eligible_genders: Database["public"]["Enums"]["user_gender"][] | null
          id: string
          max_annual_income: number | null
          name: string
          official_url: string | null
          provider: string
          slug: string
          updated_at: string
        }
        Insert: {
          amount?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          eligible_categories?:
            | Database["public"]["Enums"]["user_category"][]
            | null
          eligible_courses?: string[] | null
          eligible_genders?: Database["public"]["Enums"]["user_gender"][] | null
          id?: string
          max_annual_income?: number | null
          name: string
          official_url?: string | null
          provider: string
          slug: string
          updated_at?: string
        }
        Update: {
          amount?: string | null
          created_at?: string
          deadline?: string | null
          description?: string | null
          eligible_categories?:
            | Database["public"]["Enums"]["user_category"][]
            | null
          eligible_courses?: string[] | null
          eligible_genders?: Database["public"]["Enums"]["user_gender"][] | null
          id?: string
          max_annual_income?: number | null
          name?: string
          official_url?: string | null
          provider?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      college_type: "government" | "private" | "aided" | "autonomous"
      course_level: "after_10" | "after_12"
      user_category:
        | "OC"
        | "BC_A"
        | "BC_B"
        | "BC_C"
        | "BC_D"
        | "BC_E"
        | "SC"
        | "ST"
        | "EWS"
      user_gender: "male" | "female" | "other"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      college_type: ["government", "private", "aided", "autonomous"],
      course_level: ["after_10", "after_12"],
      user_category: [
        "OC",
        "BC_A",
        "BC_B",
        "BC_C",
        "BC_D",
        "BC_E",
        "SC",
        "ST",
        "EWS",
      ],
      user_gender: ["male", "female", "other"],
    },
  },
} as const
