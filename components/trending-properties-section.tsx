"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { trackPropertyEvent } from "@/lib/property-analytics"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MapPinIcon, HomeIcon, TrendingUpIcon } from "lucide-react"

interface TrendingStats {
  views: number
  whatsappClicks: number
}

type TrendingPropertyType = "regular" | "featured"

interface TrendingPropertyBase {
  id: string
  propertyType: TrendingPropertyType
  housing_name?: string
  title: string
  description?: string
  price: number
  location: string
  type?: string
  image_url?: string
  agent_whatsapp?: string
}

interface TrendingProperty extends TrendingPropertyBase {
  views: number
  whatsappClicks: number
  score: number
}

export function TrendingPropertiesSection() {
  const [properties, setProperties] = useState<TrendingProperty[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedProperty, setSelectedProperty] = useState<TrendingProperty | null>(null)

  useEffect(() => {
    fetchTrending()
  }, [])

  const fetchTrending = async () => {
    try {
      setIsLoading(true)

      const now = new Date()
      const sevenDaysAgo = new Date(now)
      sevenDaysAgo.setDate(now.getDate() - 7)

      const { data: events, error } = await supabase
        .from("property_events")
        .select("property_id, property_type, event_type, created_at")
        .gte("created_at", sevenDaysAgo.toISOString())
        .in("property_type", ["regular", "featured"])

      if (error) {
        console.error("Error fetching trending events:", error)
        setProperties([])
        return
      }

      if (!events || events.length === 0) {
        setProperties([])
        return
      }

      const statsMap = new Map<string, TrendingStats & { propertyType: TrendingPropertyType }>()

      ;(events as any[]).forEach((event) => {
        const key = `${event.property_type}:${event.property_id}`
        if (!statsMap.has(key)) {
          statsMap.set(key, { propertyType: event.property_type as TrendingPropertyType, views: 0, whatsappClicks: 0 })
        }
        const current = statsMap.get(key)!
        if (event.event_type === "view") {
          current.views += 1
        } else if (event.event_type === "whatsapp_click") {
          current.whatsappClicks += 1
        }
      })

      if (statsMap.size === 0) {
        setProperties([])
        return
      }

      const regularIds: string[] = []
      const featuredIds: string[] = []

      statsMap.forEach((value, key) => {
        const [, id] = key.split(":")
        if (value.propertyType === "regular") {
          regularIds.push(id)
        } else if (value.propertyType === "featured") {
          featuredIds.push(id)
        }
      })

      const uniqueRegularIds = Array.from(new Set(regularIds))
      const uniqueFeaturedIds = Array.from(new Set(featuredIds))

      const [regularRes, featuredRes] = await Promise.all([
        uniqueRegularIds.length
          ? supabase
              .from("properties")
              .select("id, housing_name, title, description, price, location, type, image_url, agent_whatsapp, status")
              .in("id", uniqueRegularIds)
              .eq("status", "available")
          : Promise.resolve({ data: [] as any[], error: null }),
        uniqueFeaturedIds.length
          ? supabase
              .from("featured_properties")
              .select("id, housing_name, title, description, price, location, type, image_url, agent_whatsapp, is_active")
              .in("id", uniqueFeaturedIds)
              .eq("is_active", true)
          : Promise.resolve({ data: [] as any[], error: null }),
      ])

      if ((regularRes as any).error) console.error("Error fetching regular properties for trending:", (regularRes as any).error)
      if ((featuredRes as any).error) console.error("Error fetching featured properties for trending:", (featuredRes as any).error)

      const regularMap = new Map<string, any>()
      ;((regularRes as any).data || []).forEach((p: any) => {
        regularMap.set(p.id, p)
      })

      const featuredMap = new Map<string, any>()
      ;((featuredRes as any).data || []).forEach((p: any) => {
        featuredMap.set(p.id, p)
      })

      const trending: TrendingProperty[] = []

      statsMap.forEach((stat, key) => {
        const [propertyType, id] = key.split(":") as [TrendingPropertyType, string]

        if (propertyType === "regular") {
          const p = regularMap.get(id)
          if (!p) return
          const score = stat.views + stat.whatsappClicks * 3
          trending.push({
            id,
            propertyType,
            housing_name: p.housing_name,
            title: p.title,
            description: p.description,
            price: p.price,
            location: p.location,
            type: p.type,
            image_url: p.image_url,
            agent_whatsapp: p.agent_whatsapp,
            views: stat.views,
            whatsappClicks: stat.whatsappClicks,
            score,
          })
        } else if (propertyType === "featured") {
          const p = featuredMap.get(id)
          if (!p) return
          const score = stat.views + stat.whatsappClicks * 3
          trending.push({
            id,
            propertyType,
            housing_name: p.housing_name,
            title: p.title,
            description: p.description,
            price: p.price,
            location: p.location,
            type: p.type,
            image_url: p.image_url,
            agent_whatsapp: p.agent_whatsapp,
            views: stat.views,
            whatsappClicks: stat.whatsappClicks,
            score,
          })
        }
      })

      const sorted = trending
        .sort((a, b) => {
          if (b.score !== a.score) return b.score - a.score
          if (b.views !== a.views) return b.views - a.views
          return (b.whatsappClicks || 0) - (a.whatsappClicks || 0)
        })
        .slice(0, 6)

      setProperties(sorted)
    } catch (err) {
      console.error("Error building trending properties:", err)
      setProperties([])
    } finally {
      setIsLoading(false)
    }
  }

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const handleWhatsAppClick = (property: TrendingProperty) => {
    if (property.id) {
      trackPropertyEvent({
        propertyId: property.id,
        propertyType: property.propertyType,
        eventType: "whatsapp_click",
        source: "home_trending_section",
      })
    }

    if (property.agent_whatsapp) {
      const name = property.housing_name || property.title
      const whatsappUrl = `https://wa.me/${property.agent_whatsapp}?text=Halo, saya tertarik dengan properti ${name} di ${property.location}. Bisa minta info lebih lanjut?`
      window.open(whatsappUrl, "_blank")
    } else {
      alert("Nomor WhatsApp agent tidak tersedia untuk properti ini")
    }
  }

  const handleOpenDetail = (property: TrendingProperty) => {
    setSelectedProperty(property)

    if (property.id) {
      trackPropertyEvent({
        propertyId: property.id,
        propertyType: property.propertyType,
        eventType: "view",
        source: "home_trending_section_detail",
      })
    }
  }

  if (isLoading) {
    return (
      <section className="py-10 sm:py-12 lg:py-14 bg-gradient-to-b from-white via-primary/5 to-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6 sm:mb-8">
            <div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 flex items-center gap-2">
                <TrendingUpIcon className="h-5 w-5 text-primary" />
                Trending Minggu Ini
              </h2>
              <p className="text-sm sm:text-base text-gray-600 mt-1">
                Properti paling banyak dilihat dan dihubungi via WhatsApp dalam 7 hari terakhir.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </section>
    )
  }

  if (!properties.length) {
    return (
      <section className="py-10 sm:py-12 lg:py-14 bg-gradient-to-b from-white via-primary/5 to-white">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-2 flex items-center justify-center gap-2">
              <TrendingUpIcon className="h-6 w-6 text-primary" />
              <span>Trending Minggu Ini</span>
            </h2>
            <p className="text-sm sm:text-base text-gray-700 max-w-2xl mx-auto">
              Belum ada data trending untuk minggu ini. Lihat properti terbaru di bawah!
            </p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-10 sm:py-12 lg:py-14 bg-gradient-to-b from-white via-primary/5 to-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-2 flex items-center justify-center gap-2">
            <TrendingUpIcon className="h-6 w-6 text-primary" />
            <span>Trending Minggu Ini</span>
          </h2>
          <p className="text-sm sm:text-base text-gray-700 max-w-2xl mx-auto">
            Gabungan properti regular dan unggulan yang paling sering dilihat dan dihubungi dalam 7 hari terakhir.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {properties.map((property) => (
            <div
              key={`${property.propertyType}-${property.id}`}
              className="group overflow-hidden bg-white border-2 border-primary/10 hover:border-primary/30 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 rounded-2xl flex flex-col"
            >
              <div className="aspect-video relative overflow-hidden">
                {property.image_url ? (
                  <Image
                    src={property.image_url}
                    alt={property.housing_name || property.title}
                    fill
                    className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-700"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-gray-100 via-white to-primary/20 flex items-center justify-center">
                    <HomeIcon className="h-10 w-10 text-primary" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                {property.propertyType === "featured" && (
                  <div className="absolute top-4 left-4">
                    <Badge className="bg-black/70 text-white text-xs font-semibold">
                      UNGGULAN
                    </Badge>
                  </div>
                )}

                <div className="absolute top-0 left-0 w-0 h-0 border-r-[50px] border-r-transparent border-t-[50px] border-t-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col gap-3">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-gray-900 line-clamp-2 group-hover:text-primary transition-colors">
                    {property.housing_name || property.title}
                  </h3>
                  <div className="mt-2 flex items-center gap-2 text-xs sm:text-sm text-gray-600">
                    <MapPinIcon className="h-3 w-3 text-primary" />
                    <span className="line-clamp-1">{property.location}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-gray-900 to-primary bg-clip-text text-transparent">
                    {formatRupiah(property.price)}
                  </div>
                  <div className="text-xs text-gray-500 flex flex-wrap gap-2">
                    <span>👁️ {property.views}x</span>
                    <span>•</span>
                    <span>💬 {property.whatsappClicks}x</span>
                  </div>
                  {property.type && (
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-full">
                        <HomeIcon className="h-4 w-4 text-primary" />
                        <span className="capitalize text-sm text-gray-700 font-medium">{property.type}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-auto flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2 sm:pt-3">
                  <Button
                    className="w-full sm:flex-1 bg-gradient-to-r from-gray-900 to-black hover:from-black hover:to-gray-800 text-white text-sm font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                    onClick={() => handleOpenDetail(property)}
                  >
                    Lihat Detail
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full sm:flex-1 border-2 border-primary text-primary hover:bg-primary hover:text-white text-sm font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                    onClick={() => handleWhatsAppClick(property)}
                  >
                    Hubungi via WhatsApp
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <Dialog
          open={!!selectedProperty}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedProperty(null)
            }
          }}
        >
          <DialogContent className="max-w-3xl w-[95vw] p-0 max-h-[90vh] overflow-y-auto">
            {selectedProperty && (
              <div className="flex flex-col">
                {selectedProperty.image_url && (
                  <div className="w-full bg-black flex items-center justify-center">
                    <div className="relative w-full h-56 sm:h-72 md:h-[380px] lg:h-[420px]">
                      <Image
                        src={selectedProperty.image_url}
                        alt={selectedProperty.housing_name || selectedProperty.title}
                        fill
                        sizes="(min-width: 768px) 640px, 100vw"
                        className="object-contain"
                      />
                    </div>
                  </div>
                )}
                <div className="p-6 space-y-4 bg-white">
                  <DialogHeader className="p-0">
                    <DialogTitle className="text-xl md:text-2xl font-bold">
                      {selectedProperty.housing_name || selectedProperty.title}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="text-sm text-gray-600 flex items-center gap-2">
                    <MapPinIcon className="h-4 w-4 text-primary" />
                    <span>{selectedProperty.location}</span>
                  </div>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold text-primary">
                      {formatRupiah(selectedProperty.price)}
                    </div>
                    <div className="text-xs text-gray-500 flex flex-wrap gap-2">
                      <span>👁️ {selectedProperty.views}x</span>
                      <span>•</span>
                      <span>💬 {selectedProperty.whatsappClicks}x</span>
                    </div>
                    {selectedProperty.type && (
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-full">
                          <HomeIcon className="h-4 w-4 text-primary" />
                          <span className="capitalize text-sm text-gray-700 font-medium">{selectedProperty.type}</span>
                        </div>
                      </div>
                    )}
                  </div>
                  {selectedProperty.description && (
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {selectedProperty.description}
                    </p>
                  )}
                  <div className="pt-4 border-t mt-2 flex flex-col md:flex-row gap-3">
                    <Button
                      className="flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                      onClick={() => handleWhatsAppClick(selectedProperty)}
                    >
                      Hubungi Sekarang 💬
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </section>
  )
}
