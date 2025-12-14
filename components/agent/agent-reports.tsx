"use client"

import { useState, type FormEvent } from "react"
import { useSession } from "next-auth/react"
import { supabase } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function AgentReports() {
  const { data: session } = useSession()
  const { toast } = useToast()
  const [isSubmittingMeeting, setIsSubmittingMeeting] = useState(false)
  const [isSubmittingClosing, setIsSubmittingClosing] = useState(false)
  const [dealValueRaw, setDealValueRaw] = useState("")
  const [commissionRaw, setCommissionRaw] = useState("")

  const formatRupiah = (value: string) => {
    if (!value) return ""
    const number = Number(value)
    if (Number.isNaN(number)) return ""
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(number)
  }

  const handleSubmitMeeting = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!session?.user?.id) {
      toast({
        title: "Gagal menyimpan laporan",
        description: "Session agent tidak ditemukan. Silakan login ulang.",
        variant: "destructive",
      })
      return
    }

    setIsSubmittingMeeting(true)

    const formElement = event.currentTarget
    const formData = new FormData(formElement)
    const payload = {
      agent_id: session.user.id,
      meeting_date: formData.get("meetingDate"),
      client_name: formData.get("clientName"),
      client_contact: formData.get("clientContact") || null,
      property_ref: formData.get("propertyRef") || null,
      meeting_type: formData.get("meetingType"),
      result: formData.get("result"),
      notes: formData.get("notes") || null,
    }

    try {
      const { error } = await supabase.from("agent_meetings").insert(payload)

      if (error) {
        console.error("Error inserting agent_meetings:", error)
        toast({
          title: "Gagal menyimpan laporan meeting",
          description: "Terjadi kesalahan saat menyimpan ke server.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Laporan meeting tersimpan",
          description: "Data meeting berhasil disimpan dan dapat ditinjau admin.",
        })
        formElement.reset()
      }
    } catch (err) {
      console.error("Unexpected error inserting agent_meetings:", err)
      toast({
        title: "Gagal menyimpan laporan meeting",
        description: "Terjadi error tak terduga. Coba lagi beberapa saat.",
        variant: "destructive",
      })
    } finally {
      setIsSubmittingMeeting(false)
    }
  }

  const handleSubmitClosing = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!session?.user?.id) {
      toast({
        title: "Gagal menyimpan laporan",
        description: "Session agent tidak ditemukan. Silakan login ulang.",
        variant: "destructive",
      })
      return
    }

    setIsSubmittingClosing(true)

    const formElement = event.currentTarget
    const formData = new FormData(formElement)
    const payload = {
      agent_id: session.user.id,
      closing_date: formData.get("closingDate"),
      client_name: formData.get("closingClientName"),
      client_contact: formData.get("closingClientContact") || null,
      property_ref: formData.get("closingPropertyRef"),
      deal_value: dealValueRaw ? Number(dealValueRaw) : null,
      commission: commissionRaw ? Number(commissionRaw) : null,
      notes: formData.get("closingNotes") || null,
    }

    try {
      const { error } = await supabase.from("agent_closings").insert(payload)

      if (error) {
        console.error("Error inserting agent_closings:", error)
        toast({
          title: "Gagal menyimpan laporan closing",
          description: "Terjadi kesalahan saat menyimpan ke server.",
          variant: "destructive",
        })
      } else {
        toast({
          title: "Laporan closing tersimpan",
          description: "Data closing berhasil disimpan dan dapat ditinjau admin.",
        })
        formElement.reset()
        setDealValueRaw("")
        setCommissionRaw("")
      }
    } catch (err) {
      console.error("Unexpected error inserting agent_closings:", err)
      toast({
        title: "Gagal menyimpan laporan closing",
        description: "Terjadi error tak terduga. Coba lagi beberapa saat.",
        variant: "destructive",
      })
    } finally {
      setIsSubmittingClosing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Laporan Aktivitas Agent</h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Catat hasil meeting dengan client dan laporan closing transaksi untuk membantu admin menilai kinerja Anda.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Laporan Meeting dengan Client</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmitMeeting}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="meetingDate">Tanggal Meeting</Label>
                  <Input id="meetingDate" name="meetingDate" type="date" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="meetingType">Tipe Meeting</Label>
                  <Select name="meetingType" defaultValue="offline">
                    <SelectTrigger id="meetingType">
                      <SelectValue placeholder="Pilih tipe" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="offline">Offline / Tatap Muka</SelectItem>
                      <SelectItem value="online">Online (Zoom/Video)</SelectItem>
                      <SelectItem value="phone">Telepon</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="clientName">Nama Client</Label>
                  <Input id="clientName" name="clientName" placeholder="Nama lengkap client" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="clientContact">Kontak Client (opsional)</Label>
                  <Input id="clientContact" name="clientContact" placeholder="No. WA / Telp" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="propertyRef">Properti yang dibahas (opsional)</Label>
                <Input
                  id="propertyRef"
                  name="propertyRef"
                  placeholder="Nama / kode properti jika ada"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="result">Hasil Meeting</Label>
                <Select name="result" defaultValue="follow_up">
                  <SelectTrigger id="result">
                    <SelectValue placeholder="Pilih hasil" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="follow_up">Butuh Follow Up</SelectItem>
                    <SelectItem value="interested">Client Tertarik</SelectItem>
                    <SelectItem value="not_interested">Client Tidak Tertarik</SelectItem>
                    <SelectItem value="closing_potential">Potensi Closing Tinggi</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes">Catatan Meeting</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  placeholder="Ringkasan pembahasan, kebutuhan client, dan next step..."
                  rows={4}
                />
              </div>

              <div className="pt-2">
                <Button type="submit" className="w-full sm:w-auto" disabled={isSubmittingMeeting}>
                  {isSubmittingMeeting ? "Menyimpan..." : "Simpan Laporan Meeting"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">Laporan Closing Transaksi</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmitClosing}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="closingDate">Tanggal Closing</Label>
                  <Input id="closingDate" name="closingDate" type="date" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="closingClientName">Nama Client</Label>
                  <Input
                    id="closingClientName"
                    name="closingClientName"
                    placeholder="Nama lengkap client"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="closingClientContact">Kontak Client (opsional)</Label>
                <Input
                  id="closingClientContact"
                  name="closingClientContact"
                  placeholder="No. WA / Telp client"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="closingPropertyRef">Properti yang di-Closing</Label>
                <Input
                  id="closingPropertyRef"
                  name="closingPropertyRef"
                  placeholder="Nama / kode properti"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="dealValue">Nilai Transaksi (IDR)</Label>
                  <Input
                    id="dealValue"
                    name="dealValue"
                    type="number"
                    min="0"
                    placeholder="Contoh: 750000000"
                    value={dealValueRaw}
                    onChange={(e) => setDealValueRaw(e.target.value)}
                  />
                  {dealValueRaw && (
                    <p className="text-[11px] text-muted-foreground">
                      Perkiraan: {formatRupiah(dealValueRaw)}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="commission">Komisi Agent (opsional)</Label>
                  <Input
                    id="commission"
                    name="commission"
                    type="number"
                    min="0"
                    placeholder="Contoh: 15000000"
                    value={commissionRaw}
                    onChange={(e) => setCommissionRaw(e.target.value)}
                  />
                  {commissionRaw && (
                    <p className="text-[11px] text-muted-foreground">
                      Perkiraan: {formatRupiah(commissionRaw)}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="closingNotes">Catatan Closing</Label>
                <Textarea
                  id="closingNotes"
                  name="closingNotes"
                  placeholder="Detail tambahan terkait closing, cara bayar, dan info penting lain..."
                  rows={4}
                />
              </div>

              <div className="pt-2">
                <Button type="submit" className="w-full sm:w-auto" disabled={isSubmittingClosing}>
                  {isSubmittingClosing ? "Menyimpan..." : "Simpan Laporan Closing"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
