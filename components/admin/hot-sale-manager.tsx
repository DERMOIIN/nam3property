"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  TrendingUpIcon,
  CalendarIcon,
  PercentIcon,
} from "lucide-react"

interface HotSale {
  id: string
  property_id?: string
  title: string
  description?: string
  discount_percentage: number
  original_price?: number
  discounted_price?: number
  start_date: string
  end_date?: string
  is_active: boolean
  display_order: number
  created_at: string
  updated_at: string
}

interface HotSaleFormData {
  property_id?: string
  title: string
  description?: string
  discount_percentage: number
  original_price?: number
  discounted_price?: number
  start_date: string
  end_date?: string
  is_active: boolean
  display_order: number
}

export function HotSaleManager() {
  const [hotSales, setHotSales] = useState<HotSale[]>([])
  const [properties, setProperties] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedHotSale, setSelectedHotSale] = useState<HotSale | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchHotSales()
    fetchProperties()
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
    } finally {
      setIsLoading(false)
    }
  }

  const fetchProperties = async () => {
    try {
      const { data, error } = await supabase
        .from('properties')
        .select('id, title, price, location')
        .eq('status', 'available')

      if (error) throw error
      setProperties(data || [])
    } catch (error) {
      console.error('Error fetching properties:', error)
    }
  }

  const filteredHotSales = hotSales.filter((sale) => {
    const matchesSearch =
      sale.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sale.description && sale.description.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesStatus = statusFilter === "all" || 
      (statusFilter === "active" && sale.is_active) ||
      (statusFilter === "inactive" && !sale.is_active)
    return matchesSearch && matchesStatus
  })

  const handleAddHotSale = async (saleData: HotSaleFormData) => {
    try {
      const { error } = await supabase
        .from('hot_sales')
        .insert([{
          ...saleData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])

      if (error) throw error

      setIsAddDialogOpen(false)
      fetchHotSales()
    } catch (error: any) {
      console.error('Error adding hot sale:', error)
      alert(error.message || 'Failed to add hot sale. Please try again.')
    }
  }

  const handleUpdateHotSale = async (saleData: HotSaleFormData) => {
    if (!selectedHotSale) return

    try {
      const { error } = await supabase
        .from('hot_sales')
        .update({
          ...saleData,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedHotSale.id)

      if (error) throw error

      setIsEditDialogOpen(false)
      setSelectedHotSale(null)
      fetchHotSales()
    } catch (error: any) {
      console.error('Error updating hot sale:', error)
      alert(error.message || 'Failed to update hot sale. Please try again.')
    }
  }

  const handleDeleteHotSale = async (saleId: string) => {
    if (!confirm("Are you sure you want to delete this hot sale? This action cannot be undone.")) {
      return
    }

    try {
      const { error } = await supabase
        .from('hot_sales')
        .delete()
        .eq('id', saleId)

      if (error) throw error

      fetchHotSales()
    } catch (error) {
      console.error('Error deleting hot sale:', error)
      alert('Failed to delete hot sale. Please try again.')
    }
  }

  const toggleActive = async (sale: HotSale) => {
    try {
      const { error } = await supabase
        .from('hot_sales')
        .update({ 
          is_active: !sale.is_active,
          updated_at: new Date().toISOString()
        })
        .eq('id', sale.id)

      if (error) throw error

      fetchHotSales()
    } catch (error) {
      console.error('Error toggling hot sale status:', error)
      alert('Failed to update status. Please try again.')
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Hot Sales Manager</h1>
          <p className="text-muted-foreground">Manage featured properties and special offers</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <PlusIcon className="h-4 w-4" />
              Add Hot Sale
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Hot Sale</DialogTitle>
            </DialogHeader>
            <HotSaleForm properties={properties} onSubmit={handleAddHotSale} onClose={() => setIsAddDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search hot sales..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Hot Sales Grid */}
      {filteredHotSales.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground">No hot sales found. Add your first hot sale to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHotSales.map((sale) => (
            <Card key={sale.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-1">{sale.title}</CardTitle>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant={sale.is_active ? "default" : "secondary"}>
                        {sale.is_active ? "Active" : "Inactive"}
                      </Badge>
                      <Badge variant="outline" className="gap-1">
                        <PercentIcon className="h-3 w-3" />
                        {sale.discount_percentage}% OFF
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {sale.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">{sale.description}</p>
                )}

                {sale.original_price && sale.discounted_price && (
                  <div className="space-y-1">
                    <div className="text-sm text-muted-foreground line-through">
                      ${sale.original_price.toLocaleString()}
                    </div>
                    <div className="text-2xl font-bold text-primary">
                      ${sale.discounted_price.toLocaleString()}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CalendarIcon className="h-4 w-4" />
                  <span>
                    {new Date(sale.start_date).toLocaleDateString()}
                    {sale.end_date && ` - ${new Date(sale.end_date).toLocaleDateString()}`}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={sale.is_active}
                      onCheckedChange={() => toggleActive(sale)}
                    />
                    <span className="text-sm">{sale.is_active ? "Active" : "Inactive"}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedHotSale(sale)
                        setIsEditDialogOpen(true)
                      }}
                    >
                      <EditIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteHotSale(sale.id)}
                      className="text-destructive hover:text-destructive"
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

      {/* Edit Hot Sale Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Hot Sale</DialogTitle>
          </DialogHeader>
          {selectedHotSale && (
            <HotSaleForm
              hotSale={selectedHotSale}
              properties={properties}
              onSubmit={handleUpdateHotSale}
              onClose={() => {
                setIsEditDialogOpen(false)
                setSelectedHotSale(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function HotSaleForm({
  hotSale,
  properties,
  onSubmit,
  onClose,
}: {
  hotSale?: HotSale
  properties: any[]
  onSubmit: (data: HotSaleFormData) => void
  onClose: () => void
}) {
  // Convert numbers for display in inputs
  const [discountInput, setDiscountInput] = useState(hotSale?.discount_percentage?.toString() || "")
  const [originalPriceInput, setOriginalPriceInput] = useState(hotSale?.original_price?.toString() || "")
  const [discountedPriceInput, setDiscountedPriceInput] = useState(hotSale?.discounted_price?.toString() || "")
  const [displayOrderInput, setDisplayOrderInput] = useState(hotSale?.display_order?.toString() || "0")

  const [formData, setFormData] = useState<HotSaleFormData>({
    property_id: hotSale?.property_id || "",
    title: hotSale?.title || "",
    description: hotSale?.description || "",
    discount_percentage: hotSale?.discount_percentage || 0,
    original_price: hotSale?.original_price || 0,
    discounted_price: hotSale?.discounted_price || 0,
    start_date: hotSale?.start_date ? hotSale.start_date.split('T')[0] : new Date().toISOString().split('T')[0],
    end_date: hotSale?.end_date ? hotSale.end_date.split('T')[0] : "",
    is_active: hotSale?.is_active ?? true,
    display_order: hotSale?.display_order || 0,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      discount_percentage: parseInt(discountInput.replace(/[^0-9]/g, '')) || 0,
      original_price: parseInt(originalPriceInput.replace(/[^0-9]/g, '')) || 0,
      discounted_price: parseInt(discountedPriceInput.replace(/[^0-9]/g, '')) || 0,
      display_order: parseInt(displayOrderInput.replace(/[^0-9]/g, '')) || 0,
    })
    onClose()
  }

  const calculateDiscountedPrice = () => {
    if (formData.original_price && formData.discount_percentage) {
      const discounted = formData.original_price * (1 - formData.discount_percentage / 100)
      setFormData({ ...formData, discounted_price: Math.round(discounted * 100) / 100 })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <Label htmlFor="title">Hot Sale Title *</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g., Summer Special - Luxury Villa"
            required
          />
        </div>

        <div className="col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe the offer..."
            rows={3}
          />
        </div>

        <div className="col-span-2">
          <Label htmlFor="property">Link to Property (Optional)</Label>
          <Select
            value={formData.property_id || "none"}
            onValueChange={(value) => setFormData({ ...formData, property_id: value === "none" ? undefined : value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select property" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No Property</SelectItem>
              {properties.map((property) => (
                <SelectItem key={property.id} value={property.id}>
                  {property.title} - {property.price?.toLocaleString('id-ID')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="original_price">Original Price (Rp)</Label>
          <Input
            id="original_price"
            type="text"
            value={originalPriceInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9]/g, '')
              setOriginalPriceInput(value)
              setFormData({ ...formData, original_price: parseInt(value) || 0 })
            }}
            onBlur={calculateDiscountedPrice}
            placeholder="0"
          />
        </div>

        <div>
          <Label htmlFor="discount_percentage">Discount % *</Label>
          <Input
            id="discount_percentage"
            type="text"
            value={discountInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9]/g, '')
              setDiscountInput(value)
              setFormData({ ...formData, discount_percentage: parseInt(value) || 0 })
            }}
            onBlur={calculateDiscountedPrice}
            placeholder="0"
            required
            min="0"
            max="100"
          />
        </div>

        <div>
          <Label htmlFor="discounted_price">Discounted Price (Rp)</Label>
          <Input
            id="discounted_price"
            type="text"
            value={discountedPriceInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9]/g, '')
              setDiscountedPriceInput(value)
              setFormData({ ...formData, discounted_price: parseInt(value) || 0 })
            }}
            placeholder="0"
          />
        </div>

        <div>
          <Label htmlFor="display_order">Display Order</Label>
          <Input
            id="display_order"
            type="text"
            value={displayOrderInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9]/g, '')
              setDisplayOrderInput(value)
              setFormData({ ...formData, display_order: parseInt(value) || 0 })
            }}
            placeholder="0"
            min="0"
          />
          <p className="text-xs text-muted-foreground mt-1">Lower numbers appear first</p>
        </div>

        <div>
          <Label htmlFor="start_date">Start Date *</Label>
          <Input
            id="start_date"
            type="date"
            value={formData.start_date}
            onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
            required
          />
        </div>

        <div>
          <Label htmlFor="end_date">End Date (Optional)</Label>
          <Input
            id="end_date"
            type="date"
            value={formData.end_date}
            onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
          />
        </div>

        <div className="col-span-2 flex items-center gap-2">
          <Switch
            id="is_active"
            checked={formData.is_active}
            onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
          />
          <Label htmlFor="is_active" className="cursor-pointer">
            Active (visible to public)
          </Label>
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">{hotSale ? "Update Hot Sale" : "Add Hot Sale"}</Button>
      </div>
    </form>
  )
}
