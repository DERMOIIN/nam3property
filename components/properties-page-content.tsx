"use client"

import { useState, useEffect, useMemo } from "react"
import { supabase } from "@/lib/supabase"
import { trackPropertyEvent } from "@/lib/property-analytics"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { SearchIcon, MapPinIcon, BedIcon, BathIcon, HomeIcon, RulerIcon, UserIcon } from "lucide-react"

// Utility function to format Rupiah
const formatRupiah = (amount: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

interface Property {
  id: string
  title: string
  housing_name?: string
  description?: string
  price: number
  location: string
  provinsi?: string
  kota_kabupaten?: string
  kecamatan?: string
  kelurahan?: string
  alamat_lengkap?: string
  bedrooms?: number
  bathrooms?: number
  area?: number
  type: string
  status: "available" | "sold" | "rented"
  image_url?: string
  agent_id?: string
  agent_whatsapp?: string
  created_at: string
  agent?: {
    id: string
    name: string
    email: string
  }
  view_count?: number
}

export function PropertiesPageContent() {
  const [properties, setProperties] = useState<Property[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("available")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [isLoading, setIsLoading] = useState(true)
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)

  useEffect(() => {
    fetchProperties()
  }, [statusFilter])

  const fetchProperties = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('properties')
        .select(`
          *,
          agent:users!agent_id(id, name, email)
        `)
        .eq('status', statusFilter)
        .order('created_at', { ascending: false })

      if (error) throw error

      const propertyIds = (data || []).map((p: any) => p.id)

      let viewCountsByProperty: Record<string, number> = {}

      if (propertyIds.length > 0) {
        const { data: viewData, error: viewError } = await supabase
          .from('property_events')
          .select('property_id')
          .in('property_id', propertyIds)
          .eq('event_type', 'view')
          .eq('property_type', 'regular')

        if (viewError) {
          console.error('Error fetching property view counts:', viewError)
        } else if (viewData) {
          viewCountsByProperty = viewData.reduce((acc: Record<string, number>, row: any) => {
            acc[row.property_id] = (acc[row.property_id] || 0) + 1
            return acc
          }, {})
        }
      }

      const formattedProperties: Property[] = (data || []).map((property: any) => ({
        ...property,
        agent: property.agent ? property.agent : null,
        view_count: viewCountsByProperty[property.id] ?? 0,
      }))

      const sortedByViews = formattedProperties.sort((a, b) => {
        const aViews = a.view_count ?? 0
        const bViews = b.view_count ?? 0
        if (bViews !== aViews) return bViews - aViews
        // fallback: newest first when views equal
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })

      setProperties(sortedByViews)
    } catch (error) {
      console.error('Error fetching properties:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const normalizePropertyType = (type: string) => {
    const t = type.toLowerCase()

    if (["house", "villa", "townhouse", "cluster"].includes(t)) {
      return "rumah"
    }

    if (["apartment", "apartemen", "studio", "penthouse"].includes(t)) {
      return "apartemen"
    }

    if (t === "ruko") {
      return "ruko"
    }

    if (t === "tanah" || t === "land") {
      return "tanah"
    }

    return t
  }

  const filteredProperties = useMemo(() => {
    const normalizedTypeFilter = typeFilter.toLowerCase()

    return properties.filter((property) => {
      const matchesSearch =
        (property.title?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (property.housing_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (property.location?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (property.provinsi?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (property.kota_kabupaten?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        (property.kecamatan?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
        property.type.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesType =
        normalizedTypeFilter === "all" ||
        normalizePropertyType(property.type) === normalizedTypeFilter

      return matchesSearch && matchesType
    })
  }, [properties, searchTerm, typeFilter])

  const handleOpenDetail = (property: Property) => {
    setSelectedProperty(property)

    if (property.id) {
      trackPropertyEvent({
        propertyId: property.id,
        propertyType: "regular",
        eventType: "view",
        source: "properties_page_detail",
      })
    }
  }

  const handleWhatsAppFromDetail = (property: Property) => {
    if (property.id) {
      trackPropertyEvent({
        propertyId: property.id,
        propertyType: "regular",
        eventType: "whatsapp_click",
        source: "properties_page_detail",
      })
    }

    if (property.agent_whatsapp) {
      const propertyName = property.housing_name || property.title
      const location = property.kecamatan && property.kota_kabupaten 
        ? `${property.kecamatan}, ${property.kota_kabupaten}`
        : property.location
      const whatsappUrl = `https://wa.me/${property.agent_whatsapp}?text=Halo, saya tertarik dengan properti ${propertyName} di ${location}. Bisa minta info lebih lanjut?`
      window.open(whatsappUrl, '_blank')
    } else {
      alert('Nomor WhatsApp agent tidak tersedia untuk properti ini')
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-100 text-green-800"
      case "sold":
        return "bg-red-100 text-red-800"
      case "rented":
        return "bg-blue-100 text-blue-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-primary/10">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-gray-900 via-primary to-gray-900 bg-clip-text text-transparent">
            Properti Pilihan
          </h1>
          <p className="text-gray-700 text-lg max-w-2xl mx-auto">
            Temukan properti impian Anda dengan berbagai pilihan terbaik dari kami
          </p>
        </div>

        {/* Filters */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-primary h-5 w-5" />
                <Input
                  placeholder="Cari properti..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-12 h-12 border-2 border-primary/20 focus:border-primary bg-white rounded-xl shadow-sm"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48 h-12 border-2 border-primary/20 focus:border-primary bg-white rounded-xl shadow-sm">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Tersedia</SelectItem>
                <SelectItem value="sold">Terjual</SelectItem>
                <SelectItem value="rented">Disewa</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-48 h-12 border-2 border-primary/20 focus:border-primary bg-white rounded-xl shadow-sm">
                <SelectValue placeholder="Filter tipe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Tipe</SelectItem>
                <SelectItem value="rumah">Rumah</SelectItem>
                <SelectItem value="apartemen">Apartemen</SelectItem>
                <SelectItem value="ruko">Ruko</SelectItem>
                <SelectItem value="tanah">Tanah</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Properties Grid */}
        {filteredProperties.length === 0 ? (
          <div className="text-center py-12">
            <HomeIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600 text-lg">Tidak ada properti yang sesuai dengan kriteria pencarian Anda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProperties.map((property) => (
              <Card key={property.id} className="group overflow-hidden bg-white border-2 border-primary/10 hover:border-primary/30 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 rounded-2xl flex flex-col h-full">
                <div className="relative h-56 overflow-hidden">
                  {property.image_url ? (
                    <Image
                      src={property.image_url}
                      alt={property.housing_name || property.title}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  ) : (
                    <div className="h-56 bg-gradient-to-br from-gray-100 via-white to-primary/20 flex items-center justify-center">
                      <HomeIcon className="h-20 w-20 text-primary" />
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="absolute top-4 right-4">
                    <Badge className={`${getStatusColor(property.status)} font-semibold px-3 py-2 shadow-lg border border-white/20`}>
                      {property.status === 'available' ? 'TERSEDIA' : 
                       property.status === 'sold' ? 'TERJUAL' : 'DISEWA'}
                    </Badge>
                  </div>

                  {/* Corner Accent */}
                  <div className="absolute top-0 left-0 w-0 h-0 border-r-[50px] border-r-transparent border-t-[50px] border-t-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>

                <CardContent className="p-6 bg-white flex flex-col flex-1">
                  <h3 className="font-bold text-xl mb-3 line-clamp-2 text-gray-900 group-hover:text-primary transition-colors duration-300">
                    {property.housing_name || property.title}
                  </h3>
                  
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                    <div className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-full">
                      <MapPinIcon className="h-4 w-4 text-primary" />
                      <span className="text-sm text-gray-700 font-medium">
                        {property.kecamatan && property.kota_kabupaten && property.provinsi 
                          ? `${property.kecamatan}, ${property.kota_kabupaten}, ${property.provinsi}`
                          : property.location
                        }
                      </span>
                    </div>
                  </div>

                  {property.agent && (
                    <div className="flex items-center gap-2 mb-3">
                      <div className="flex items-center gap-2 bg-primary/10 px-3 py-1 rounded-full">
                        <UserIcon className="h-3 w-3 text-primary" />
                        <span className="text-xs text-gray-600 font-medium">
                          Diposting oleh: {property.agent.name}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Price Section */}
                  <div className="mb-4">
                    <div className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-primary bg-clip-text text-transparent">
                      {formatRupiah(property.price)}
                    </div>
                  </div>

                  {/* Type chip */}
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                    <div className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-full">
                      <HomeIcon className="h-4 w-4 text-primary" />
                      <span className="capitalize">{property.type}</span>
                    </div>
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
                      className="flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-semibold py-3 rounded-xl shadow-lg border border-primary/20 hover:border-primary/40 transition-all duration-300 hover:scale-105"
                      onClick={() => handleOpenDetail(property)}
                    >
                      Lihat Detail
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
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
                  <span>
                    {selectedProperty.kecamatan && selectedProperty.kota_kabupaten && selectedProperty.provinsi
                      ? `${selectedProperty.kecamatan}, ${selectedProperty.kota_kabupaten}, ${selectedProperty.provinsi}`
                      : selectedProperty.location}
                  </span>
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
                  <Badge className="bg-gray-100 text-gray-800 capitalize">{selectedProperty.status}</Badge>
                </div>
                <div className="pt-4 border-t mt-2 flex flex-col md:flex-row gap-3">
                  <Button
                    className="flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                    onClick={() => handleWhatsAppFromDetail(selectedProperty)}
                  >
                    Tanya-Tanya Yuk! 💬
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
