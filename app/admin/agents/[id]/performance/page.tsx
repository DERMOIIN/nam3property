"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeftIcon, FileText } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

interface Agent {
  id: string
  name: string
  email: string
}

interface AgentPerformanceStats {
  meetingsCount: number
  closingsCount: number
  totalDealValue: number
}

export default function AgentPerformancePage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [agent, setAgent] = useState<Agent | null>(null)
  const [stats, setStats] = useState<AgentPerformanceStats>({
    meetingsCount: 0,
    closingsCount: 0,
    totalDealValue: 0,
  })
  const [recentMeetings, setRecentMeetings] = useState<any[]>([])
  const [recentClosings, setRecentClosings] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [dateRange, setDateRange] = useState<"all" | "30" | "90" | "365">("all")
  const [pageSize, setPageSize] = useState<10 | 25 | 50>(10)
  const [searchTerm, setSearchTerm] = useState("")
  const [isExporting, setIsExporting] = useState(false)

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      try {
        const agentId = params.id

        // Hitung batas tanggal jika pakai filter
        let fromDate: string | null = null
        if (dateRange !== "all") {
          const days = Number(dateRange)
          const d = new Date()
          d.setDate(d.getDate() - days)
          fromDate = d.toISOString()
        }

        const meetingsQuery = supabase
          .from("agent_meetings")
          .select("id", { count: "exact", head: true })
          .eq("agent_id", agentId)
        const closingsAggQuery = supabase
          .from("agent_closings")
          .select("deal_value", { count: "exact" })
          .eq("agent_id", agentId)
        const recentMeetingsQuery = supabase
          .from("agent_meetings")
          .select("id, meeting_date, meeting_type, client_name, result, notes")
          .eq("agent_id", agentId)
          .order("meeting_date", { ascending: false })
          .limit(pageSize)
        const recentClosingsQuery = supabase
          .from("agent_closings")
          .select("id, closing_date, client_name, client_contact, property_ref, deal_value, commission, notes")
          .eq("agent_id", agentId)
          .order("closing_date", { ascending: false })
          .limit(pageSize)

        if (fromDate) {
          meetingsQuery.gte("meeting_date", fromDate)
          closingsAggQuery.gte("closing_date", fromDate)
          recentMeetingsQuery.gte("meeting_date", fromDate)
          recentClosingsQuery.gte("closing_date", fromDate)
        }

        const [agentRes, meetingsAggRes, closingsAggRes, recentMeetingsRes, recentClosingsRes] =
          await Promise.all([
            supabase.from("users").select("id, name, email").eq("id", agentId).single(),
            meetingsQuery,
            closingsAggQuery,
            recentMeetingsQuery,
            recentClosingsQuery,
          ])

        if (agentRes.error) throw agentRes.error

        setAgent(agentRes.data as Agent)

        const meetingsCount = meetingsAggRes.count ?? 0
        const closingsCount = closingsAggRes.count ?? 0
        const totalDealValue = (closingsAggRes.data || []).reduce(
          (sum, row: any) => sum + (Number(row.deal_value) || 0),
          0,
        )

        setStats({ meetingsCount, closingsCount, totalDealValue })
        setRecentMeetings(recentMeetingsRes.data || [])
        setRecentClosings(recentClosingsRes.data || [])
      } catch (error) {
        console.error("Error loading agent performance:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [params.id, dateRange, pageSize])

  const filteredMeetings = useMemo(() => {
    if (!searchTerm) return recentMeetings
    const term = searchTerm.toLowerCase()
    return recentMeetings.filter((m) => {
      return (
        m.client_name?.toLowerCase().includes(term) ||
        m.result?.toLowerCase().includes(term) ||
        m.notes?.toLowerCase().includes(term)
      )
    })
  }, [recentMeetings, searchTerm])

  const filteredClosings = useMemo(() => {
    if (!searchTerm) return recentClosings
    const term = searchTerm.toLowerCase()
    return recentClosings.filter((c) => {
      return (
        c.client_name?.toLowerCase().includes(term) ||
        c.property_ref?.toLowerCase().includes(term) ||
        c.client_contact?.toLowerCase().includes(term) ||
        c.notes?.toLowerCase().includes(term)
      )
    })
  }, [recentClosings, searchTerm])

  const exportToPDF = async () => {
    try {
      setIsExporting(true)
      
      if (!agent) {
        alert('Data agen tidak tersedia')
        return
      }

      const formatDate = (date: Date) => {
        const day = String(date.getDate()).padStart(2, '0')
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const year = date.getFullYear()
        return `${day}-${month}-${year}`
      }

      const getDateRangeLabel = () => {
        switch(dateRange) {
          case '30': return '30 hari terakhir'
          case '90': return '90 hari terakhir'
          case '365': return '1 tahun terakhir'
          default: return 'Semua waktu'
        }
      }

      // Load images
      const loadImage = (url: string): Promise<{ data: string; width: number; height: number }> => {
        return new Promise((resolve, reject) => {
          const img = new Image()
          img.crossOrigin = 'anonymous'
          img.onload = () => {
            const canvas = document.createElement('canvas')
            canvas.width = img.width
            canvas.height = img.height
            const ctx = canvas.getContext('2d')
            ctx?.drawImage(img, 0, 0)
            resolve({
              data: canvas.toDataURL('image/png'),
              width: img.width,
              height: img.height
            })
          }
          img.onerror = reject
          img.src = url
        })
      }

      const [logoResult, signatureResult] = await Promise.all([
        loadImage('/assets/company-logo.png'),
        loadImage('/assets/validator-signature.png')
      ]).catch(() => [null, null])

      const logoImg = logoResult?.data
      const signatureImg = signatureResult?.data

      const doc = new jsPDF()
      let yPos = 15

      // Add company logo at top-right corner with proper aspect ratio
      if (logoImg && logoResult) {
        const logoWidth = 25
        const logoHeight = (logoResult.height / logoResult.width) * logoWidth
        doc.addImage(logoImg, 'PNG', 171, yPos, logoWidth, logoHeight)
      }
      yPos += 10

      // Title with underline
      doc.setFontSize(20)
      doc.setFont('helvetica', 'bold')
      doc.text('LAPORAN PERFORMA AGENT', 105, yPos, { align: 'center' })
      doc.setLineWidth(0.5)
      doc.line(60, yPos + 2, 150, yPos + 2)
      yPos += 12

      // Date and period info
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(`Periode: ${getDateRangeLabel()}`, 105, yPos, { align: 'center' })
      yPos += 5
      doc.text(`Tanggal Laporan: ${formatDate(new Date())}`, 105, yPos, { align: 'center' })
      yPos += 15

      // Agent Info Section with box
      doc.setDrawColor(41, 128, 185)
      doc.setLineWidth(0.3)
      doc.rect(14, yPos, 182, 28)
      yPos += 5

      doc.setFontSize(11)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(41, 128, 185)
      doc.text('INFORMASI AGENT', 16, yPos)
      doc.setTextColor(0, 0, 0)
      yPos += 8

      doc.setFontSize(10)
      doc.setFont('helvetica', 'normal')
      doc.text(`Nama Agent: ${agent.name}`, 16, yPos)
      yPos += 6
      doc.text(`Email: ${agent.email}`, 16, yPos)
      yPos += 6
      doc.text(`ID Agent: ${agent.id}`, 16, yPos)
      yPos += 10

      // Filter Info Section with box
      doc.setDrawColor(46, 204, 113)
      doc.rect(14, yPos, 88, 18)
      yPos += 5

      doc.setFontSize(10)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(46, 204, 113)
      doc.text('FILTER DATA', 16, yPos)
      doc.setTextColor(0, 0, 0)
      yPos += 7

      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(`Pencarian: ${searchTerm || 'Semua data'}`, 16, yPos)
      yPos += 10

      // Summary Stats Section with boxes
      const statsY = yPos - 18
      const boxWidth = 30
      const boxHeight = 18
      const boxSpacing = 32

      // Meeting count box
      doc.setFillColor(52, 152, 219)
      doc.rect(106, statsY, boxWidth, boxHeight, 'F')
      doc.setFontSize(8)
      doc.setTextColor(255, 255, 255)
      doc.setFont('helvetica', 'bold')
      doc.text('MEETINGS', 121, statsY + 5, { align: 'center' })
      doc.setFontSize(14)
      doc.text(stats.meetingsCount.toString(), 121, statsY + 13, { align: 'center' })

      // Closing count box
      doc.setFillColor(46, 204, 113)
      doc.rect(106 + boxSpacing, statsY, boxWidth, boxHeight, 'F')
      doc.setFontSize(8)
      doc.text('CLOSINGS', 121 + boxSpacing, statsY + 5, { align: 'center' })
      doc.setFontSize(14)
      doc.text(stats.closingsCount.toString(), 121 + boxSpacing, statsY + 13, { align: 'center' })

      // Total value box
      doc.setFillColor(231, 76, 60)
      doc.rect(106 + boxSpacing * 2, statsY, boxWidth + 10, boxHeight, 'F')
      doc.setFontSize(7)
      doc.text('NILAI TOTAL', 121 + boxSpacing * 2, statsY + 4, { align: 'center' })
      doc.setFontSize(9)
      const totalValue = (stats.totalDealValue / 1000000).toFixed(1) + 'M'
      doc.text('Rp ' + totalValue, 121 + boxSpacing * 2, statsY + 13, { align: 'center' })

      doc.setTextColor(0, 0, 0)
      yPos += 5

      // Meetings Table
      if (filteredMeetings.length > 0) {
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(12)
        doc.setTextColor(41, 128, 185)
        doc.text('DATA MEETINGS', 14, yPos)
        doc.setTextColor(0, 0, 0)
        yPos += 2

        const meetingsRows = filteredMeetings.map((m, index) => [
          (index + 1).toString(),
          new Date(m.meeting_date).toLocaleDateString('id-ID'),
          m.meeting_type || '-',
          m.client_name || '-',
          m.result || '-',
          (m.notes || '-').substring(0, 50)
        ])

        autoTable(doc, {
          startY: yPos,
          head: [['No', 'Tanggal', 'Tipe', 'Nama Client', 'Hasil', 'Catatan']],
          body: meetingsRows,
          theme: 'striped',
          styles: { 
            fontSize: 9, 
            cellPadding: 3,
            lineColor: [200, 200, 200],
            lineWidth: 0.1
          },
          headStyles: { 
            fillColor: [41, 128, 185], 
            textColor: 255, 
            fontStyle: 'bold',
            fontSize: 9
          },
          alternateRowStyles: {
            fillColor: [245, 245, 245]
          },
          columnStyles: {
            0: { cellWidth: 10, halign: 'center' },
            1: { cellWidth: 25 },
            2: { cellWidth: 20 },
            3: { cellWidth: 35 },
            4: { cellWidth: 28 },
            5: { cellWidth: 62 }
          },
          margin: { left: 14, right: 14 }
        })

        yPos = (doc as any).lastAutoTable.finalY + 10
      }

      // Add new page if needed
      if (yPos > 250 && filteredClosings.length > 0) {
        doc.addPage()
        yPos = 20
      }

      // Closings Table
      if (filteredClosings.length > 0) {
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(12)
        doc.setTextColor(46, 204, 113)
        doc.text('DATA CLOSINGS', 14, yPos)
        doc.setTextColor(0, 0, 0)
        yPos += 2

        const closingsRows = filteredClosings.map((c, index) => [
          (index + 1).toString(),
          new Date(c.closing_date).toLocaleDateString('id-ID'),
          c.client_name || '-',
          c.client_contact || '-',
          (c.property_ref || '-').substring(0, 30),
          (Number(c.deal_value) || 0).toLocaleString('id-ID'),
          (Number(c.commission) || 0).toLocaleString('id-ID'),
          (c.notes || '-').substring(0, 40)
        ])

        autoTable(doc, {
          startY: yPos,
          head: [['No', 'Tanggal', 'Nama Client', 'Kontak', 'Properti', 'Nilai Deal', 'Komisi', 'Catatan']],
          body: closingsRows,
          theme: 'striped',
          styles: { 
            fontSize: 8, 
            cellPadding: 3,
            lineColor: [200, 200, 200],
            lineWidth: 0.1
          },
          headStyles: { 
            fillColor: [46, 204, 113], 
            textColor: 255, 
            fontStyle: 'bold',
            fontSize: 8
          },
          alternateRowStyles: {
            fillColor: [245, 245, 245]
          },
          columnStyles: {
            0: { cellWidth: 8, halign: 'center' },
            1: { cellWidth: 22 },
            2: { cellWidth: 28 },
            3: { cellWidth: 24 },
            4: { cellWidth: 32 },
            5: { cellWidth: 24, halign: 'right' },
            6: { cellWidth: 20, halign: 'right' },
            7: { cellWidth: 22 }
          },
          margin: { left: 14, right: 14 }
        })
      }

      // Add signature section at the end
      const finalY = (doc as any).lastAutoTable?.finalY || yPos
      let signatureY = finalY + 15

      // Check if we need a new page (increase threshold for better fit)
      if (signatureY > 250) {
        doc.addPage()
        signatureY = 20
      }

      // Add separator line
      doc.setDrawColor(200, 200, 200)
      doc.setLineWidth(0.5)
      doc.line(14, signatureY - 3, 196, signatureY - 3)

      // Validator signature section (compact layout)
      doc.setFontSize(9)
      doc.setFont('helvetica', 'normal')
      doc.text(`Jakarta, ${formatDate(new Date())}`, 140, signatureY)
      signatureY += 10

      doc.setFont('helvetica', 'bold')
      doc.text('Divalidasi oleh:', 140, signatureY)
      signatureY += 6

      // Add signature image with proper aspect ratio
      if (signatureImg && signatureResult) {
        const sigWidth = 40
        const sigHeight = (signatureResult.height / signatureResult.width) * sigWidth
        doc.addImage(signatureImg, 'PNG', 140, signatureY, sigWidth, sigHeight)
        signatureY += sigHeight + 2
      } else {
        signatureY += 18
      }

      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.text('_________________________', 140, signatureY)
      signatureY += 4
      
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10)
      doc.text('Singgih Winoto', 140, signatureY)
      signatureY += 4
      
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(100, 100, 100)
      doc.text('General Manager', 140, signatureY)
      signatureY += 3
      doc.setFontSize(7)
      doc.text('NAM3 Property Management', 140, signatureY)
      doc.setTextColor(0, 0, 0)

      const fileName = `Performa-Agent-${agent.name.replace(/\s+/g, '-')}_${formatDate(new Date())}.pdf`
      doc.save(fileName)

      console.log('PDF file exported successfully')
    } catch (error) {
      console.error('Error exporting to PDF:', error)
      alert('Failed to export PDF file. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => router.push("/admin?tab=agents")}>
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Kembali ke Agen
          </Button>
        </div>
        
        <div className="bg-card rounded-lg border p-4 sm:p-6">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold">
              Performa Agen
            </h1>
            {agent && (
              <div className="flex flex-col gap-1">
                <p className="text-lg font-medium text-muted-foreground">{agent.name}</p>
                <p className="text-sm text-muted-foreground">{agent.email}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="bg-card rounded-lg border p-4">
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Filter & Pencarian</h3>
          
          <div className="flex flex-col lg:flex-row gap-4 lg:items-end lg:justify-between">
            {/* Left side filters */}
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="space-y-2 flex-1 sm:max-w-[200px]">
                <label className="text-xs font-medium text-muted-foreground">Periode Waktu</label>
                <Select
                  value={dateRange}
                  onValueChange={(value: "all" | "30" | "90" | "365") => setDateRange(value)}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua waktu</SelectItem>
                    <SelectItem value="30">30 hari terakhir</SelectItem>
                    <SelectItem value="90">90 hari terakhir</SelectItem>
                    <SelectItem value="365">1 tahun terakhir</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 flex-1 sm:max-w-[140px]">
                <label className="text-xs font-medium text-muted-foreground">Item per halaman</label>
                <Select
                  value={String(pageSize) as "10" | "25" | "50"}
                  onValueChange={(v: "10" | "25" | "50") => setPageSize(Number(v) as 10 | 25 | 50)}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 item</SelectItem>
                    <SelectItem value="25">25 item</SelectItem>
                    <SelectItem value="50">50 item</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Right side search and export */}
            <div className="flex flex-col sm:flex-row gap-3 flex-1 lg:max-w-md">
              <div className="space-y-2 flex-1">
                <label className="text-xs font-medium text-muted-foreground">Pencarian</label>
                <Input
                  placeholder="Cari klien, properti, catatan..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="space-y-2 sm:w-auto">
                <label className="text-xs font-medium text-muted-foreground hidden sm:block">&nbsp;</label>
                <Button
                  variant="default"
                  size="default"
                  className="gap-2 h-10 w-full sm:w-auto"
                  onClick={exportToPDF}
                  disabled={isLoading || isExporting || (filteredMeetings.length === 0 && filteredClosings.length === 0)}
                >
                  {isExporting ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
                      Mengekspor...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" />
                      Ekspor ke PDF
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="flex items-center justify-center h-96 bg-card rounded-lg border">
          <div className="text-center space-y-3">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto" />
            <p className="text-sm text-muted-foreground">Memuat data performa...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Meeting</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.meetingsCount}</div>
                <p className="text-xs text-muted-foreground mt-1">Total meeting yang dijadwalkan</p>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Closing</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.closingsCount}</div>
                <p className="text-xs text-muted-foreground mt-1">Deal yang berhasil ditutup</p>
              </CardContent>
            </Card>
            <Card className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Nilai Deal</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {stats.totalDealValue.toLocaleString("id-ID", {
                    style: "currency",
                    currency: "IDR",
                    minimumFractionDigits: 0,
                  })}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Nilai gabungan dari semua deal</p>
              </CardContent>
            </Card>
          </div>

          {/* Data Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Meetings Card */}
            <Card className="flex flex-col">
              <CardHeader className="border-b bg-muted/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Meeting Terbaru</CardTitle>
                  <span className="text-sm text-muted-foreground">
                    {filteredMeetings.length} meeting
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex-1 pt-4">
                {filteredMeetings.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-center">
                    <p className="text-muted-foreground">Tidak ada laporan meeting</p>
                    <p className="text-xs text-muted-foreground mt-1">Coba sesuaikan filter Anda</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                    {filteredMeetings.map((m) => (
                      <div key={m.id} className="border rounded-lg p-4 hover:bg-accent/50 transition-colors space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            {new Date(m.meeting_date).toLocaleDateString("id-ID", {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                          <span className="text-xs px-2 py-1 bg-primary/10 text-primary rounded-full capitalize">
                            {m.meeting_type}
                          </span>
                        </div>
                        <div className="font-medium text-sm">{m.client_name}</div>
                        <div className="text-xs text-muted-foreground">
                          <span className="font-medium">Hasil:</span> {m.result}
                        </div>
                        {m.notes && (
                          <div className="text-xs text-muted-foreground bg-muted/30 rounded p-2 whitespace-pre-line">
                            {m.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Closings Card */}
            <Card className="flex flex-col">
              <CardHeader className="border-b bg-muted/50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold">Closing Terbaru</CardTitle>
                  <span className="text-sm text-muted-foreground">
                    {filteredClosings.length} closing
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex-1 pt-4">
                {filteredClosings.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-center">
                    <p className="text-muted-foreground">Tidak ada laporan closing</p>
                    <p className="text-xs text-muted-foreground mt-1">Coba sesuaikan filter Anda</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                    {filteredClosings.map((c) => (
                      <div key={c.id} className="border rounded-lg p-4 hover:bg-accent/50 transition-colors space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            {new Date(c.closing_date).toLocaleDateString("id-ID", {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </span>
                          {c.deal_value && (
                            <span className="text-xs font-semibold text-green-600">
                              {Number(c.deal_value).toLocaleString("id-ID", {
                                style: "currency",
                                currency: "IDR",
                                minimumFractionDigits: 0,
                              })}
                            </span>
                          )}
                        </div>
                        <div className="font-medium text-sm">{c.client_name}</div>
                        {c.property_ref && (
                          <div className="text-xs text-muted-foreground">
                            <span className="font-medium">Properti:</span> {c.property_ref}
                          </div>
                        )}
                        {c.client_contact && (
                          <div className="text-xs text-muted-foreground">
                            <span className="font-medium">Kontak:</span> {c.client_contact}
                          </div>
                        )}
                        {c.notes && (
                          <div className="text-xs text-muted-foreground bg-muted/30 rounded p-2 whitespace-pre-line">
                            {c.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
