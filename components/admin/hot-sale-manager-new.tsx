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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  PlusIcon,
  EditIcon,
  TrashIcon,
  TrendingUpIcon,
  PercentIcon,
  HomeIcon,
  MapPinIcon,
  ImageIcon,
  UploadIcon,
} from "lucide-react"

interface HotSale {
  id: string
  property_id?: string
  title: string
  housing_name?: string
  description?: string
  original_price: number
  discount_percentage: number
  discounted_price: number
  location: string
  type: string
  image_url?: string
  agent_whatsapp?: string
  start_date: string
  end_date?: string
  is_active: boolean
  display_order: number
  created_at: string
  updated_at: string
}

interface HotSaleFormData {
  mode?: "existing" | "new"
  property_id?: string
  title: string
  housing_name?: string
  description?: string
  original_price: number
  discount_percentage: number
  location: string
  type: string
  image_url?: string
  agent_whatsapp?: string
  start_date: string
  end_date?: string
  is_active: boolean
  display_order: number
}

export function HotSaleManager() {
  const [hotSales, setHotSales] = useState<HotSale[]>([])
  const [allProperties, setAllProperties] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedHotSale, setSelectedHotSale] = useState<HotSale | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // Price input formatting state
  const [priceInput, setPriceInput] = useState("")
  
  const [formData, setFormData] = useState<HotSaleFormData>({
    mode: "existing",
    discount_percentage: 10,
    title: "",
    housing_name: "",
    description: "",
    original_price: 0,
    location: "",
    type: "rumah",
    image_url: "",
    agent_whatsapp: "",
    start_date: new Date().toISOString().split('T')[0],
    end_date: "",
    is_active: true,
    display_order: 0
  })

  // Initialize price input as empty string to avoid showing 0
  useEffect(() => {
    if (formData.original_price === 0) {
      setPriceInput("")
    } else {
      setPriceInput(formatNumber(formData.original_price))
    }
  }, [])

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
      setFormData({ ...formData, original_price: 0 })
      return
    }

    const formatted = formatNumber(digitsOnly)
    setPriceInput(formatted)
    
    const numericValue = parseInt(digitsOnly)
    setFormData({ ...formData, original_price: numericValue })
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

  useEffect(() => {
    fetchHotSales()
    fetchAllProperties()
  }, [])

  const fetchHotSales = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('hot_sales')
        .select('*')
        .order('display_order', { ascending: true })

      if (error) throw error
      setHotSales(data || [])
    } catch (error) {
      console.error('Error fetching hot sales:', error)
      alert('Gagal memuat hot sales. Silakan coba lagi.')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAllProperties = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .eq('status', 'available')
        .order('created_at', { ascending: false })

      if (error) throw error
      setAllProperties(data || [])
    } catch (error) {
      console.error('Error fetching properties:', error)
    }
  }

  const calculateDiscountedPrice = (originalPrice: number, discountPercentage: number) => {
    return originalPrice - (originalPrice * discountPercentage / 100)
  }

  const handleAddHotSale = async () => {
    if (formData.mode === "existing" && !formData.property_id) {
      alert("Mohon pilih properti")
      return
    }

    if (formData.mode === "new" && (!formData.title || !formData.original_price || !formData.location)) {
      alert("Mohon isi semua field yang wajib")
      return
    }

    if (formData.display_order === 0) {
      alert("Mohon masukkan urutan tampil (1-100)")
      return
    }

    try {
      let hotSaleData: any = {
        discount_percentage: formData.discount_percentage,
        start_date: formData.start_date,
        end_date: formData.end_date || null,
        is_active: formData.is_active,
        display_order: formData.display_order,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      if (formData.mode === "existing") {
        // Get property details
        const selectedProperty = allProperties.find(p => p.id === formData.property_id)
        if (!selectedProperty) {
          alert("Properti tidak ditemukan")
          return
        }

        hotSaleData = {
          ...hotSaleData,
          property_id: formData.property_id,
          title: selectedProperty.title,
          housing_name: selectedProperty.housing_name,
          description: selectedProperty.description,
          original_price: selectedProperty.price,
          discounted_price: calculateDiscountedPrice(selectedProperty.price, formData.discount_percentage),
          location: selectedProperty.location || `${selectedProperty.kecamatan}, ${selectedProperty.kota_kabupaten}`,
          type: selectedProperty.type,
          image_url: selectedProperty.image_url,
          agent_whatsapp: selectedProperty.agent_whatsapp
        }
      } else {
        // New property mode
        hotSaleData = {
          ...hotSaleData,
          title: formData.title,
          housing_name: formData.housing_name,
          description: formData.description,
          original_price: formData.original_price,
          discounted_price: calculateDiscountedPrice(formData.original_price, formData.discount_percentage),
          location: formData.location,
          type: formData.type,
          image_url: formData.image_url,
          agent_whatsapp: formData.agent_whatsapp
        }
      }

      const { error } = await supabase
        .from('hot_sales')
        .insert([hotSaleData])

      if (error) throw error

      setIsAddDialogOpen(false)
      resetForm()
      fetchHotSales()
      alert('Hot sale berhasil ditambahkan!')
    } catch (error: any) {
      console.error('Error adding hot sale:', error)
      alert(`Gagal menambah hot sale: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const handleDeleteHotSale = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus hot sale ini?")) {
      return
    }

    try {
      const { error } = await supabase
        .from('hot_sales')
        .delete()
        .eq('id', id)

      if (error) throw error

      fetchHotSales()
      alert('Hot sale berhasil dihapus!')
    } catch (error: any) {
      console.error('Error deleting hot sale:', error)
      alert(`Gagal menghapus hot sale: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const resetForm = () => {
    setFormData({
      mode: "existing",
      discount_percentage: 10,
      title: "",
      housing_name: "",
      description: "",
      original_price: 0,
      location: "",
      type: "rumah",
      image_url: "",
      agent_whatsapp: "",
      start_date: new Date().toISOString().split('T')[0],
      end_date: "",
      is_active: true,
      display_order: 0
    })
    // Reset price input to empty
    setPriceInput("")
  }

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const formatDiscount = (original: number, discounted: number) => {
    const discount = ((original - discounted) / original) * 100
    return `${discount.toFixed(0)}% OFF`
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
          <h1 className="text-2xl sm:text-3xl font-bold">Hot Sales Manager</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Kelola properti hot sale dengan diskon otomatis</p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} key="hot-sale-dialog-v3">
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2 w-full sm:w-auto">
              <PlusIcon className="h-4 w-4" />
              <span className="sm:hidden">Tambah</span>
              <span className="hidden sm:inline">Tambah Hot Sale</span>
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[95vw] sm:w-full max-w-2xl max-h-[90vh] overflow-y-auto mx-2 sm:mx-auto">
            <DialogHeader className="pb-2">
              <DialogTitle className="text-lg sm:text-xl">Tambah Hot Sale</DialogTitle>
            </DialogHeader>
            
            <Tabs value={formData.mode} onValueChange={(value) => setFormData({...formData, mode: value as "existing" | "new"})} key={`tabs-${isAddDialogOpen}`}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="existing" className="text-xs sm:text-sm">Properti Existing</TabsTrigger>
                <TabsTrigger value="new" className="text-xs sm:text-sm">Properti Baru</TabsTrigger>
              </TabsList>
              
              <TabsContent value="existing" className="space-y-4">
                <div>
                  <Label htmlFor="property">Pilih Properti *</Label>
                  <Select value={formData.property_id} onValueChange={(value) => setFormData({...formData, property_id: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih properti" />
                    </SelectTrigger>
                    <SelectContent>
                      {allProperties.map((property) => (
                        <SelectItem key={property.id} value={property.id}>
                          {property.housing_name || property.title} - {formatRupiah(property.price)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="discount">Diskon (%) *</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="discount"
                      type="number"
                      min="1"
                      max="90"
                      value={formData.discount_percentage}
                      onChange={(e) => setFormData({...formData, discount_percentage: parseInt(e.target.value) || 0})}
                      placeholder="10"
                    />
                    <PercentIcon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  {formData.property_id && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Harga setelah diskon: {formatRupiah(calculateDiscountedPrice(
                        allProperties.find(p => p.id === formData.property_id)?.price || 0,
                        formData.discount_percentage
                      ))}
                    </p>
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="new" className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Judul Properti *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      placeholder="e.g., Rumah Mewah"
                    />
                  </div>
                  <div>
                    <Label htmlFor="housing_name">Nama Perumahan</Label>
                    <Input
                      id="housing_name"
                      value={formData.housing_name}
                      onChange={(e) => setFormData({...formData, housing_name: e.target.value})}
                      placeholder="e.g., Griya Asri"
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="description">Deskripsi</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Deskripsi properti..."
                    className="min-h-[80px]"
                  />
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="original_price" className="text-sm font-medium">Harga Asli *</Label>
                    <Input
                      id="original_price"
                      type="text"
                      value={priceInput}
                      onChange={(e) => handlePriceChange(e.target.value)}
                      placeholder="Contoh: 1,500,000,000"
                      className="mt-1"
                      key="price-input"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Harga akan diformat otomatis dengan pemisah ribuan
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="discount_new" className="text-sm font-medium">Diskon (%) *</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        id="discount_new"
                        type="number"
                        min="1"
                        max="90"
                        value={formData.discount_percentage}
                        onChange={(e) => setFormData({...formData, discount_percentage: parseInt(e.target.value) || 0})}
                        placeholder="10"
                      />
                      <PercentIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    </div>
                    {formData.original_price > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Harga setelah diskon: {formatRupiah(calculateDiscountedPrice(formData.original_price, formData.discount_percentage))}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location" className="text-sm font-medium">Lokasi *</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({...formData, location: e.target.value})}
                      placeholder="e.g., Jakarta Selatan"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="type" className="text-sm font-medium">Tipe Properti</Label>
                    <Select value={formData.type} onValueChange={(value) => setFormData({...formData, type: value})}>
                      <SelectTrigger className="mt-1">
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
              </TabsContent>
            </Tabs>
            
            {/* Common Fields */}
            <div className="space-y-4 border-t pt-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="start_date">Tanggal Mulai *</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="end_date">Tanggal Berakhir</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                  />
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
              <Button variant="outline" onClick={() => {
                setIsAddDialogOpen(false)
                resetForm()
              }} className="w-full sm:w-auto">
                Batal
              </Button>
              <Button onClick={handleAddHotSale} className="w-full sm:w-auto">
                Simpan
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Hot Sales Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Hot Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hotSales.length}</div>
            <p className="text-xs text-muted-foreground">Properti dalam hot sale</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{hotSales.filter(h => h.is_active).length}</div>
            <p className="text-xs text-muted-foreground">Hot sale aktif</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Avg Discount</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {hotSales.length > 0 
                ? Math.round(hotSales.reduce((acc, h) => acc + h.discount_percentage, 0) / hotSales.length)
                : 0}%
            </div>
            <p className="text-xs text-muted-foreground">Rata-rata diskon</p>
          </CardContent>
        </Card>
      </div>

      {/* Hot Sales List */}
      <div className="space-y-4">
        <h2 className="text-lg sm:text-xl font-semibold">Daftar Hot Sales</h2>
        {hotSales.length === 0 ? (
          <Card>
            <CardContent className="p-6 sm:p-12 text-center">
              <TrendingUpIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Belum ada hot sales. Tambahkan yang pertama!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {hotSales.map((hotSale) => (
              <Card key={hotSale.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-3 sm:p-4">
                  {/* Mobile Layout */}
                  <div className="block sm:hidden">
                    <div className="flex items-start gap-3 mb-3">
                      <div className="flex items-center justify-center w-10 h-10 bg-red-100 rounded-full flex-shrink-0">
                        <span className="text-red-600 font-bold text-xs">-{hotSale.discount_percentage}%</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-sm truncate mb-1">{hotSale.housing_name || hotSale.title}</h3>
                        <div className="flex gap-1 mb-2">
                          <Badge className={`text-xs ${hotSale.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}`}>
                            {hotSale.is_active ? "Active" : "Inactive"}
                          </Badge>
                          <Badge className="bg-red-100 text-red-800 text-xs">
                            Hot Sale
                          </Badge>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteHotSale(hotSale.id)}
                        className="text-destructive hover:text-destructive h-8 w-8 p-0"
                        title="Hapus hot sale"
                      >
                        <TrashIcon className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    {hotSale.image_url && (
                      <div className="w-full h-32 rounded-lg overflow-hidden bg-muted mb-3">
                        <img
                          src={hotSale.image_url}
                          alt={hotSale.housing_name || hotSale.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none'
                          }}
                        />
                      </div>
                    )}
                    
                    <div className="space-y-2">
                      <div className="flex flex-col gap-1">
                        <div className="text-base font-bold text-primary">
                          {formatRupiah(hotSale.discounted_price)}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="text-sm text-muted-foreground line-through">
                            {formatRupiah(hotSale.original_price)}
                          </div>
                          <Badge variant="destructive" className="text-xs">
                            {hotSale.discount_percentage}% OFF
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <MapPinIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{hotSale.location}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <HomeIcon className="h-3 w-3 flex-shrink-0" />
                          <span className="capitalize">{hotSale.type}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Desktop Layout */}
                  <div className="hidden sm:flex sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="flex items-center justify-center w-12 h-12 bg-red-100 rounded-full flex-shrink-0">
                        <span className="text-red-600 font-bold text-sm">-{hotSale.discount_percentage}%</span>
                      </div>
                      {hotSale.image_url && (
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                          <img
                            src={hotSale.image_url}
                            alt={hotSale.housing_name || hotSale.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold text-base truncate">{hotSale.housing_name || hotSale.title}</h3>
                          <div className="flex gap-2">
                            <Badge className={hotSale.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}>
                              {hotSale.is_active ? "Active" : "Inactive"}
                            </Badge>
                            <Badge className="bg-red-100 text-red-800">
                              <TrendingUpIcon className="h-3 w-3 mr-1" />
                              Hot Sale
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mb-2">
                          <div className="text-lg font-bold text-primary">
                            {formatRupiah(hotSale.discounted_price)}
                          </div>
                          <div className="text-sm text-muted-foreground line-through">
                            {formatRupiah(hotSale.original_price)}
                          </div>
                          <Badge variant="destructive">
                            {hotSale.discount_percentage}% OFF
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <MapPinIcon className="h-4 w-4 flex-shrink-0" />
                            <span className="truncate">{hotSale.location}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <HomeIcon className="h-4 w-4 flex-shrink-0" />
                            <span className="capitalize">{hotSale.type}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteHotSale(hotSale.id)}
                        className="text-destructive hover:text-destructive"
                        title="Hapus hot sale"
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
