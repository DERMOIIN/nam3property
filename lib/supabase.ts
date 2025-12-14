import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          name: string | null
          role: 'admin' | 'agent' | 'user'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          email: string
          name?: string | null
          role?: 'admin' | 'agent' | 'user'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          name?: string | null
          role?: 'admin' | 'agent' | 'user'
          created_at?: string
          updated_at?: string
        }
      }
      properties: {
        Row: {
          id: string
          title: string
          description: string | null
          price: number
          location: string
          bedrooms: number | null
          bathrooms: number | null
          area: number | null
          type: string
          status: 'available' | 'sold' | 'rented'
          agent_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          price: number
          location: string
          bedrooms?: number | null
          bathrooms?: number | null
          area?: number | null
          type: string
          status?: 'available' | 'sold' | 'rented'
          agent_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          price?: number
          location?: string
          bedrooms?: number | null
          bathrooms?: number | null
          area?: number | null
          type?: string
          status?: 'available' | 'sold' | 'rented'
          agent_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
