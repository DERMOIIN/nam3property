"use client"

import { useState, useEffect, useRef } from "react"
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
  TrashIcon,
  StarIcon,
  HomeIcon,
  MapPinIcon,
  ImageIcon,
  UploadIcon,
  EditIcon,
} from "lucide-react"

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
  updated_at: string
}

interface FeaturedPropertyFormData {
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
}

export function FeaturedPropertiesManager() {
  const [featuredProperties, setFeaturedProperties] = useState<FeaturedProperty[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingPropertyId, setEditingPropertyId] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // Price input formatting state
  const [priceInput, setPriceInput] = useState("")
  
  const [formData, setFormData] = useState<FeaturedPropertyFormData>({
    title: "",
    housing_name: "",
    description: "",
    price: 0,
    location: "",
    type: "rumah",
    image_url: "",
    agent_whatsapp: "",
    is_active: true,
    display_order: 0
  })

  // Format number with thousand separators
  const formatNumber = (num: number | string): string => {
    const numStr = num.toString().replace(/[^\d]/g, '')
    if (!numStr) return ''
    return parseInt(numStr).toLocaleString('id-ID')
  }

  // Handle price input with proper formatting
  const handlePriceChange = (value: string) => {
    const digitsOnly = value.replace(/[^\d]/g, '')
    
    if (digitsOnly === '') {
      setPriceInput('')
      setFormData({ ...formData, price: 0 })
      return
    }

    const formatted = formatNumber(digitsOnly)
    setPriceInput(formatted)
    
    const numericValue = parseInt(digitsOnly)
    setFormData({ ...formData, price: numericValue })
  }

  // Image compression function
  const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.8): Promise<string> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!
      const img = new Image()
      
      img.onload = () => {
        const ratio = Math.min(maxWidth / img.width, maxWidth / img.height)
        canvas.width = img.width * ratio
        canvas.height = img.height * ratio
        
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      
      img.src = URL.createObjectURL(file)
    })
  }

  // Handle image upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB')
      return
    }

    setIsUploading(true)
    try {
      const compressedImageUrl = await compressImage(file, 800, 0.8)
      setFormData({ ...formData, image_url: compressedImageUrl })
    } catch (error) {
      console.error('Error processing image:', error)
      alert('Error processing image. Please try again.')
    } finally {
      setIsUploading(false)
    }
  }

  // Initialize price input as empty string to avoid showing 0
  useEffect(() => {
    if (formData.price === 0) {
      setPriceInput("")
    } else {
      setPriceInput(formatNumber(formData.price))
    }
  }, [])

  useEffect(() => {
    fetchFeaturedProperties()
  }, [])

  const fetchFeaturedProperties = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('featured_properties')
        .select('*')
        .order('display_order', { ascending: true })

      if (error) throw error
      setFeaturedProperties(data || [])
    } catch (error) {
      console.error('Error fetching featured properties:', error)
      alert('Gagal memuat featured properties. Silakan coba lagi.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveFeaturedProperty = async () => {
    if (!formData.title || !formData.price || !formData.location) {
      alert("Mohon isi semua field yang wajib")
      return
    }

    try {
      const baseData = {
        ...formData,
        updated_at: new Date().toISOString(),
      }

      if (!editingPropertyId) {
        const featuredPropertyData = {
          ...baseData,
          created_at: new Date().toISOString(),
        }

        const { error } = await supabase
          .from('featured_properties')
          .insert([featuredPropertyData])

        if (error) throw error

        alert('Featured property berhasil ditambahkan!')
      } else {
        const { error } = await supabase
          .from('featured_properties')
          .update(baseData)
          .eq('id', editingPropertyId)

        if (error) throw error

        alert('Featured property berhasil diperbarui!')
      }

      setIsAddDialogOpen(false)
      resetForm()
      setEditingPropertyId(null)
      setPriceInput("")
      fetchFeaturedProperties()
    } catch (error: any) {
      console.error('Error adding featured property:', error)
      alert(`Gagal menyimpan featured property: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const handleDeleteFeaturedProperty = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus featured property ini?")) {
      return
    }

    try {
      const { error } = await supabase
        .from('featured_properties')
        .delete()
        .eq('id', id)

      if (error) throw error

      fetchFeaturedProperties()
      alert('Featured property berhasil dihapus!')
    } catch (error: any) {
      console.error('Error deleting featured property:', error)
      alert(`Gagal menghapus featured property: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const resetForm = () => {
    setFormData({
      title: "",
      housing_name: "",
      description: "",
      price: 0,
      location: "",
      type: "rumah",
      image_url: "",
      agent_whatsapp: "",
      is_active: true,
      display_order: 1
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
          <h1 className="text-2xl sm:text-3xl font-bold">Featured Properties Manager</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Kelola properti unggulan untuk homepage</p>
        </div>
        
        <Dialog
          open={isAddDialogOpen}
          onOpenChange={(open) => {
            setIsAddDialogOpen(open)
            if (!open) {
              resetForm()
              setEditingPropertyId(null)
              setPriceInput("")
            }
          }}
          key="featured-new-dialog-v3"
        >
          <DialogTrigger asChild>
            <Button
              className="flex items-center gap-2 w-full sm:w-auto"
              onClick={() => {
                setEditingPropertyId(null)
                resetForm()
                setPriceInput("")
              }}
            >
              <PlusIcon className="h-4 w-4" />
              <span className="sm:hidden">Tambah</span>
              <span className="hidden sm:inline">Tambah Featured Property</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-2 sm:mx-auto">
            <DialogHeader className="pb-2">
              <DialogTitle className="text-lg sm:text-xl">Tambah Featured Property Baru</DialogTitle>
            </DialogHeader>
            
            <div className="space-y-4" key={`form-new-${isAddDialogOpen}`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Judul Properti *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder="e.g., Villa Mewah"
                  />
                </div>
                <div>
                  <Label htmlFor="housing_name">Nama Perumahan</Label>
                  <Input
                    id="housing_name"
                    value={formData.housing_name}
                    onChange={(e) => setFormData({...formData, housing_name: e.target.value})}
                    placeholder="e.g., Royal Garden"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="description">Deskripsi</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Deskripsi properti unggulan..."
                  className="min-h-[80px]"
                />
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price" className="text-sm font-medium">Harga *</Label>
                  <Input
                    id="price"
                    type="text"
                    value={priceInput}
                    onChange={(e) => handlePriceChange(e.target.value)}
                    placeholder="Contoh: 2,500,000,000"
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Harga akan diformat otomatis dengan pemisah ribuan
                  </p>
                </div>
                <div>
                  <Label htmlFor="type">Tipe Properti</Label>
                  <Select value={formData.type} onValueChange={(value) => setFormData({...formData, type: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rumah">Rumah</SelectItem>
                      <SelectItem value="apartemen">Apartemen</SelectItem>
                      <SelectItem value="ruko">Ruko</SelectItem>
                      <SelectItem value="tanah">Tanah</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label htmlFor="location">Lokasi *</Label>
                <Input
                  id="location"
                  value={formData.location}
                  onChange={(e) => setFormData({...formData, location: e.target.value})}
                  placeholder="e.g., Jakarta Selatan"
                />
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="image_upload" className="text-sm font-medium">Gambar Properti *</Label>
                  <div className="space-y-3 mt-1">
                    {formData.image_url ? (
                      <div className="relative max-w-md">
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
                      <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4 sm:p-6 text-center max-w-md">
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
                    <p className="text-xs text-muted-foreground max-w-md">
                      Format: JPG, PNG, WebP. Maksimal 5MB. Gambar akan dikompres otomatis.
                    </p>
                  </div>
                </div>
                
                <div className="max-w-md">
                  <Label htmlFor="agent_whatsapp" className="text-sm font-medium">WhatsApp Agent</Label>
                  <Input
                    id="agent_whatsapp"
                    value={formData.agent_whatsapp}
                    onChange={(e) => setFormData({...formData, agent_whatsapp: e.target.value})}
                    placeholder="628123456789"
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Format: 628xxxxxxxxx (tanpa tanda +)</p>
                </div>
              </div>
              
              <div>
                <Label htmlFor="display_order" className="text-sm font-medium">Urutan Tampil *</Label>
                <Input
                  id="display_order"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.display_order === 0 ? "" : formData.display_order}
                  onChange={(e) => {
                    const value = e.target.value
                    if (value === "") {
                      setFormData({...formData, display_order: 0})
                    } else {
                      setFormData({...formData, display_order: parseInt(value) || 1})
                    }
                  }}
                  placeholder="Masukkan urutan (1-100)"
                  className="mt-1"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Urutan 1 akan ditampilkan pertama di homepage
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddDialogOpen(false)
                  resetForm()
                  setEditingPropertyId(null)
                  setPriceInput("")
                }}
                className="w-full sm:w-auto"
              >
                Batal
              </Button>
              <Button onClick={handleSaveFeaturedProperty} className="w-full sm:w-auto">
                Simpan
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Featured Properties Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Featured</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{featuredProperties.length}</div>
            <p className="text-xs text-muted-foreground">Properti unggulan</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active Featured</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{featuredProperties.filter(f => f.is_active).length}</div>
            <p className="text-xs text-muted-foreground">Featured aktif</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avg Price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">
              {featuredProperties.length > 0 
                ? formatRupiah(featuredProperties.reduce((acc, f) => acc + f.price, 0) / featuredProperties.length)
                : formatRupiah(0)}
            </div>
            <p className="text-xs text-muted-foreground">Rata-rata harga</p>
          </CardContent>
        </Card>
      </div>

      {/* Featured Properties List */}
      <div className="space-y-4">
        <h2 className="text-lg sm:text-xl font-semibold">Daftar Featured Properties</h2>
        {featuredProperties.length === 0 ? (
          <Card>
            <CardContent className="p-6 sm:p-12 text-center">
              <StarIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Belum ada featured properties. Tambahkan yang pertama!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {featuredProperties.map((property) => (
              <Card key={property.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-3 sm:p-4">
                  {/* Mobile Layout */}
                  <div className="block sm:hidden">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full flex-shrink-0">
                        <StarIcon className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate mb-1">{property.housing_name || property.title}</h3>
                        <div className="flex gap-1 mb-2">
                          <Badge className={`text-xs ${property.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}`}>
                            {property.is_active ? "Active" : "Inactive"}
                          </Badge>
                          <Badge className="bg-blue-100 text-blue-800 text-xs">
                            Featured
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 w-8 p-0"
                          title="Edit featured property"
                          onClick={() => {
                            setEditingPropertyId(property.id)
                            setFormData({
                              title: property.title,
                              housing_name: property.housing_name || "",
                              description: property.description || "",
                              price: property.price,
                              location: property.location,
                              type: property.type,
                              image_url: property.image_url || "",
                              agent_whatsapp: property.agent_whatsapp || "",
                              is_active: property.is_active,
                              display_order: property.display_order,
                            })
                            setPriceInput(formatNumber(property.price))
                            setIsAddDialogOpen(true)
                          }}
                        >
                          <EditIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteFeaturedProperty(property.id)}
                          className="text-destructive hover:text-destructive h-8 w-8 p-0"
                          title="Hapus featured property"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </Button>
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
                          <span className="truncate">{property.location}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <HomeIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="capitalize">{property.type}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Desktop Layout */}
                  <div className="hidden sm:flex sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full flex-shrink-0">
                        <StarIcon className="h-6 w-6 text-blue-600" />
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
                          <h3 className="font-semibold text-base truncate">{property.housing_name || property.title}</h3>
                          <div className="flex gap-2">
                            <Badge className={property.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}>
                              {property.is_active ? "Active" : "Inactive"}
                            </Badge>
                            <Badge className="bg-blue-100 text-blue-800">
                              <StarIcon className="h-3 w-3 mr-1" />
                              Featured
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mb-2">
                          <div className="text-lg font-bold text-primary">
                            {formatRupiah(property.price)}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <MapPinIcon className="h-4 w-4 flex-shrink-0" />
                            <span className="truncate">{property.location}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <HomeIcon className="h-4 w-4 flex-shrink-0" />
                            <span className="capitalize">{property.type}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        title="Edit featured property"
                        onClick={() => {
                          setEditingPropertyId(property.id)
                          setFormData({
                            title: property.title,
                            housing_name: property.housing_name || "",
                            description: property.description || "",
                            price: property.price,
                            location: property.location,
                            type: property.type,
                            image_url: property.image_url || "",
                            agent_whatsapp: property.agent_whatsapp || "",
                            is_active: property.is_active,
                            display_order: property.display_order,
                          })
                          setPriceInput(formatNumber(property.price))
                          setIsAddDialogOpen(true)
                        }}
                      >
                        <EditIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteFeaturedProperty(property.id)}
                        className="text-destructive hover:text-destructive"
                        title="Hapus featured property"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
