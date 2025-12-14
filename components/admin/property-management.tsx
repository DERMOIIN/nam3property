"use client"

import { useState, useEffect } from "react"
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
import { ImageUpload } from "@/components/ui/image-upload"
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  HomeIcon,
  BedIcon,
  BathIcon,
  RulerIcon,
} from "lucide-react"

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
  description?: string
  price: number
  location: string
  bedrooms?: number
  bathrooms?: number
  area?: number
  type: string
  status: "available" | "sold" | "rented"
  image_url?: string
  agent_id?: string
  created_at: string
  updated_at: string
}

interface PropertyFormData {
  title: string
  description?: string
  price: number
  location: string
  bedrooms?: number
  bathrooms?: number
  area?: number
  type: string
  status: "available" | "sold" | "rented"
  image_url?: string
  agent_id?: string
}

export function PropertyManagement() {
  const { data: session, status } = useSession()
  const [properties, setProperties] = useState<Property[]>([])
  const [agents, setAgents] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchProperties()
    fetchAgents()
  }, [])

  const fetchProperties = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setProperties(data || [])
    } catch (error) {
      console.error('Error fetching properties:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAgents = async () => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, name, email')
        .eq('role', 'agent')
        .eq('status', 'Active')

      if (error) throw error
      setAgents(data || [])
    } catch (error) {
      console.error('Error fetching agents:', error)
    }
  }


  const filteredProperties = properties.filter((property) => {
    const matchesSearch =
      property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.type.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || property.status === statusFilter
    const matchesType = typeFilter === "all" || property.type.toLowerCase() === typeFilter.toLowerCase()
    return matchesSearch && matchesStatus && matchesType
  })

  const handleAddProperty = async (propertyData: PropertyFormData) => {
    try {
      if (!session?.user) {
        alert('You must be logged in to add properties')
        return
      }

      const { error } = await supabase
        .from('properties')
        .insert([{
          title: propertyData.title,
          description: propertyData.description,
          price: propertyData.price,
          location: propertyData.location,
          bedrooms: propertyData.bedrooms,
          bathrooms: propertyData.bathrooms,
          area: propertyData.area,
          type: propertyData.type,
          status: propertyData.status,
          image_url: propertyData.image_url,
          agent_id: session.user.id, // Use current user's ID as agent
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])

      if (error) throw error

      setIsAddDialogOpen(false)
      fetchProperties()
    } catch (error: any) {
      console.error('Error adding property:', error)
      alert(error.message || 'Failed to add property. Please try again.')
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
      alert(error.message || 'Failed to update property. Please try again.')
    }
  }

  const handleDeleteProperty = async (propertyId: string) => {
    if (!confirm("Are you sure you want to delete this property? This action cannot be undone.")) {
      return
    }

    try {
      const { error } = await supabase
        .from('properties')
        .delete()
        .eq('id', propertyId)

      if (error) throw error

      fetchProperties()
    } catch (error) {
      console.error('Error deleting property:', error)
      alert('Failed to delete property. Please try again.')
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Property Management</h1>
          <p className="text-muted-foreground">Manage your property listings</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <PlusIcon className="h-4 w-4" />
              Add New Property
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Property</DialogTitle>
            </DialogHeader>
            <PropertyForm onSubmit={handleAddProperty} onClose={() => setIsAddDialogOpen(false)} />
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
                  placeholder="Search properties by title, location, or type..."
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
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="sold">Sold</SelectItem>
                <SelectItem value="rented">Rented</SelectItem>
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="apartment">Apartment</SelectItem>
                <SelectItem value="villa">Villa</SelectItem>
                <SelectItem value="house">House</SelectItem>
                <SelectItem value="studio">Studio</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Properties Grid */}
      {filteredProperties.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground">No properties found. Add your first property to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((property) => (
            <Card key={property.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-1">{property.title}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">{property.location}</p>
                    {property.agent_id && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Posted by Agent ID: {property.agent_id}
                      </p>
                    )}
                  </div>
                  <Badge className={getStatusColor(property.status)}>
                    {property.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-2xl font-bold text-primary">
                  {formatRupiah(property.price)}
                </div>

                <div className="grid grid-cols-3 gap-2 text-sm">
                  {property.bedrooms && (
                    <div className="flex items-center gap-1">
                      <BedIcon className="h-4 w-4 text-muted-foreground" />
                      <span>{property.bedrooms} Bed</span>
                    </div>
                  )}
                  {property.bathrooms && (
                    <div className="flex items-center gap-1">
                      <BathIcon className="h-4 w-4 text-muted-foreground" />
                      <span>{property.bathrooms} Bath</span>
                    </div>
                  )}
                  {property.area && (
                    <div className="flex items-center gap-1">
                      <RulerIcon className="h-4 w-4 text-muted-foreground" />
                      <span>{property.area} m²</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 text-sm">
                  <HomeIcon className="h-4 w-4 text-muted-foreground" />
                  <span className="capitalize">{property.type}</span>
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setSelectedProperty(property)
                      setIsEditDialogOpen(true)
                    }}
                  >
                    <EditIcon className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteProperty(property.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Property Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Property</DialogTitle>
          </DialogHeader>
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
  const [formData, setFormData] = useState<PropertyFormData>({
    title: property?.title || "",
    description: property?.description || "",
    price: property?.price || 0,
    location: property?.location || "",
    bedrooms: property?.bedrooms || 0,
    bathrooms: property?.bathrooms || 0,
    area: property?.area || 0,
    type: property?.type || "apartment",
    status: property?.status || "available",
    image_url: property?.image_url || "",
    agent_id: property?.agent_id || "",
  })

  // Convert numbers for display in inputs
  const [priceInput, setPriceInput] = useState(property?.price?.toString() || "")
  const [bedroomsInput, setBedroomsInput] = useState(property?.bedrooms?.toString() || "")
  const [bathroomsInput, setBathroomsInput] = useState(property?.bathrooms?.toString() || "")
  const [areaInput, setAreaInput] = useState(property?.area?.toString() || "")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      price: parseInt(priceInput.replace(/,/g, '')) || 0,
      bedrooms: parseInt(bedroomsInput.replace(/,/g, '')) || 0,
      bathrooms: parseInt(bathroomsInput.replace(/,/g, '')) || 0,
      area: parseFloat(areaInput.replace(/,/g, '')) || 0,
    })
    onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="title">Property Title *</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g., Modern villa"
            required
          />
        </div>

        <div>
          <Label htmlFor="location">Location *</Label>
          <Input
            id="location"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="e.g., Downtown District"
            required
          />
        </div>

        <div className="sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Describe the property..."
            rows={3}
            className="min-h-[80px]"
          />
        </div>

        <div>
          <Label htmlFor="price">Price (Rp) *</Label>
          <Input
            id="price"
            type="text"
            value={priceInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9,]/g, '')
              setPriceInput(value)
              setFormData({ ...formData, price: parseInt(value.replace(/,/g, '')) || 0 })
            }}
            placeholder="Enter price in Rupiah"
            required
          />
          <p className="text-xs text-muted-foreground mt-1">Enter price in Rupiah (numbers and commas only)</p>
        </div>

        <div>
          <Label htmlFor="type">Property Type *</Label>
          <Select
            value={formData.type}
            onValueChange={(value) => setFormData({ ...formData, type: value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="apartment">Apartment</SelectItem>
              <SelectItem value="villa">Villa</SelectItem>
              <SelectItem value="house">House</SelectItem>
              <SelectItem value="studio">Studio</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="bedrooms">Bedrooms</Label>
          <Input
            id="bedrooms"
            type="text"
            value={bedroomsInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9,]/g, '')
              setBedroomsInput(value)
              setFormData({ ...formData, bedrooms: parseInt(value.replace(/,/g, '')) || 0 })
            }}
            placeholder="0"
          />
        </div>

        <div>
          <Label htmlFor="bathrooms">Bathrooms</Label>
          <Input
            id="bathrooms"
            type="text"
            value={bathroomsInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9,]/g, '')
              setBathroomsInput(value)
              setFormData({ ...formData, bathrooms: parseInt(value.replace(/,/g, '')) || 0 })
            }}
            placeholder="0"
          />
        </div>

        <div>
          <Label htmlFor="area">Area (m²)</Label>
          <Input
            id="area"
            type="text"
            value={areaInput}
            onChange={(e) => {
              const value = e.target.value.replace(/[^0-9.]/g, '')
              setAreaInput(value)
              setFormData({ ...formData, area: parseFloat(value) || 0 })
            }}
            placeholder="0"
          />
        </div>

        <div className="sm:col-span-2">
          <ImageUpload
            currentImageUrl={formData.image_url}
            onImageUploaded={(url) => setFormData({ ...formData, image_url: url })}
            maxWidth={800}
            quality={0.8}
          />
        </div>

        <div className="sm:col-span-2">
          <Label>Posted by Agent</Label>
          <div className="mt-2 p-3 bg-muted rounded-md">
            <p className="text-sm font-medium">You (Current User)</p>
            <p className="text-xs text-muted-foreground">Properties will be posted under your account</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose} className="w-full sm:w-auto">
          Cancel
        </Button>
        <Button type="submit" className="w-full sm:w-auto">{property ? "Update Property" : "Add Property"}</Button>
      </div>
    </form>
  )
}
