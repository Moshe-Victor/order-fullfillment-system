
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "customers": {
                  Row: {
                    "address_line1": string | null,"address_line2": string,"email": string,"id": string,"name": string,"phone": string,"postcode": string | null,"town": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line1"?: string | null,"address_line2"?: string,"email": string,"id"?: string,"name": string,"phone"?: string,"postcode"?: string | null,"town"?: string | null
                  }
                  Update: {
                    "address_line1"?: string | null,"address_line2"?: string,"email"?: string,"id"?: string,"name"?: string,"phone"?: string,"postcode"?: string | null,"town"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"locations": {
                  Row: {
                    "id": string,"kind": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kind": string,"name": string
                  }
                  Update: {
                    "id"?: string,"kind"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"order_items": {
                  Row: {
                    "missing_quantity": number,"order_id": string,"quantity": number,"reserved_quantity": number,"unit_price_pence": number | null,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "missing_quantity"?: number,"order_id": string,"quantity": number,"reserved_quantity"?: number,"unit_price_pence"?: number | null,"variant_id": string
                  }
                  Update: {
                    "missing_quantity"?: number,"order_id"?: string,"quantity"?: number,"reserved_quantity"?: number,"unit_price_pence"?: number | null,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_changes": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"changed_by_name": string,"id": number,"order_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"changed_by_name": string,"id"?: never,"order_id": string,"status": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"changed_by_name"?: string,"id"?: never,"order_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_changes_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_status_changes_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address_line1": string | null,"address_line2": string,"created_at": string,"created_by": string | null,"created_by_name": string,"customer_id": string,"customer_name": string | null,"id": string,"method": string,"number": number,"postcode": string | null,"sending_location_id": string,"status": string,"town": string | null,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "address_line1"?: string | null,"address_line2"?: string,"created_at"?: string,"created_by"?: string | null,"created_by_name"?: string,"customer_id": string,"customer_name"?: string | null,"id": string,"method": string,"number"?: never,"postcode"?: string | null,"sending_location_id": string,"status"?: string,"town"?: string | null,"version"?: number
                  }
                  Update: {
                    "address_line1"?: string | null,"address_line2"?: string,"created_at"?: string,"created_by"?: string | null,"created_by_name"?: string,"customer_id"?: string,"customer_name"?: string | null,"id"?: string,"method"?: string,"number"?: never,"postcode"?: string | null,"sending_location_id"?: string,"status"?: string,"town"?: string | null,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_sending_location_id_fkey"
      columns: ["sending_location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    }
                  ]
                },"product_variants": {
                  Row: {
                    "code": string,"colour": string,"id": string,"product_id": string,"size": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"colour": string,"id"?: string,"product_id": string,"size": string
                  }
                  Update: {
                    "code"?: string,"colour"?: string,"id"?: string,"product_id"?: string,"size"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "category": string,"id": string,"name": string,"price_pence": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"id"?: string,"name": string,"price_pence": number
                  }
                  Update: {
                    "category"?: string,"id"?: string,"name"?: string,"price_pence"?: number
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "id": string,"location_id": string | null,"name": string,"roles": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"location_id"?: string | null,"name": string,"roles": (string)[]
                  }
                  Update: {
                    "id"?: string,"location_id"?: string | null,"name"?: string,"roles"?: (string)[]
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_changes": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"changed_by_name": string,"id": string,"location_id": string,"note": string,"on_hand_after": number,"quantity": number,"reason": string,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"changed_by_name"?: string,"id"?: string,"location_id": string,"note"?: string,"on_hand_after"?: number,"quantity": number,"reason": string,"variant_id": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"changed_by_name"?: string,"id"?: string,"location_id"?: string,"note"?: string,"on_hand_after"?: number,"quantity"?: number,"reason"?: string,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_changes_changed_by_fkey"
      columns: ["changed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_changes_variant_id_location_id_fkey"
      columns: ["variant_id","location_id"]
isOneToOne: false
      referencedRelation: "stock_levels"
      referencedColumns: ["variant_id","location_id"]
    }
                  ]
                },"stock_levels": {
                  Row: {
                    "in_transit": number,"location_id": string,"low_stock_level": number,"on_hand": number,"requested": number,"reserved": number,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "in_transit"?: number,"location_id": string,"low_stock_level"?: number,"on_hand"?: number,"requested"?: number,"reserved"?: number,"variant_id": string
                  }
                  Update: {
                    "in_transit"?: number,"location_id"?: string,"low_stock_level"?: number,"on_hand"?: number,"requested"?: number,"reserved"?: number,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_levels_location_id_fkey"
      columns: ["location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_levels_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"transfer_items": {
                  Row: {
                    "quantity": number,"received_quantity": number | null,"transfer_id": string,"variant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "quantity": number,"received_quantity"?: number | null,"transfer_id": string,"variant_id": string
                  }
                  Update: {
                    "quantity"?: number,"received_quantity"?: number | null,"transfer_id"?: string,"variant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transfer_items_transfer_id_fkey"
      columns: ["transfer_id"]
isOneToOne: false
      referencedRelation: "transfers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transfer_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "product_variants"
      referencedColumns: ["id"]
    }
                  ]
                },"transfer_steps": {
                  Row: {
                    "done_at": string,"done_by": string | null,"done_by_name": string,"step": string,"transfer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "done_at"?: string,"done_by"?: string | null,"done_by_name": string,"step": string,"transfer_id": string
                  }
                  Update: {
                    "done_at"?: string,"done_by"?: string | null,"done_by_name"?: string,"step"?: string,"transfer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transfer_steps_done_by_fkey"
      columns: ["done_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transfer_steps_transfer_id_fkey"
      columns: ["transfer_id"]
isOneToOne: false
      referencedRelation: "transfers"
      referencedColumns: ["id"]
    }
                  ]
                },"transfers": {
                  Row: {
                    "from_location_id": string,"id": string,"needs_check": boolean,"number": number,"order_id": string | null,"reason": string,"status": string,"to_location_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "from_location_id": string,"id": string,"needs_check"?: boolean,"number"?: never,"order_id"?: string | null,"reason": string,"status"?: string,"to_location_id": string
                  }
                  Update: {
                    "from_location_id"?: string,"id"?: string,"needs_check"?: boolean,"number"?: never,"order_id"?: string | null,"reason"?: string,"status"?: string,"to_location_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transfers_from_location_id_fkey"
      columns: ["from_location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transfers_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transfers_to_location_id_fkey"
      columns: ["to_location_id"]
isOneToOne: false
      referencedRelation: "locations"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "add_product":
{ Args: { "category": string,"id": string,"name": string,"price_pence": number,"variants": Json }; Returns: undefined
                           },
"add_user":
{ Args: { "email": string,"id": string,"location_id"?: string,"name": string,"password": string,"roles": (string)[] }; Returns: undefined
                           },
"change_user":
{ Args: { "id": string,"location_id"?: string,"name": string,"roles": (string)[] }; Returns: boolean
                           },
"confirm_order":
{ Args: { "id": string,"items_pence": number,"version": number }; Returns: boolean
                           },
"list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"id": string,"location_id": string,"name": string,"roles": (string)[]
            }[]
                           },
"receive_transfer":
{ Args: { "id": string,"items": Json }; Returns: boolean
                           },
"replace_missing_items":
{ Args: { "id": string,"supplies": Json,"version": number }; Returns: boolean
                           },
"report_missing_items":
{ Args: { "id": string,"items": Json,"version": number }; Returns: boolean
                           },
"request_transfer":
{ Args: { "from_location_id": string,"id": string,"items": Json,"reason": string,"to_location_id": string }; Returns: undefined
                           },
"save_draft_order":
{ Args: { "address_line1"?: string,"address_line2"?: string,"customer_id": string,"id": string,"items": Json,"method": string,"postcode"?: string,"sending_location_id": string,"town"?: string,"version": number }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
