"use client"
import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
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
  CalendarIcon,
  ClockIcon,
  PlusIcon,
  EditIcon,
  TrashIcon,
  StickyNoteIcon,
} from "lucide-react"

interface Schedule {
  id: string
  agent_id: string
  title: string
  description?: string
  date: string
  time: string
  type: "appointment" | "reminder" | "note"
  created_at: string
  updated_at: string
}

interface ScheduleFormData {
  title: string
  description?: string
  date: string
  time: string
  type: "appointment" | "reminder" | "note"
}

export function AgentSchedule() {
  const { data: session } = useSession()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null)
  const [formData, setFormData] = useState<ScheduleFormData>({
    title: "",
    description: "",
    date: "",
    time: "",
    type: "reminder"
  })

  useEffect(() => {
    if (session?.user) {
      fetchSchedules()
    }
  }, [session])

  const fetchSchedules = async () => {
    if (!session?.user) return

    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('schedules')
        .select('*')
        .eq('agent_id', session.user.id)
        .order('date', { ascending: true })
        .order('time', { ascending: true })

      if (error) throw error

      setSchedules(data || [])
    } catch (error) {
      console.error('Error fetching schedules:', error)
      alert('Gagal memuat jadwal. Silakan coba lagi.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddSchedule = async () => {
    if (!formData.title || !formData.date || !formData.time) {
      alert("Mohon isi semua field yang wajib")
      return
    }

    if (!session?.user) {
      alert('Anda harus login untuk menambah jadwal')
      return
    }

    try {
      const { error } = await supabase
        .from('schedules')
        .insert([{
          agent_id: session.user.id,
          title: formData.title,
          description: formData.description,
          date: formData.date,
          time: formData.time,
          type: formData.type,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])

      if (error) throw error

      setIsAddDialogOpen(false)
      resetForm()
      fetchSchedules()
      alert('Jadwal berhasil ditambahkan!')
    } catch (error: any) {
      console.error('Error adding schedule:', error)
      alert(`Gagal menambah jadwal: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const handleUpdateSchedule = async () => {
    if (!selectedSchedule || !formData.title || !formData.date || !formData.time) {
      alert("Mohon isi semua field yang wajib")
      return
    }

    try {
      const { error } = await supabase
        .from('schedules')
        .update({
          title: formData.title,
          description: formData.description,
          date: formData.date,
          time: formData.time,
          type: formData.type,
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedSchedule.id)

      if (error) throw error

      setIsEditDialogOpen(false)
      setSelectedSchedule(null)
      resetForm()
      fetchSchedules()
      alert('Jadwal berhasil diupdate!')
    } catch (error: any) {
      console.error('Error updating schedule:', error)
      alert(`Gagal mengupdate jadwal: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const handleDeleteSchedule = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus jadwal ini? Tindakan ini tidak dapat dibatalkan.")) {
      return
    }

    try {
      console.log('Attempting to delete schedule with ID:', id)
      const { error } = await supabase
        .from('schedules')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Supabase delete error:', error)
        throw error
      }

      console.log('Schedule deleted successfully')
      fetchSchedules()
      alert('Jadwal berhasil dihapus!')
    } catch (error: any) {
      console.error('Error deleting schedule:', error)
      alert(`Gagal menghapus jadwal: ${error.message || 'Silakan coba lagi.'}`)
    }
  }

  const handleEditClick = (schedule: Schedule) => {
    setSelectedSchedule(schedule)
    setFormData({
      title: schedule.title,
      description: schedule.description || "",
      date: schedule.date,
      time: schedule.time,
      type: schedule.type
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      date: "",
      time: "",
      type: "reminder"
    })
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case "appointment":
        return "bg-blue-100 text-blue-800"
      case "reminder":
        return "bg-yellow-100 text-yellow-800"
      case "note":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "appointment":
        return <CalendarIcon className="h-4 w-4" />
      case "reminder":
        return <ClockIcon className="h-4 w-4" />
      case "note":
        return <StickyNoteIcon className="h-4 w-4" />
      default:
        return <CalendarIcon className="h-4 w-4" />
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "appointment":
        return "Janji Temu"
      case "reminder":
        return "Reminder"
      case "note":
        return "Catatan"
      default:
        return type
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Jadwal & Reminder</h1>
          <p className="text-muted-foreground">Kelola jadwal, reminder, dan catatan Anda</p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <PlusIcon className="h-4 w-4" />
              Tambah Baru
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Tambah Jadwal/Reminder</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Judul *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  placeholder="e.g., Property Viewing"
                />
              </div>
              
              <div>
                <Label htmlFor="description">Deskripsi</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  placeholder="Detail tambahan..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Tanggal *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                  />
                </div>
                <div>
                  <Label htmlFor="time">Waktu *</Label>
                  <Input
                    id="time"
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({...formData, time: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="type">Tipe</Label>
                <Select value={formData.type} onValueChange={(value: "appointment" | "reminder" | "note") => setFormData({...formData, type: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih tipe" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="appointment">Janji Temu</SelectItem>
                    <SelectItem value="reminder">Reminder</SelectItem>
                    <SelectItem value="note">Catatan</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => {
                  setIsAddDialogOpen(false)
                  resetForm()
                }}>
                  Batal
                </Button>
                <Button onClick={handleAddSchedule}>
                  Simpan
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Jadwal/Reminder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Judul *</Label>
              <Input
                id="edit-title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="e.g., Property Viewing"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-description">Deskripsi</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                placeholder="Detail tambahan..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-date">Tanggal *</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="edit-time">Waktu *</Label>
                <Input
                  id="edit-time"
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({...formData, time: e.target.value})}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-type">Tipe</Label>
              <Select value={formData.type} onValueChange={(value: "appointment" | "reminder" | "note") => setFormData({...formData, type: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih tipe" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="appointment">Janji Temu</SelectItem>
                  <SelectItem value="reminder">Reminder</SelectItem>
                  <SelectItem value="note">Catatan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => {
                setIsEditDialogOpen(false)
                setSelectedSchedule(null)
                resetForm()
              }}>
                Batal
              </Button>
              <Button onClick={handleUpdateSchedule}>
                Update
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Schedules List */}
      <div className="space-y-4">
        {schedules.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <CalendarIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Belum ada jadwal atau reminder. Tambahkan yang pertama!</p>
            </CardContent>
          </Card>
        ) : (
          schedules.map((schedule) => (
            <Card key={schedule.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="flex items-center justify-center w-10 h-10 bg-muted rounded-full">
                      {getTypeIcon(schedule.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">{schedule.title}</h3>
                        <Badge className={getTypeColor(schedule.type)}>
                          {getTypeLabel(schedule.type)}
                        </Badge>
                      </div>
                      {schedule.description && (
                        <p className="text-sm text-muted-foreground mb-3">
                          {schedule.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <CalendarIcon className="h-4 w-4" />
                          {formatDate(schedule.date)}
                        </div>
                        <div className="flex items-center gap-1">
                          <ClockIcon className="h-4 w-4" />
                          {schedule.time}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditClick(schedule)}
                      title="Edit jadwal"
                    >
                      <EditIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteSchedule(schedule.id)}
                      className="text-destructive hover:text-destructive"
                      title="Hapus jadwal"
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
