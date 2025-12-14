"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Upload, X, Calendar } from "lucide-react"

type HotSaleProperty = {
  name: string
  price: number
  originalPrice: number
  location: string
  image: string
  badge: string
  discount: number
  features: string[]
  status: string
  startDate: string
  endDate: string
  priority: number
}

interface HotSaleFormProps {
  initialData?: HotSaleProperty & { id: number; views: number; inquiries: number }
  onSubmit: (data: HotSaleProperty) => void
  onCancel: () => void
}

const badgeOptions = ["PRIORITY SALE", "EXCLUSIVE", "HOT DEAL", "LIMITED TIME", "FLASH SALE"]

export function HotSaleForm({ initialData, onSubmit, onCancel }: HotSaleFormProps) {
  const [formData, setFormData] = useState<HotSaleProperty>({
    name: initialData?.name || "",
    price: initialData?.price || 0,
    originalPrice: initialData?.originalPrice || 0,
    location: initialData?.location || "",
    image: initialData?.image || "",
    badge: initialData?.badge || "HOT DEAL",
    discount: initialData?.discount || 0,
    features: initialData?.features || [],
    status: initialData?.status || "Active",
    startDate: initialData?.startDate || "",
    endDate: initialData?.endDate || "",
    priority: initialData?.priority || 1,
  })

  const [newFeature, setNewFeature] = useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Calculate discount percentage if not manually set
    if (formData.originalPrice > 0 && formData.price > 0) {
      const calculatedDiscount = Math.round(((formData.originalPrice - formData.price) / formData.originalPrice) * 100)
      setFormData((prev) => ({ ...prev, discount: calculatedDiscount }))
    }

    onSubmit(formData)
  }

  const addFeature = () => {
    if (newFeature.trim() && !formData.features.includes(newFeature.trim())) {
      setFormData({
        ...formData,
        features: [...formData.features, newFeature.trim()],
      })
      setNewFeature("")
    }
  }

  const removeFeature = (feature: string) => {
    setFormData({
      ...formData,
      features: formData.features.filter((f) => f !== feature),
    })
  }

  const calculateDiscount = () => {
    if (formData.originalPrice > 0 && formData.price > 0) {
      const discount = Math.round(((formData.originalPrice - formData.price) / formData.originalPrice) * 100)
      setFormData({ ...formData, discount })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Property Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="badge">Promotional Badge</Label>
              <Select value={formData.badge} onValueChange={(value) => setFormData({ ...formData, badge: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {badgeOptions.map((badge) => (
                    <SelectItem key={badge} value={badge}>
                      {badge}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority">Display Priority</Label>
              <Input
                id="priority"
                type="number"
                min="1"
                max="10"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: Number(e.target.value) })}
                required
              />
              <p className="text-xs text-muted-foreground mt-1">Lower numbers appear first in the slider</p>
            </div>
          </CardContent>
        </Card>

        {/* Pricing & Discount */}
        <Card>
          <CardHeader>
            <CardTitle>Pricing & Discount</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="originalPrice">Original Price (USD)</Label>
              <Input
                id="originalPrice"
                type="number"
                value={formData.originalPrice}
                onChange={(e) => setFormData({ ...formData, originalPrice: Number(e.target.value) })}
                onBlur={calculateDiscount}
                required
              />
            </div>

            <div>
              <Label htmlFor="price">Sale Price (USD)</Label>
              <Input
                id="price"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                onBlur={calculateDiscount}
                required
              />
            </div>

            <div>
              <Label htmlFor="discount">Discount Percentage</Label>
              <Input
                id="discount"
                type="number"
                min="0"
                max="100"
                value={formData.discount}
                onChange={(e) => setFormData({ ...formData, discount: Number(e.target.value) })}
              />
              <p className="text-xs text-muted-foreground mt-1">Auto-calculated from prices above</p>
            </div>

            {formData.originalPrice > 0 && formData.price > 0 && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium">Savings Preview:</p>
                <p className="text-lg font-bold text-secondary">
                  ${(formData.originalPrice - formData.price).toLocaleString()} saved ({formData.discount}% off)
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sale Period */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Sale Period & Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="startDate">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="endDate">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Scheduled">Scheduled</SelectItem>
                  <SelectItem value="Expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Image */}
      <Card>
        <CardHeader>
          <CardTitle>Property Image</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              value={formData.image}
              onChange={(e) => setFormData({ ...formData, image: e.target.value })}
              placeholder="Enter image URL"
            />
            <Button type="button" variant="outline" size="icon">
              <Upload className="h-4 w-4" />
            </Button>
          </div>
          {formData.image && (
            <div className="mt-4">
              <img
                src={formData.image || "/placeholder.svg"}
                alt="Preview"
                className="w-full h-32 object-cover rounded-lg"
                onError={(e) => {
                  e.currentTarget.src = "/placeholder.svg"
                }}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Features */}
      <Card>
        <CardHeader>
          <CardTitle>Property Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              value={newFeature}
              onChange={(e) => setNewFeature(e.target.value)}
              placeholder="Add a feature..."
              onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addFeature())}
            />
            <Button type="button" onClick={addFeature} variant="outline">
              Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {formData.features.map((feature, index) => (
              <Badge key={index} variant="secondary" className="flex items-center gap-1">
                {feature}
                <X className="h-3 w-3 cursor-pointer" onClick={() => removeFeature(feature)} />
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Form Actions */}
      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="bg-secondary hover:bg-secondary/90 text-secondary-foreground">
          {initialData ? "Update Hot Sale" : "Create Hot Sale"}
        </Button>
      </div>
    </form>
  )
}
