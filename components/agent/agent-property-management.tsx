"use client"
import { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  HomeIcon,
  UploadIcon,
  ImageIcon,
} from "lucide-react"

// Utility function to compress and convert image to base64 URL
const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.8): Promise<string> => {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const img = new Image()
    
    img.onload = () => {
      // Calculate new dimensions
      const ratio = Math.min(maxWidth / img.width, maxWidth / img.height)
      canvas.width = img.width * ratio
      canvas.height = img.height * ratio
      
      // Draw and compress
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality)
      resolve(compressedDataUrl)
    }
    
    img.src = URL.createObjectURL(file)
  })
}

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
  housing_name: string
  description?: string
  price: number
  provinsi: string
  kota_kabupaten: string
  kecamatan: string
  kelurahan?: string
  alamat_lengkap?: string
  type: string
  status: "available" | "sold" | "rented"
  image_url?: string
  agent_id?: string
  agent_whatsapp?: string
  created_at: string
  updated_at: string
}

interface PropertyFormData {
  housing_name: string
  description?: string
  price: number
  provinsi: string
  kota_kabupaten: string
  kecamatan: string
  kelurahan?: string
  alamat_lengkap?: string
  type: string
  status: "available" | "sold" | "rented"
  image_url: string // Make this required
  agent_id?: string
  agent_whatsapp: string // Make this required
}

export function AgentPropertyManagement() {
  const { data: session, status } = useSession()
  const [properties, setProperties] = useState<Property[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [propertyStats, setPropertyStats] = useState<Record<string, { views: number; whatsappClicks: number }>>({})
  const [isStatsLoading, setIsStatsLoading] = useState(false)

  useEffect(() => {
    if (session?.user) {
      fetchProperties()
    }
  }, [session])

  useEffect(() => {
    if (!session?.user || properties.length === 0) {
      setPropertyStats({})
      return
    }
    fetchPropertyStats()
  }, [session, properties])

  const fetchProperties = async () => {
    try {
      setIsLoading(true)

      if (!session?.user) {
        setIsLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('agent_id', session.user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setProperties(data || [])
    } catch (error) {
      console.error('Error fetching properties:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPropertyStats = async () => {
    try {
      setIsStatsLoading(true)

      const propertyIds = properties.map((p) => p.id)
      if (propertyIds.length === 0) {
        setPropertyStats({})
        return
      }

      const { data, error } = await supabase
        .from("property_events")
        .select("property_id, event_type")
        .in("property_id", propertyIds)

      if (error) {
        console.error("Error fetching property stats:", error)
        setPropertyStats({})
        return
      }

      const stats: Record<string, { views: number; whatsappClicks: number }> = {}

      ;(data || []).forEach((event: any) => {
        const id = event.property_id as string
        if (!stats[id]) {
          stats[id] = { views: 0, whatsappClicks: 0 }
        }
        if (event.event_type === "view") {
          stats[id].views += 1
        } else if (event.event_type === "whatsapp_click") {
          stats[id].whatsappClicks += 1
        }
      })

      setPropertyStats(stats)
    } catch (error) {
      console.error("Error fetching property stats:", error)
      setPropertyStats({})
    } finally {
      setIsStatsLoading(false)
    }
  }

  const filteredProperties = properties.filter((property) => {
    const matchesSearch =
      (property.housing_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (property.provinsi?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (property.kota_kabupaten?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (property.kecamatan?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      property.type.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || property.status === statusFilter
    const matchesType = typeFilter === "all" || property.type.toLowerCase() === typeFilter.toLowerCase()

    if (!session?.user) {
      return false
    }

    return matchesSearch && matchesStatus && matchesType
  })

  const totalViews = Object.values(propertyStats).reduce((sum, stat) => sum + stat.views, 0)
  const totalWhatsappClicks = Object.values(propertyStats).reduce(
    (sum, stat) => sum + stat.whatsappClicks,
    0,
  )

  const handleAddProperty = async (propertyData: PropertyFormData) => {
    if (!session?.user) {
      alert('Anda harus login untuk menambahkan properti')
      return
    }

    try {
      const { error } = await supabase
        .from('properties')
        .insert([{
          // Map new fields to old schema until migration is complete
          title: propertyData.housing_name, // Use housing_name as title for now
          housing_name: propertyData.housing_name,
          description: propertyData.description,
          price: propertyData.price,
          location: `${propertyData.kecamatan}, ${propertyData.kota_kabupaten}, ${propertyData.provinsi}`, // Combine location for old field
          provinsi: propertyData.provinsi,
          kota_kabupaten: propertyData.kota_kabupaten,
          kecamatan: propertyData.kecamatan,
          kelurahan: propertyData.kelurahan,
          alamat_lengkap: propertyData.alamat_lengkap,
          type: propertyData.type,
          status: propertyData.status,
          image_url: propertyData.image_url,
          agent_id: session.user.id,
          agent_whatsapp: propertyData.agent_whatsapp,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])

      if (error) throw error

      setIsAddDialogOpen(false)
      fetchProperties()
    } catch (error: any) {
      console.error('Error adding property:', error)
      alert(error.message || 'Gagal menambahkan properti. Silakan coba lagi.')
    }
  }

  const handleUpdateProperty = async (propertyData: PropertyFormData) => {
    if (!selectedProperty) return

    try {
      const { error } = await supabase
        .from('properties')
        .update({
          ...propertyData,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedProperty.id)

      if (error) throw error

      setIsEditDialogOpen(false)
      setSelectedProperty(null)
      fetchProperties()
    } catch (error: any) {
      console.error('Error updating property:', error)
      alert(error.message || 'Gagal memperbarui properti. Silakan coba lagi.')
    }
  }

  const handleDeleteProperty = async (propertyId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus properti ini? Tindakan ini tidak dapat dibatalkan.")) {
      return
    }

    try {
      console.log('Attempting to delete property with ID:', propertyId)
      const { error } = await supabase
        .from('properties')
        .delete()
        .eq('id', propertyId)

      if (error) {
        console.error('Supabase delete error:', error)
        throw error
      }

      console.log('Property deleted successfully')
      fetchProperties()
      alert('Properti berhasil dihapus!')
    } catch (error: any) {
      console.error('Error deleting property:', error)
      alert(`Gagal menghapus properti: ${error.message || 'Silakan coba lagi.'}`)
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
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Properti Saya</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Kelola daftar properti Anda</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 w-full sm:w-auto">
              <PlusIcon className="h-4 w-4" />
              <span className="sm:hidden">Tambah</span>
              <span className="hidden sm:inline">Tambah Properti Baru</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:w-full max-w-4xl max-h-[95vh] overflow-y-auto mx-2 sm:mx-auto">
            <DialogHeader className="pb-2 sm:pb-4">
              <DialogTitle className="text-base sm:text-lg lg:text-xl">Tambah Properti Baru</DialogTitle>
            </DialogHeader>
            <div className="max-h-[calc(95vh-100px)] overflow-y-auto">
              <PropertyForm onSubmit={handleAddProperty} onClose={() => setIsAddDialogOpen(false)} />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
            <div className="flex-1">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Cari properti..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2 sm:gap-4">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[140px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="available">Tersedia</SelectItem>
                  <SelectItem value="sold">Terjual</SelectItem>
                  <SelectItem value="rented">Disewa</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full sm:w-[140px]">
                  <SelectValue placeholder="Tipe" />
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
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Ringkasan Aktivitas Properti</p>
              <p className="text-xs text-muted-foreground">
                {isStatsLoading
                  ? "Memuat statistik..."
                  : "Ringkasan view dan klik WhatsApp untuk properti yang Anda upload"}
              </p>
            </div>
            <div className="flex gap-6">
              <div>
                <p className="text-xs text-muted-foreground">Total Tampilan</p>
                <p className="text-lg font-semibold">{totalViews}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Klik WhatsApp</p>
                <p className="text-lg font-semibold">{totalWhatsappClicks}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Properties Grid */}
      {filteredProperties.length === 0 ? (
        <Card>
          <CardContent className="p-8 sm:p-12 text-center">
            <HomeIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Tidak ada properti ditemukan. Tambahkan properti pertama Anda untuk memulai.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredProperties.map((property) => (
            <Card key={property.id} className="hover:shadow-lg transition-shadow">
              {property.image_url && (
                <div className="aspect-video relative overflow-hidden rounded-t-lg">
                  <img 
                    src={property.image_url} 
                    alt={property.housing_name}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <CardHeader className="pb-3 sm:pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base sm:text-lg line-clamp-1">{property.housing_name}</CardTitle>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1 line-clamp-1">
                      {property.kecamatan || ''}, {property.kota_kabupaten || ''}, {property.provinsi || ''}
                    </p>
                  </div>
                  <Badge className={`${getStatusColor(property.status)} text-xs flex-shrink-0`}>
                    {property.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                <div className="text-lg sm:text-2xl font-bold text-primary">
                  {formatRupiah(property.price)}
                </div>

                <div className="flex items-center gap-1 text-xs sm:text-sm">
                  <HomeIcon className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
                  <span className="capitalize truncate">{property.type}</span>
                </div>

                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span>Views: {propertyStats[property.id]?.views ?? 0}</span>
                  <span>WA: {propertyStats[property.id]?.whatsappClicks ?? 0}</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-3 sm:pt-4 border-t">
                  <Button
                    variant="default"
                    size="sm"
                    className="flex-1 text-xs sm:text-sm"
                    onClick={() => {
                      const whatsappUrl = `https://wa.me/${property.agent_whatsapp}?text=Halo, saya tertarik dengan properti ${property.housing_name || 'ini'} di ${property.kecamatan || ''}, ${property.kota_kabupaten || ''}. Bisa minta info lebih lanjut?`
                      window.open(whatsappUrl, '_blank')
                    }}
                  >
                    <span className="sm:hidden">WhatsApp</span>
                    <span className="hidden sm:inline">Tanya-Tanya Yuk! 💬</span>
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedProperty(property)
                        setIsEditDialogOpen(true)
                      }}
                      className="h-8 w-8 sm:h-9 sm:w-9 p-0"
                      title="Edit properti"
                    >
                      <EditIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        console.log('Delete button clicked for property:', property.id)
                        handleDeleteProperty(property.id)
                      }}
                      className="text-destructive hover:text-destructive h-8 w-8 sm:h-9 sm:w-9 p-0"
                      title="Hapus properti"
                    >
                      <TrashIcon className="h-3 w-3 sm:h-4 sm:w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Property Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="w-[95vw] sm:w-full max-w-4xl max-h-[95vh] overflow-y-auto mx-2 sm:mx-auto">
          <DialogHeader className="pb-2 sm:pb-4">
            <DialogTitle className="text-base sm:text-lg lg:text-xl">Edit Properti</DialogTitle>
          </DialogHeader>
          <div className="max-h-[calc(95vh-100px)] overflow-y-auto">
            {selectedProperty && (
              <PropertyForm
                property={selectedProperty}
                onSubmit={handleUpdateProperty}
                onClose={() => {
                  setIsEditDialogOpen(false)
                  setSelectedProperty(null)
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PropertyForm({
  property,
  onSubmit,
  onClose,
}: {
  property?: Property
  onSubmit: (data: PropertyFormData) => void
  onClose: () => void
}) {
  // Create a unique key for localStorage based on property ID or "new"
  const formKey = `agent-property-form-${property?.id || 'new'}`
  
  // Load saved form data from localStorage or use property data
  const loadInitialFormData = (): PropertyFormData => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(formKey)
      if (saved) {
        try {
          return JSON.parse(saved)
        } catch (e) {
          console.error('Error parsing saved form data:', e)
        }
      }
    }
    
    return {
      housing_name: property?.housing_name || "",
      description: property?.description || "",
      price: property?.price || 0,
      provinsi: property?.provinsi || "",
      kota_kabupaten: property?.kota_kabupaten || "",
      kecamatan: property?.kecamatan || "",
      kelurahan: property?.kelurahan || "",
      alamat_lengkap: property?.alamat_lengkap || "",
      type: property?.type || "rumah",
      status: property?.status || "available",
      image_url: property?.image_url || "",
      agent_id: property?.agent_id || "",
      agent_whatsapp: property?.agent_whatsapp || "",
    }
  }

  const [formData, setFormData] = useState<PropertyFormData>(loadInitialFormData())

  // Format number with thousand separators
  const formatNumber = (num: number | string): string => {
    const numStr = num.toString().replace(/[^\d]/g, '')
    if (!numStr) return ''
    return parseInt(numStr).toLocaleString('id-ID')
  }

  // Parse formatted number back to integer
  const parseFormattedNumber = (formatted: string): number => {
    return parseInt(formatted.replace(/[^\d]/g, '')) || 0
  }

  // Initialize price input with proper formatting
  const [priceInput, setPriceInput] = useState(() => {
    const savedData = loadInitialFormData()
    return savedData.price ? formatNumber(savedData.price) : ""
  })

  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Save form data to localStorage whenever it changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(formKey, JSON.stringify(formData))
    }
  }, [formData, formKey])

  // Clear localStorage when form is submitted or closed
  const clearSavedData = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(formKey)
    }
  }

  // Handle price input with proper formatting
  const handlePriceChange = (value: string) => {
    // Remove all non-digit characters
    const digitsOnly = value.replace(/[^\d]/g, '')
    
    if (digitsOnly === '') {
      setPriceInput('')
      setFormData({ ...formData, price: 0 })
      return
    }

    // Format with thousand separators
    const formatted = formatNumber(digitsOnly)
    setPriceInput(formatted)
    
    // Update form data with actual number
    const numericValue = parseInt(digitsOnly)
    setFormData({ ...formData, price: numericValue })
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Silakan pilih file gambar')
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran gambar harus kurang dari 5MB')
      return
    }

    setIsUploading(true)
    try {
      // Compress image and convert to base64 URL
      const compressedImageUrl = await compressImage(file, 800, 0.8)
      setFormData({ ...formData, image_url: compressedImageUrl })
    } catch (error) {
      console.error('Error processing image:', error)
      alert('Error memproses gambar. Silakan coba lagi.')
    } finally {
      setIsUploading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate required fields
    if (!formData.image_url) {
      alert('Gambar properti wajib diupload')
      return
    }
    
    if (!formData.agent_whatsapp) {
      alert('Nomor WhatsApp wajib diisi')
      return
    }
    
    if (!formData.price || formData.price <= 0) {
      alert('Harga properti wajib diisi dengan nilai yang valid')
      return
    }
    
    // Submit the form data
    onSubmit(formData)
    
    // Clear saved data from localStorage
    clearSavedData()
    
    // Close the form
    onClose()
  }

  // Handle form close with option to clear saved data
  const handleClose = () => {
    const hasUnsavedData = Object.values(formData).some(value => 
      value !== "" && value !== 0 && value !== "rumah" && value !== "available"
    )
    
    if (hasUnsavedData) {
      const shouldClear = confirm("Apakah Anda yakin ingin menutup form? Data yang belum disimpan akan hilang.")
      if (shouldClear) {
        clearSavedData()
        onClose()
      }
    } else {
      clearSavedData()
      onClose()
    }
  }

  return (
    <div className="p-1 sm:p-0">
      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="sm:col-span-2">
            <Label htmlFor="housing_name" className="text-sm font-medium">Nama Perumahan *</Label>
            <Input
              id="housing_name"
              value={formData.housing_name}
              onChange={(e) => setFormData({ ...formData, housing_name: e.target.value })}
              placeholder="e.g., Perumahan Griya Asri"
              required
              className="mt-1"
            />
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="description" className="text-sm font-medium">Deskripsi</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Deskripsikan properti..."
              rows={3}
              className="min-h-[80px] mt-1"
            />
          </div>

          <div>
            <Label htmlFor="price" className="text-sm font-medium">Harga (Rp) *</Label>
            <Input
              id="price"
              type="text"
              value={priceInput}
              onChange={(e) => handlePriceChange(e.target.value)}
              placeholder="Contoh: 1,500,000,000"
              required
              className="mt-1"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Harga akan diformat otomatis dengan pemisah ribuan (contoh: 1.500.000.000)
            </p>
          </div>

          <div>
            <Label htmlFor="provinsi" className="text-sm font-medium">Provinsi *</Label>
            <Select
              value={formData.provinsi}
              onValueChange={(value) => setFormData({ ...formData, provinsi: value })}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Pilih provinsi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DKI Jakarta">DKI Jakarta</SelectItem>
                <SelectItem value="Jawa Barat">Jawa Barat</SelectItem>
                <SelectItem value="Jawa Tengah">Jawa Tengah</SelectItem>
                <SelectItem value="Jawa Timur">Jawa Timur</SelectItem>
                <SelectItem value="Banten">Banten</SelectItem>
                <SelectItem value="Yogyakarta">Yogyakarta</SelectItem>
                <SelectItem value="Sumatera Utara">Sumatera Utara</SelectItem>
                <SelectItem value="Sumatera Barat">Sumatera Barat</SelectItem>
                <SelectItem value="Sumatera Selatan">Sumatera Selatan</SelectItem>
                <SelectItem value="Bali">Bali</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="kota_kabupaten" className="text-sm font-medium">Kota/Kabupaten *</Label>
            <Input
              id="kota_kabupaten"
              value={formData.kota_kabupaten}
              onChange={(e) => setFormData({ ...formData, kota_kabupaten: e.target.value })}
              placeholder="e.g., Jakarta Selatan"
              required
              className="mt-1"
            />
          </div>

        <div>
          <Label htmlFor="kecamatan" className="text-sm font-medium">Kecamatan *</Label>
          <Input
            id="kecamatan"
            value={formData.kecamatan}
            onChange={(e) => setFormData({ ...formData, kecamatan: e.target.value })}
            placeholder="e.g., Kebayoran Baru"
            required
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="kelurahan" className="text-sm font-medium">Kelurahan</Label>
          <Input
            id="kelurahan"
            value={formData.kelurahan}
            onChange={(e) => setFormData({ ...formData, kelurahan: e.target.value })}
            placeholder="e.g., Senayan"
            className="mt-1"
          />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="alamat_lengkap" className="text-sm font-medium">Alamat Lengkap</Label>
          <Textarea
            id="alamat_lengkap"
            value={formData.alamat_lengkap}
            onChange={(e) => setFormData({ ...formData, alamat_lengkap: e.target.value })}
            placeholder="Alamat lengkap properti..."
            rows={2}
            className="min-h-[60px] mt-1"
          />
        </div>

        <div>
          <Label htmlFor="type" className="text-sm font-medium">Tipe Properti *</Label>
          <Select
            value={formData.type}
            onValueChange={(value) => setFormData({ ...formData, type: value })}
          >
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Pilih tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="rumah">Rumah</SelectItem>
              <SelectItem value="apartemen">Apartemen</SelectItem>
              <SelectItem value="ruko">Ruko</SelectItem>
              <SelectItem value="tanah">Tanah</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="status" className="text-sm font-medium">Status *</Label>
          <Select
            value={formData.status}
            onValueChange={(value: "available" | "sold" | "rented") =>
              setFormData({ ...formData, status: value })
            }
          >
            <SelectTrigger className="mt-1">
              <SelectValue placeholder="Pilih status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="available">Tersedia</SelectItem>
              <SelectItem value="sold">Terjual</SelectItem>
              <SelectItem value="rented">Disewa</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="image_upload" className="text-sm font-medium">Gambar Properti *</Label>
          <div className="space-y-3 sm:space-y-4 mt-1">
            {formData.image_url ? (
              <div className="relative">
                <img 
                  src={formData.image_url} 
                  alt="Property preview" 
                  className="w-full h-32 sm:h-48 object-cover rounded-lg border"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => setFormData({ ...formData, image_url: "" })}
                >
                  <span className="sm:hidden">×</span>
                  <span className="hidden sm:inline">Hapus</span>
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4 sm:p-6 text-center">
                <ImageIcon className="h-8 w-8 sm:h-12 sm:w-12 mx-auto text-muted-foreground mb-2 sm:mb-4" />
                <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-4">
                  Upload gambar properti (Wajib)
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="text-xs sm:text-sm"
                >
                  <UploadIcon className="h-3 w-3 sm:h-4 sm:w-4 mr-2" />
                  {isUploading ? "Mengupload..." : "Pilih Gambar"}
                </Button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <p className="text-xs text-muted-foreground">
              Format: JPG, PNG, WebP. Maksimal 5MB. Gambar akan dikompres otomatis.
            </p>
          </div>
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="agent_whatsapp" className="text-sm font-medium">Nomor WhatsApp Agent *</Label>
          <Input
            id="agent_whatsapp"
            value={formData.agent_whatsapp}
            onChange={(e) => setFormData({ ...formData, agent_whatsapp: e.target.value })}
            placeholder="e.g., 628123456789"
            required
            className="mt-1"
          />
          <p className="text-xs text-muted-foreground mt-1">Format: 628xxxxxxxxx (tanpa tanda +)</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 border-t">
        <Button type="button" variant="outline" onClick={handleClose} className="w-full sm:w-auto">
          Batal
        </Button>
        <Button type="submit" className="w-full sm:w-auto">
          {property ? "Update Properti" : "Tambah Properti"}
        </Button>
      </div>
      </form>
    </div>
  )
}
