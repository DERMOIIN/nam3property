import { supabase } from "@/lib/supabase"

export type PropertyEventType = "view" | "whatsapp_click" | "share_click" | "favorite_click"
export type PropertyEventPropertyType = "regular" | "featured" | "hot_sale" | "priority"

export interface TrackPropertyEventInput {
  propertyId: string
  propertyType: PropertyEventPropertyType
  eventType: PropertyEventType
  source: string
  metadata?: Record<string, any>
}

export async function trackPropertyEvent(input: TrackPropertyEventInput) {
  try {
    if (input.eventType === "view") {
      try {
        if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
          const key = `property_view_${input.propertyType}_${input.propertyId}_${input.source}`
          const now = Date.now()
          const raw = localStorage.getItem(key)

          if (raw) {
            const last = parseInt(raw, 10)
            const MIN_INTERVAL_MS = 2_000

            if (!Number.isNaN(last) && now - last < MIN_INTERVAL_MS) {
              return
            }
          }

          localStorage.setItem(key, String(now))
        }
      } catch (storageError) {
        console.warn("Unable to use localStorage for property view dedup:", storageError)
      }
    }

    const { error } = await supabase
      .from("property_events")
      .insert([
        {
          property_id: input.propertyId,
          property_type: input.propertyType,
          event_type: input.eventType,
          source: input.source,
          metadata: input.metadata ?? null,
          created_at: new Date().toISOString(),
        },
      ])

    if (error) {
      console.error("Error tracking property event:", error)
    }
  } catch (err) {
    console.error("Unexpected error tracking property event:", err)
  }
}
