"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { trackPropertyEvent } from "@/lib/property-analytics"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, MapPinIcon, HomeIcon } from "lucide-react"

interface FeaturedProperty {
  id: string
  title: string
  housing_name?: string
  description?: string
  price: number
  location: string
  provinsi?: string
  kota_kabupaten?: string
  kecamatan?: string
  type: string
  status: "available" | "sold" | "rented"
  image_url?: string
  agent_whatsapp?: string
  is_featured: boolean
  featured_order?: number
}

export function PriorityPropertiesSlider() {
  const [featuredProperties, setFeaturedProperties] = useState<FeaturedProperty[]>([])
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchFeaturedProperties()
  }, [])

  const fetchFeaturedProperties = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('is_featured', true)
        .eq('status', 'available')
        .order('featured_order', { ascending: true })
        .limit(6) // Limit to 6 featured properties

      if (error) throw error
      setFeaturedProperties(data || [])
    } catch (error) {
      console.error('Error fetching featured properties:', error)
      // Fallback to empty array if error
      setFeaturedProperties([])
    } finally {
      setIsLoading(false)
    }
  }

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % featuredProperties.length)
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + featuredProperties.length) % featuredProperties.length)
  }

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const handleWhatsAppContact = (property: FeaturedProperty) => {
    if (property.id) {
      trackPropertyEvent({
        propertyId: property.id,
        propertyType: "priority",
        eventType: "whatsapp_click",
        source: "priority_properties_slider",
      })
    }

    if (property.agent_whatsapp) {
      const propertyName = property.housing_name || property.title
      const location = property.kecamatan && property.kota_kabupaten 
        ? `${property.kecamatan}, ${property.kota_kabupaten}`
        : property.location
      const whatsappUrl = `https://wa.me/${property.agent_whatsapp}?text=Halo, saya tertarik dengan properti featured ${propertyName} di ${location}. Bisa minta info lebih lanjut?`
      window.open(whatsappUrl, '_blank')
    } else {
      alert('Nomor WhatsApp agent tidak tersedia untuk properti ini')
    }
  }

  if (isLoading) {
    return (
      <section className="py-16 bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Properti Unggulan
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Temukan properti terbaik pilihan kami dengan penawaran menarik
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
      <section className="py-16 bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Properti Unggulan
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Temukan properti terbaik pilihan kami dengan penawaran menarik
            </p>
          </div>
          <div className="text-center py-12">
            <p className="text-gray-500">Belum ada properti unggulan tersedia saat ini.</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-16 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Properti Unggulan
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Temukan properti terbaik pilihan kami dengan penawaran menarik
          </p>
        </div>

        <div className="relative max-w-6xl mx-auto">
          <div className="overflow-hidden rounded-2xl shadow-2xl">
            <div 
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {featuredProperties.map((property) => (
                <div key={property.id} className="w-full flex-shrink-0">
                  <div className="relative h-[500px] md:h-[600px]">
                    {property.image_url ? (
                      <Image
                        src={property.image_url}
                        alt={property.housing_name || property.title}
                        fill
                        className="object-cover"
                        priority={currentSlide === 0}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                        <HomeIcon className="h-24 w-24 text-gray-400" />
                      </div>
                    )}
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    
                    <div className="absolute top-6 left-6">
                      <span className="bg-red-500 text-white px-4 py-2 rounded-full text-sm font-semibold">
                        PROPERTI UNGGULAN
                      </span>
                    </div>
                    
                    <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
                      <div className="max-w-2xl">
                        <h3 className="text-2xl md:text-3xl font-bold mb-3">
                          {property.housing_name || property.title}
                        </h3>
                        
                        <div className="flex items-center gap-4 mb-4 text-white/90">
                          <div className="flex items-center gap-1">
                            <MapPinIcon className="h-4 w-4" />
                            {property.kecamatan && property.kota_kabupaten && property.provinsi 
                              ? `${property.kecamatan}, ${property.kota_kabupaten}, ${property.provinsi}`
                              : property.location
                            }
                          </div>
                          <div className="flex items-center gap-1">
                            <HomeIcon className="h-4 w-4" />
                            <span className="capitalize">{property.type}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-4 mb-6">
                          <div className="text-3xl md:text-4xl font-bold">
                            {formatRupiah(property.price)}
                          </div>
                        </div>
                        
                        {property.description && (
                          <p className="text-white/80 mb-6 line-clamp-2">
                            {property.description}
                          </p>
                        )}
                        
                        <Button 
                          size="lg" 
                          className="bg-white text-gray-900 hover:bg-gray-100"
                          onClick={() => handleWhatsAppContact(property)}
                        >
                          Hubungi Sekarang 💬
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {featuredProperties.length > 1 && (
            <>
              <Button
                variant="outline"
                size="icon"
                className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white shadow-lg"
                onClick={prevSlide}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <Button
                variant="outline"
                size="icon"
                className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white shadow-lg"
                onClick={nextSlide}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}

          {featuredProperties.length > 1 && (
            <div className="flex justify-center mt-6 space-x-2">
              {featuredProperties.map((_, index) => (
                <button
                  key={index}
                  className={`w-3 h-3 rounded-full transition-colors ${
                    index === currentSlide ? 'bg-blue-600' : 'bg-gray-300'
                  }`}
                  onClick={() => setCurrentSlide(index)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
