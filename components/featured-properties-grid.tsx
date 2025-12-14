"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { trackPropertyEvent } from "@/lib/property-analytics"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MapPinIcon, HomeIcon, StarIcon } from "lucide-react"

interface FeaturedProperty {
  id: string
  title: string
  housing_name?: string
  description?: string
  price: number
  location: string
  type: string
  image_url?: string
  agent_whatsapp?: string
  is_active: boolean
  display_order: number
  created_at: string
}

export function FeaturedPropertiesGrid() {
  const [featuredProperties, setFeaturedProperties] = useState<FeaturedProperty[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedProperty, setSelectedProperty] = useState<FeaturedProperty | null>(null)

  useEffect(() => {
    fetchFeaturedProperties()
  }, [])

  const fetchFeaturedProperties = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('featured_properties')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .limit(6)

      if (error) throw error
      setFeaturedProperties(data || [])
    } catch (error) {
      console.error('Error fetching featured properties:', error)
      setFeaturedProperties([])
    } finally {
      setIsLoading(false)
    }
  }

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const handleOpenDetail = (property: FeaturedProperty) => {
    setSelectedProperty(property)

    if (property.id) {
      trackPropertyEvent({
        propertyId: property.id,
        propertyType: "featured",
        eventType: "view",
        source: "featured_properties_detail",
      })
    }
  }

  const handleWhatsAppFromDetail = (property: FeaturedProperty) => {
    if (property.id) {
      trackPropertyEvent({
        propertyId: property.id,
        propertyType: "featured",
        eventType: "whatsapp_click",
        source: "featured_properties_detail",
      })
    }

    if (property.agent_whatsapp) {
      const propertyName = property.housing_name || property.title
      const whatsappUrl = `https://wa.me/${property.agent_whatsapp}?text=Halo, saya tertarik dengan featured property ${propertyName} di ${property.location}. Bisa minta info lebih lanjut?`
      window.open(whatsappUrl, '_blank')
    } else {
      alert('Nomor WhatsApp agent tidak tersedia untuk properti ini')
    }
  }

  if (isLoading) {
    return (
      <section className="py-16 bg-gradient-to-br from-white via-gray-50 to-primary/10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
              ⭐ Properti Unggulan
            </h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              Temukan properti terbaik pilihan kami dengan kualitas premium
            </p>
          </div>
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </section>
    )
  }

  if (featuredProperties.length === 0) {
    return (
      <section className="py-16 bg-gradient-to-br from-white via-gray-50 to-primary/10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
              ⭐ Properti Unggulan
            </h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              Temukan properti terbaik pilihan kami dengan kualitas premium
            </p>
          </div>
          <div className="text-center py-12">
            <StarIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">Belum ada properti unggulan tersedia saat ini.</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-16 bg-gradient-to-br from-white via-gray-50 to-primary/10">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
            ⭐ Properti Unggulan
          </h2>
          <p className="text-lg text-gray-700 max-w-2xl mx-auto">
            Temukan properti terbaik pilihan kami dengan kualitas premium
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {featuredProperties.map((property) => (
            <Card key={property.id} className="group hover:shadow-2xl transition-all duration-500 overflow-hidden bg-white border-2 border-primary/20 hover:border-primary/40 transform hover:-translate-y-2 flex flex-col h-full">
              <div className="relative">
                {property.image_url ? (
                  <div className="relative h-56 overflow-hidden">
                    <Image
                      src={property.image_url}
                      alt={property.housing_name || property.title}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>
                ) : (
                  <div className="h-56 bg-gradient-to-br from-gray-100 via-white to-primary/20 flex items-center justify-center">
                    <HomeIcon className="h-20 w-20 text-primary" />
                  </div>
                )}
                
                {/* Featured Badge */}
                <div className="absolute top-4 left-4">
                  <Badge className="bg-black/80 text-white px-4 py-2 text-sm font-bold shadow-lg border border-white/20">
                    ⭐ UNGGULAN
                  </Badge>
                </div>

                {/* Premium Corner Accent */}
                <div className="absolute top-0 right-0 w-0 h-0 border-l-[40px] border-l-transparent border-t-[40px] border-t-primary opacity-80"></div>
              </div>

              <CardContent className="p-6 bg-white flex flex-col flex-1">
                <h3 className="font-bold text-xl mb-3 line-clamp-2 text-gray-900 group-hover:text-primary transition-colors duration-300">
                  {property.housing_name || property.title}
                </h3>
                
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                  <div className="flex items-center gap-1 bg-gray-50 px-3 py-1 rounded-full">
                    <MapPinIcon className="h-4 w-4 text-primary" />
                    <span className="line-clamp-1">{property.location}</span>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                  <div className="flex items-center gap-1 bg-gray-50 px-3 py-1 rounded-full">
                    <HomeIcon className="h-4 w-4 text-primary" />
                    <span className="capitalize">{property.type}</span>
                  </div>
                </div>

                {/* Price Section */}
                <div className="mb-4">
                  <div className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-primary bg-clip-text text-transparent">
                    {formatRupiah(property.price)}
                  </div>
                  <div className="text-sm text-gray-500 mt-1">Harga Premium</div>
                </div>

                {/* Description with consistent height */}
                <div className="mb-6 flex-1">
                  {property.description && (
                    <p className="text-sm text-gray-600 line-clamp-3 leading-relaxed">
                      {property.description}
                    </p>
                  )}
                </div>

                {/* Button positioned at bottom */}
                <div className="mt-auto flex gap-3">
                  <Button 
                    className="flex-1 bg-gradient-to-r from-gray-900 to-black hover:from-black hover:to-gray-800 text-white font-semibold py-3 rounded-xl shadow-lg border border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-105 group-hover:shadow-xl"
                    onClick={() => handleOpenDetail(property)}
                  >
                    Lihat Detail
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* View More Button */}
        {featuredProperties.length >= 6 && (
          <div className="text-center mt-12">
            <Button 
              variant="outline" 
              size="lg"
              className="border-2 border-primary text-primary hover:bg-primary hover:text-white font-semibold px-8 py-3 rounded-xl shadow-lg transition-all duration-300 hover:scale-105 bg-white"
            >
              Lihat Semua Properti Unggulan
            </Button>
          </div>
        )}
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
                <div className="text-2xl font-bold text-primary">
                  {formatRupiah(selectedProperty.price)}
                </div>
                {selectedProperty.description && (
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {selectedProperty.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 text-xs">
                  <Badge className="bg-gray-100 text-gray-800 capitalize">{selectedProperty.type}</Badge>
                </div>
                <div className="pt-4 border-t mt-2 flex flex-col md:flex-row gap-3">
                  <Button
                    className="flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                    onClick={() => handleWhatsAppFromDetail(selectedProperty)}
                  >
                    Hubungi Sekarang 💬
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
