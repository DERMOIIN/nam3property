"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  StarIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  EyeIcon,
  MapPinIcon,
  HomeIcon,
} from "lucide-react"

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
  agent_id?: string
  agent_whatsapp?: string
  is_featured: boolean
  featured_order?: number
  created_at: string
  updated_at: string
}

interface FeaturedPropertyFormData {
  property_id: string
  featured_order: number
}

export function FeaturedPropertiesManager() {
  const [featuredProperties, setFeaturedProperties] = useState<FeaturedProperty[]>([])
  const [allProperties, setAllProperties] = useState<FeaturedProperty[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [formData, setFormData] = useState<FeaturedPropertyFormData>({
    property_id: "",
    featured_order: 0
  })

  useEffect(() => {
    fetchFeaturedProperties()
    fetchAllProperties()
  }, [])

  const fetchFeaturedProperties = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('is_featured', true)
        .order('featured_order', { ascending: true })

      if (error) throw error

      setFeaturedProperties(data || [])
    } catch (error) {
      console.error('Error fetching featured properties:', error)
      alert('Gagal memuat featured properties. Silakan coba lagi.')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAllProperties = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('is_featured', false)
        .order('created_at', { ascending: false })

      if (error) throw error

      setAllProperties(data || [])
    } catch (error) {
      console.error('Error fetching all properties:', error)
    }
  }

  const handleAddToFeatured = async () => {
    if (!formData.property_id) {
      alert("Mohon pilih properti")
      return
    }

    if (formData.featured_order === 0) {
      alert("Mohon masukkan urutan tampil (1-100)")
      return
    }

    try {
      const { error } = await supabase
        .from('properties')
        .update({
          is_featured: true,
          featured_order: formData.featured_order,
          updated_at: new Date().toISOString()
        })
        .eq('id', formData.property_id)

      if (error) throw error

      setIsAddDialogOpen(false)
      resetForm()
      fetchFeaturedProperties()
      fetchAllProperties()
      alert('Properti berhasil ditambahkan ke featured!')
    } catch (error: any) {
      console.error('Error adding to featured:', error)
      alert(`Gagal menambah ke featured: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const handleRemoveFromFeatured = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus properti ini dari featured? Tindakan ini tidak dapat dibatalkan.")) {
      return
    }

    try {
      const { error } = await supabase
        .from('properties')
        .update({
          is_featured: false,
          featured_order: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)

      if (error) throw error

      fetchFeaturedProperties()
      fetchAllProperties()
      alert('Properti berhasil dihapus dari featured!')
    } catch (error: any) {
      console.error('Error removing from featured:', error)
      alert(`Gagal menghapus dari featured: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const handleUpdateOrder = async (id: string, newOrder: number) => {
    try {
      const { error } = await supabase
        .from('properties')
        .update({
          featured_order: newOrder,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)

      if (error) throw error

      fetchFeaturedProperties()
      alert('Urutan berhasil diupdate!')
    } catch (error: any) {
      console.error('Error updating order:', error)
      alert(`Gagal mengupdate urutan: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const resetForm = () => {
    setFormData({
      property_id: "",
      featured_order: 0
    })
  }

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Featured Properties</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Kelola properti yang ditampilkan di homepage</p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} key="featured-dialog-v2">
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2 w-full sm:w-auto">
              <PlusIcon className="h-4 w-4" />
              <span className="sm:hidden">Tambah Featured</span>
              <span className="hidden sm:inline">Tambah Featured</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:w-full max-w-lg max-h-[90vh] overflow-y-auto mx-2 sm:mx-auto">
            <DialogHeader className="pb-4">
              <DialogTitle className="text-lg sm:text-xl">Tambah ke Featured Properties</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 sm:space-y-5" key={`form-${isAddDialogOpen}`}>
              <div>
                <Label htmlFor="property" className="text-sm font-medium">Pilih Properti *</Label>
                <Select 
                  value={formData.property_id} 
                  onValueChange={(value) => setFormData({...formData, property_id: value})}
                  key="property-select"
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Pilih properti" />
                  </SelectTrigger>
                  <SelectContent>
                    {allProperties.map((property) => (
                      <SelectItem key={property.id} value={property.id}>
                        <div className="flex flex-col gap-1">
                          <span className="font-medium">{property.housing_name || property.title}</span>
                          <span className="text-sm text-muted-foreground">{formatRupiah(property.price)}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="order" className="text-sm font-medium">Urutan Tampil *</Label>
                <Input
                  id="order"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.featured_order === 0 ? "" : formData.featured_order}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value === "") {
                      setFormData({...formData, featured_order: 0})
                    } else {
                      setFormData({...formData, featured_order: parseInt(value) || 1})
                    }
                  }}
                  placeholder="Masukkan urutan (1-100)"
                  className="mt-1"
                  key="order-input"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Urutan 1 akan ditampilkan pertama di homepage
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsAddDialogOpen(false)
                    resetForm()
                  }}
                  className="w-full sm:w-auto"
                >
                  Batal
                </Button>
                <Button 
                  onClick={handleAddToFeatured}
                  className="w-full sm:w-auto"
                >
                  Tambah ke Featured
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Featured Properties Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-sm font-medium">Total Featured</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{featuredProperties.length}</div>
            <p className="text-xs text-muted-foreground">Properti featured aktif</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-sm font-medium">Available Properties</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold">{allProperties.length}</div>
            <p className="text-xs text-muted-foreground">Properti tersedia untuk featured</p>
          </CardContent>
        </Card>
        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="pb-2 sm:pb-3">
            <CardTitle className="text-sm font-medium">Homepage Display</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold text-green-600">Live</div>
            <p className="text-xs text-muted-foreground">Status tampilan di homepage</p>
          </CardContent>
        </Card>
      </div>

      {/* Featured Properties List */}
      <div className="space-y-4">
        <h2 className="text-lg sm:text-xl font-semibold">Featured Properties (Urutan Tampil)</h2>
        {featuredProperties.length === 0 ? (
          <Card>
            <CardContent className="p-8 sm:p-12 text-center">
              <StarIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Belum ada featured properties. Tambahkan yang pertama!</p>
            </CardContent>
          </Card>
        ) : (
          featuredProperties.map((property, index) => (
            <Card key={property.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 sm:p-6">
                {/* Mobile Layout */}
                <div className="block sm:hidden">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="flex items-center justify-center w-10 h-10 bg-yellow-100 rounded-full flex-shrink-0">
                      <span className="text-yellow-600 font-bold text-sm">#{property.featured_order}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate mb-1">{property.housing_name || property.title}</h3>
                      <div className="flex gap-1 mb-2">
                        <Badge className={`${getStatusColor(property.status)} text-xs`}>
                          {property.status}
                        </Badge>
                        <Badge className="bg-yellow-100 text-yellow-800 text-xs">
                          <StarIcon className="h-3 w-3 mr-1" />
                          Featured
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  {property.image_url && (
                    <div className="w-full h-32 rounded-lg overflow-hidden bg-muted mb-3">
                      <img
                        src={property.image_url}
                        alt={property.housing_name || property.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                  )}
                  
                  <div className="space-y-2">
                    <div className="text-base font-bold text-primary">
                      {formatRupiah(property.price)}
                    </div>
                    <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate">
                          {property.kecamatan && property.kota_kabupaten 
                            ? `${property.kecamatan}, ${property.kota_kabupaten}`
                            : property.location
                          }
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <HomeIcon className="h-3 w-3 flex-shrink-0" />
                        <span className="capitalize">{property.type}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Input
                        type="number"
                        min="1"
                        max="100"
                        value={property.featured_order || 1}
                        onChange={(e) => handleUpdateOrder(property.id, parseInt(e.target.value) || 1)}
                        className="w-16 h-8 text-center text-sm"
                        title="Ubah urutan"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveFromFeatured(property.id)}
                        className="text-destructive hover:text-destructive h-8 w-8 p-0"
                        title="Hapus dari featured"
                      >
                        <TrashIcon className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Desktop Layout */}
                <div className="hidden sm:flex sm:items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="flex items-center justify-center w-12 h-12 bg-yellow-100 rounded-full flex-shrink-0">
                      <span className="text-yellow-600 font-bold">#{property.featured_order}</span>
                    </div>
                    {property.image_url && (
                      <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                        <img
                          src={property.image_url}
                          alt={property.housing_name || property.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold truncate">{property.housing_name || property.title}</h3>
                        <Badge className={getStatusColor(property.status)}>
                          {property.status}
                        </Badge>
                        <Badge className="bg-yellow-100 text-yellow-800">
                          <StarIcon className="h-3 w-3 mr-1" />
                          Featured
                        </Badge>
                      </div>
                      <div className="text-lg font-bold text-primary mb-2">
                        {formatRupiah(property.price)}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <MapPinIcon className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate">
                            {property.kecamatan && property.kota_kabupaten 
                              ? `${property.kecamatan}, ${property.kota_kabupaten}`
                              : property.location
                            }
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <HomeIcon className="h-4 w-4 flex-shrink-0" />
                          <span className="capitalize">{property.type}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      value={property.featured_order || 1}
                      onChange={(e) => handleUpdateOrder(property.id, parseInt(e.target.value) || 1)}
                      className="w-16 h-8 text-center"
                      title="Ubah urutan"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveFromFeatured(property.id)}
                      className="text-destructive hover:text-destructive"
                      title="Hapus dari featured"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
