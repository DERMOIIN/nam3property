"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download, Filter, FileSpreadsheet } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import * as XLSX from 'xlsx'

type PropertyEventPropertyType = "regular" | "featured" | "hot_sale" | "priority"

interface RawEvent {
  property_id: string
  property_type: PropertyEventPropertyType
  event_type: string
}

interface PropertyActivityRow {
  propertyId: string
  propertyType: PropertyEventPropertyType
  name: string
  categoryLabel: string
  totalViews: number
  whatsappClicks: number
}

const propertyTypes = [
  { id: 'all', label: 'Semua Tipe' },
  { id: 'regular', label: 'Regular' },
  { id: 'priority', label: 'Priority' },
  { id: 'featured', label: 'Featured' },
  { id: 'hot_sale', label: 'Hot Sale' },
]

export function PropertyActivityOverview() {
  const [rows, setRows] = useState<PropertyActivityRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTypes, setSelectedTypes] = useState<Set<string>>(new Set(['all']))
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    fetchActivity()
  }, [])

  const fetchActivity = async () => {
    try {
      setIsLoading(true)

      const { data: events, error } = await supabase
        .from("property_events")
        .select("property_id, property_type, event_type")

      if (error) {
        console.error("Error fetching property events:", error)
        setRows([])
        return
      }

      if (!events || events.length === 0) {
        setRows([])
        return
      }

      const statsMap = new Map<string, { propertyType: PropertyEventPropertyType; views: number; whatsappClicks: number }>()

      ;(events as RawEvent[]).forEach((event) => {
        const key = `${event.property_type}:${event.property_id}`
        if (!statsMap.has(key)) {
          statsMap.set(key, { propertyType: event.property_type, views: 0, whatsappClicks: 0 })
        }
        const current = statsMap.get(key)!
        if (event.event_type === "view") {
          current.views += 1
        } else if (event.event_type === "whatsapp_click") {
          current.whatsappClicks += 1
        }
      })

      if (statsMap.size === 0) {
        setRows([])
        return
      }

      const regularOrPriorityIds: string[] = []
      const featuredIds: string[] = []
      const hotSaleIds: string[] = []

      statsMap.forEach((value, key) => {
        const [, id] = key.split(":")
        if (value.propertyType === "regular" || value.propertyType === "priority") {
          regularOrPriorityIds.push(id)
        } else if (value.propertyType === "featured") {
          featuredIds.push(id)
        } else if (value.propertyType === "hot_sale") {
          hotSaleIds.push(id)
        }
      })

      const uniqueRegularIds = Array.from(new Set(regularOrPriorityIds))
      const uniqueFeaturedIds = Array.from(new Set(featuredIds))
      const uniqueHotSaleIds = Array.from(new Set(hotSaleIds))

      const [regularRes, featuredRes, hotRes] = await Promise.all([
        uniqueRegularIds.length
          ? supabase
              .from("properties")
              .select("id, housing_name, title, type, status, agent_id")
              .in("id", uniqueRegularIds)
          : Promise.resolve({ data: [] as any[], error: null }),
        uniqueFeaturedIds.length
          ? supabase
              .from("featured_properties")
              .select("id, housing_name, title, is_active")
              .in("id", uniqueFeaturedIds)
          : Promise.resolve({ data: [] as any[], error: null }),
        uniqueHotSaleIds.length
          ? supabase
              .from("hot_sales")
              .select("id, housing_name, title, is_active")
              .in("id", uniqueHotSaleIds)
          : Promise.resolve({ data: [] as any[], error: null }),
      ])

      if ((regularRes as any).error) console.error("Error fetching properties for stats:", (regularRes as any).error)
      if ((featuredRes as any).error) console.error("Error fetching featured for stats:", (featuredRes as any).error)
      if ((hotRes as any).error) console.error("Error fetching hot sales for stats:", (hotRes as any).error)

      const regularMap = new Map<string, any>()
      ;((regularRes as any).data || []).forEach((p: any) => {
        regularMap.set(p.id, p)
      })

      const featuredMap = new Map<string, any>()
      ;((featuredRes as any).data || []).forEach((p: any) => {
        featuredMap.set(p.id, p)
      })

      const hotMap = new Map<string, any>()
      ;((hotRes as any).data || []).forEach((p: any) => {
        hotMap.set(p.id, p)
      })

      const rowsResult: PropertyActivityRow[] = []

      statsMap.forEach((stat, key) => {
        const [propertyType, id] = key.split(":") as [PropertyEventPropertyType, string]
        let name = "Unknown"
        let categoryLabel = ""

        if (propertyType === "regular" || propertyType === "priority") {
          const p = regularMap.get(id)
          if (p) {
            name = p.housing_name || p.title || "Tanpa judul"
          }
          categoryLabel = propertyType === "regular" ? "Regular" : "Priority"
        } else if (propertyType === "featured") {
          const p = featuredMap.get(id)
          if (p) {
            name = p.housing_name || p.title || "Tanpa judul"
          }
          categoryLabel = "Featured"
        } else if (propertyType === "hot_sale") {
          const p = hotMap.get(id)
          if (p) {
            name = p.housing_name || p.title || "Tanpa judul"
          }
          categoryLabel = "Hot Sale"
        }

        rowsResult.push({
          propertyId: id,
          propertyType,
          name,
          categoryLabel,
          totalViews: stat.views,
          whatsappClicks: stat.whatsappClicks,
        })
      })

      rowsResult.sort((a, b) => b.totalViews - a.totalViews)

      setRows(rowsResult)
    } catch (error) {
      console.error("Error building property activity overview:", error)
      setRows([])
    } finally {
      setIsLoading(false)
    }
  }

  const totalViews = rows.reduce((sum, row) => sum + row.totalViews, 0)
  const totalWhatsappClicks = rows.reduce((sum, row) => sum + row.whatsappClicks, 0)

  const togglePropertyType = (typeId: string) => {
    setSelectedTypes(prev => {
      const newSelectedTypes = new Set(prev)
      
      if (typeId === 'all') {
        // Toggle all - if 'all' is selected, select everything, otherwise clear
        if (newSelectedTypes.has('all')) {
          // Deselect all
          return new Set()
        } else {
          // Select all
          const allTypes = new Set<string>()
          propertyTypes.forEach(pt => allTypes.add(pt.id))
          return allTypes
        }
      } else {
        // Toggle individual type
        if (newSelectedTypes.has(typeId)) {
          // Deselect this type
          newSelectedTypes.delete(typeId)
          newSelectedTypes.delete('all') // Remove 'all' since not all are selected
        } else {
          // Select this type
          newSelectedTypes.add(typeId)
          
          // Check if all specific types are now selected
          const allSpecificTypesSelected = propertyTypes
            .filter(pt => pt.id !== 'all')
            .every(pt => newSelectedTypes.has(pt.id))
          
          if (allSpecificTypesSelected) {
            newSelectedTypes.add('all')
          }
        }
      }
      
      // If nothing is selected, select all by default
      if (newSelectedTypes.size === 0) {
        const allTypes = new Set<string>()
        propertyTypes.forEach(pt => allTypes.add(pt.id))
        return allTypes
      }
      
      return newSelectedTypes
    })
  }

  const getFilteredRows = () => {
    // If 'all' is selected or nothing is selected, show everything
    if (selectedTypes.has('all') || selectedTypes.size === 0) {
      return rows
    }
    // Filter by selected types (excluding 'all')
    return rows.filter(row => selectedTypes.has(row.propertyType))
  }

  const exportToExcel = async () => {
    try {
      setIsExporting(true)
      const filteredRows = getFilteredRows()
      
      if (filteredRows.length === 0) {
        alert('No data to export')
        return
      }
      
      // Format date for filename
      const formatDate = (date: Date) => {
        const day = String(date.getDate()).padStart(2, '0')
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const year = date.getFullYear()
        return `${day}-${month}-${year}`
      }
      
      // Map property types to user-friendly names
      const getPropertyTypeName = (type: string) => {
        return propertyTypes.find(pt => pt.id === type)?.label || type
      }
      
      // Prepare data for Excel
      const excelData = filteredRows.map((row, index) => {
        const conversionRate = row.totalViews > 0 
          ? (row.whatsappClicks / row.totalViews * 100) 
          : 0
        
        return {
          'No': index + 1,
          'ID Properti': row.propertyId,
          'Tipe Properti': getPropertyTypeName(row.propertyType),
          'Nama Properti': row.name,
          'Kategori': row.categoryLabel,
          'Total Tampilan': row.totalViews,
          'Klik WhatsApp': row.whatsappClicks,
          'Rasio Konversi (%)': Number(conversionRate.toFixed(2))
        }
      })
      
      // Calculate totals
      const totalViewsSum = filteredRows.reduce((sum, row) => sum + row.totalViews, 0)
      const totalWhatsappSum = filteredRows.reduce((sum, row) => sum + row.whatsappClicks, 0)
      const overallConversion = totalViewsSum > 0 ? (totalWhatsappSum / totalViewsSum * 100) : 0
      
      // Add summary row
      excelData.push({
        'No': '' as any,
        'ID Properti': '' as any,
        'Tipe Properti': '' as any,
        'Nama Properti': '' as any,
        'Kategori': 'TOTAL',
        'Total Tampilan': totalViewsSum,
        'Klik WhatsApp': totalWhatsappSum,
        'Rasio Konversi (%)': Number(overallConversion.toFixed(2))
      })
      
      // Create workbook and worksheet
      const worksheet = XLSX.utils.json_to_sheet(excelData)
      const workbook = XLSX.utils.book_new()
      
      // Set column widths
      worksheet['!cols'] = [
        { wch: 5 },   // No
        { wch: 38 },  // ID Properti
        { wch: 15 },  // Tipe Properti
        { wch: 40 },  // Nama Properti
        { wch: 12 },  // Kategori
        { wch: 15 },  // Total Tampilan
        { wch: 15 },  // Klik WhatsApp
        { wch: 18 }   // Rasio Konversi
      ]
      
      // Add metadata sheet
      const metaData = [
        { 'Laporan': 'Aktivitas Properti' },
        { 'Laporan': 'Tanggal Ekspor: ' + new Date().toLocaleString('id-ID') },
        { 'Laporan': 'Filter: ' + (selectedTypes.has('all') ? 'Semua Tipe' : Array.from(selectedTypes).map(t => getPropertyTypeName(t)).join(', ')) },
        { 'Laporan': 'Total Properti: ' + filteredRows.length },
        { 'Laporan': '' },
        { 'Laporan': 'Ringkasan:' },
        { 'Laporan': 'Total Tampilan: ' + totalViewsSum.toLocaleString('id-ID') },
        { 'Laporan': 'Total Klik WhatsApp: ' + totalWhatsappSum.toLocaleString('id-ID') },
        { 'Laporan': 'Rasio Konversi Keseluruhan: ' + overallConversion.toFixed(2) + '%' }
      ]
      const metaSheet = XLSX.utils.json_to_sheet(metaData)
      metaSheet['!cols'] = [{ wch: 60 }]
      
      // Add sheets to workbook
      XLSX.utils.book_append_sheet(workbook, metaSheet, 'Info Laporan')
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Aktivitas')
      
      // Generate and download file
      XLSX.writeFile(workbook, `Aktivitas-Properti_${formatDate(new Date())}.xlsx`)
      
      console.log('Excel file exported successfully')
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      alert('Failed to export Excel file. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }



  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Aktivitas Properti</h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            Ringkasan tampilan dan interaksi untuk semua properti di platform
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
            <DialogTrigger asChild>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2"
                disabled={isLoading || rows.length === 0}
                onClick={() => {
                  console.log('Filter button clicked')
                  setIsFilterOpen(true)
                }}
              >
                <Filter className="h-4 w-4" />
                Filter
                {!selectedTypes.has('all') && selectedTypes.size > 0 && (
                  <Badge variant="secondary" className="ml-1">
                    {selectedTypes.size}
                  </Badge>
                )}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Filter Tipe Properti</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="flex items-center justify-between pb-2">
                  <p className="text-sm text-muted-foreground">Pilih tipe properti yang ingin ditampilkan</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 px-3 text-xs"
                    onClick={(e) => {
                      e.preventDefault()
                      console.log('Reset clicked')
                      const allTypes = new Set<string>()
                      propertyTypes.forEach(pt => allTypes.add(pt.id))
                      setSelectedTypes(allTypes)
                    }}
                  >
                    Pilih Semua
                  </Button>
                </div>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {propertyTypes.map((type) => {
                    const isChecked = selectedTypes.has(type.id)
                    return (
                      <div 
                        key={type.id} 
                        className="flex items-center space-x-3 hover:bg-accent rounded-md p-3 cursor-pointer transition-colors"
                        onClick={() => {
                          console.log('Toggling type:', type.id, 'Current state:', isChecked)
                          togglePropertyType(type.id)
                        }}
                      >
                        <Checkbox 
                          id={`filter-${type.id}`}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            console.log('Checkbox changed:', type.id, checked)
                            togglePropertyType(type.id)
                          }}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <Label 
                          htmlFor={`filter-${type.id}`}
                          className="text-sm font-normal cursor-pointer flex-1"
                        >
                          {type.label}
                        </Label>
                        {isChecked && (
                          <Badge variant="secondary" className="text-xs">
                            ✓
                          </Badge>
                        )}
                      </div>
                    )
                  })}
                </div>
                <div className="pt-3 border-t space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Properti Terfilter:</span>
                    <span className="font-semibold text-lg">{getFilteredRows().length}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Total Properti:</span>
                    <span className="font-medium">{rows.length}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => {
                      console.log('Clear all filters')
                      setSelectedTypes(new Set())
                    }}
                  >
                    Hapus Semua
                  </Button>
                  <Button 
                    variant="default" 
                    className="flex-1"
                    onClick={() => {
                      console.log('Applying filter, closing dialog')
                      setIsFilterOpen(false)
                    }}
                  >
                    Terapkan Filter
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          
          <Button 
            variant="default" 
            size="sm" 
            className="gap-2"
            onClick={exportToExcel}
            disabled={isLoading || rows.length === 0 || isExporting}
          >
            {isExporting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                Mengekspor...
              </>
            ) : (
              <>
                <FileSpreadsheet className="h-4 w-4" />
                Ekspor ke Excel
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Properti Tersedia</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-foreground">
              {isLoading ? "..." : getFilteredRows().length.toLocaleString('id-ID')}
            </div>
            <p className="text-xs text-muted-foreground">Dengan aktivitas tercatat</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Total Tampilan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-foreground">
              {isLoading ? "..." : totalViews.toLocaleString('id-ID')}
            </div>
            <p className="text-xs text-muted-foreground">Kali halaman dilihat</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">Klik WhatsApp</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg sm:text-2xl font-bold text-foreground">
              {isLoading ? "..." : totalWhatsappClicks.toLocaleString('id-ID')}
            </div>
            <p className="text-xs text-muted-foreground">Klik tombol WhatsApp</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">Per-Property Activity</CardTitle>
          <CardDescription className="text-sm">
            Daftar semua properti dengan jumlah view dan klik WhatsApp
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Memuat statistik...</div>
          ) : rows.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Belum ada aktivitas yang tercatat di property_events.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-2 font-medium text-muted-foreground">Properti</th>
                    <th className="text-left py-2 px-2 font-medium text-muted-foreground">Kategori</th>
                    <th className="text-right py-2 px-2 font-medium text-muted-foreground">Views</th>
                    <th className="text-right py-2 pl-2 font-medium text-muted-foreground">WhatsApp</th>
                  </tr>
                </thead>
                <tbody>
                  {getFilteredRows().map((row) => (
                    <tr key={`${row.propertyType}-${row.propertyId}`} className="border-b last:border-0">
                      <td className="py-2 pr-2">
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground line-clamp-1">{row.name}</span>
                          <span className="text-xs text-muted-foreground">ID: {row.propertyId}</span>
                        </div>
                      </td>
                      <td className="py-2 px-2">
                        <Badge variant="outline" className="text-xs">
                          {row.categoryLabel}
                        </Badge>
                      </td>
                      <td className="py-2 px-2 text-right">{row.totalViews}</td>
                      <td className="py-2 pl-2 text-right">{row.whatsappClicks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
