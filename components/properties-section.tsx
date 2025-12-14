"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { trackPropertyEvent } from "@/lib/property-analytics"
import { PropertyCard } from "./property-card"
import { Badge } from "./ui/badge"

interface Property {
  id: string
  title: string
  housing_name?: string
  price: number
  location: string
  kecamatan?: string
  kota_kabupaten?: string
  provinsi?: string
  type: string
  image_url?: string
  agent_whatsapp?: string
  // Hot sale fields
  is_hot_sale?: boolean
  original_price?: number
  discounted_price?: number
  discount_percentage?: number
}

export function PropertiesSection() {
  const [properties, setProperties] = useState<Property[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchProperties()
  }, [])

  const fetchProperties = async () => {
    try {
      setIsLoading(true)
      
      // First get regular properties
      const { data: regularProperties, error: regularError } = await supabase
        .from('properties')
        .select('*')
        .eq('status', 'available')
        .order('created_at', { ascending: false })
        .limit(6)

      if (regularError) throw regularError

      // Then get hot sales to check for discounted prices
      const { data: hotSales, error: hotSalesError } = await supabase
        .from('hot_sales')
        .select('*')
        .eq('is_active', true)

      if (hotSalesError) throw hotSalesError

      // Merge the data to show hot sale prices
      const propertiesWithHotSales = (regularProperties || []).map((property: any) => {
        const hotSale = hotSales?.find(hs => hs.property_id === property.id)
        
        if (hotSale) {
          return {
            ...property,
            is_hot_sale: true,
            original_price: hotSale.original_price,
            discounted_price: hotSale.discounted_price,
            discount_percentage: hotSale.discount_percentage
          }
        }
        
        return property
      })

      setProperties(propertiesWithHotSales)
    } catch (error) {
      console.error('Error fetching properties:', error)
      setProperties([])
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

  const formatLocation = (property: Property) => {
    if (property.kecamatan && property.kota_kabupaten) {
      return `${property.kecamatan}, ${property.kota_kabupaten}`
    }
    return property.location
  }

  if (isLoading) {
    return (
      <section id="properties" className="py-12 sm:py-16 lg:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
              Properti Pilihan
            </h2>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
              Temukan properti impian Anda dengan berbagai pilihan terbaik
            </p>
          </div>
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section id="properties" className="py-12 sm:py-16 lg:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-3 sm:mb-4">
            Properti Pilihan
          </h2>
          <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto">
            Temukan properti impian Anda dengan berbagai pilihan terbaik
          </p>
        </div>
        
        {properties.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">Belum ada properti tersedia saat ini.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {properties.map((property) => (
              <div key={property.id} className="relative">
                {/* Hot Sale Badge */}
                {property.is_hot_sale && (
                  <div className="absolute top-4 left-4 z-10">
                    <Badge className="bg-red-500 text-white px-2 py-1 text-xs font-bold">
                      🔥 -{property.discount_percentage}% OFF
                    </Badge>
                  </div>
                )}
                
                <PropertyCard
                  image={property.image_url || "/placeholder.svg"}
                  name={property.housing_name || property.title}
                  price={property.is_hot_sale ? formatRupiah(property.discounted_price!) : formatRupiah(property.price)}
                  originalPrice={property.is_hot_sale ? formatRupiah(property.original_price!) : undefined}
                  location={formatLocation(property)}
                  imageQuery={property.housing_name || property.title}
                  whatsappNumber={property.agent_whatsapp}
                  isHotSale={property.is_hot_sale}
                  propertyId={property.id}
                  propertyType={property.is_hot_sale ? "hot_sale" : "regular"}
                  source="home_properties_section"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
