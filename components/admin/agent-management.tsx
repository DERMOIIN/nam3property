"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  MailIcon,
  PhoneIcon,
  MapPinIcon,
} from "lucide-react"

interface Agent {
  id: string
  name: string
  email: string
  phone?: string
  location?: string
  status?: "Active" | "Inactive" | "Suspended"
  role: "agent"
  created_at: string
  updated_at: string
}

interface AgentFormData {
  name: string
  email: string
  password: string
  phone?: string
  location?: string
  status: "Active" | "Inactive" | "Suspended"
}

export function AgentManagement() {
  const router = useRouter()
  const [agents, setAgents] = useState<Agent[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Fetch agents from Supabase
  useEffect(() => {
    fetchAgents()
  }, [])

  const fetchAgents = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('role', 'agent')
        .order('created_at', { ascending: false })

      if (error) throw error

      const formattedAgents = (data || []).map(user => ({
        ...user,
        status: (user.status || 'Active') as "Active" | "Inactive" | "Suspended",
        role: 'agent' as const
      }))

      setAgents(formattedAgents)
    } catch (error) {
      console.error('Error fetching agents:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredAgents = agents.filter((agent) => {
    const matchesSearch =
      agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      agent.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (agent.location && agent.location.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesStatus = statusFilter === "all" || agent.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleViewPerformance = (agent: Agent) => {
    router.push(`/admin/agents/${agent.id}/performance`)
  }

  const handleDeleteAgent = async (agentId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus agen ini? Tindakan ini tidak dapat dibatalkan.")) {
      return
    }

    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', agentId)

      if (error) throw error

      fetchAgents()
    } catch (error) {
      console.error('Error deleting agent:', error)
      alert('Gagal menghapus agen. Silakan coba lagi.')
    }
  }

  const handleAddAgent = async (agentData: AgentFormData) => {
    try {
      // Use raw SQL to bypass schema cache issues
      const { data, error } = await supabase.rpc('create_agent', {
        p_name: agentData.name,
        p_email: agentData.email,
        p_password: agentData.password,
        p_phone: agentData.phone || null,
        p_location: agentData.location || null,
        p_status: agentData.status || 'Active'
      })

      if (error) throw error

      setIsAddDialogOpen(false)
      fetchAgents()
    } catch (error: any) {
      console.error('Error adding agent:', error)
      alert(error.message || 'Gagal menambahkan agen. Silakan coba lagi.')
    }
  }

  const handleUpdateAgent = async (agentData: AgentFormData) => {
    if (!selectedAgent) return

    try {
      // Use raw SQL to bypass schema cache issues
      const { data, error } = await supabase.rpc('update_agent', {
        p_id: selectedAgent.id,
        p_name: agentData.name,
        p_email: agentData.email,
        p_phone: agentData.phone || null,
        p_location: agentData.location || null,
        p_status: agentData.status
      })

      if (error) throw error

      setIsEditDialogOpen(false)
      setSelectedAgent(null)
      fetchAgents()
    } catch (error: any) {
      console.error('Error updating agent:', error)
      alert(error.message || 'Gagal memperbarui agen. Silakan coba lagi.')
    }
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "Active":
        return "bg-green-100 text-green-800"
      case "Inactive":
        return "bg-gray-100 text-gray-800"
      case "Suspended":
        return "bg-red-100 text-red-800"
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
          <h1 className="text-3xl font-bold">Kelola Agen</h1>
          <p className="text-muted-foreground">Kelola agen properti Anda</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <PlusIcon className="h-4 w-4" />
              Tambah Agen Baru
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Tambah Agen Baru</DialogTitle>
            </DialogHeader>
            <AgentForm onSubmit={handleAddAgent} onClose={() => setIsAddDialogOpen(false)} />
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
                  placeholder="Cari agen berdasarkan nama, email, atau lokasi..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter berdasarkan status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Status</SelectItem>
                <SelectItem value="Active">Aktif</SelectItem>
                <SelectItem value="Inactive">Tidak Aktif</SelectItem>
                <SelectItem value="Suspended">Ditangguhkan</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Agents Grid */}
      {filteredAgents.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground">Tidak ada agen ditemukan. Tambahkan agen pertama Anda untuk memulai.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAgents.map((agent) => (
            <Card key={agent.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src="" alt={agent.name} />
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        {agent.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{agent.name}</CardTitle>
                      <Badge className={getStatusColor(agent.status)}>
                        {agent.status === 'Active' ? 'Aktif' : agent.status === 'Inactive' ? 'Tidak Aktif' : agent.status === 'Suspended' ? 'Ditangguhkan' : 'Aktif'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <MailIcon className="h-4 w-4" />
                    {agent.email}
                  </div>
                  {agent.phone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <PhoneIcon className="h-4 w-4" />
                      {agent.phone}
                    </div>
                  )}
                  {agent.location && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <MapPinIcon className="h-4 w-4" />
                      {agent.location}
                    </div>
                  )}
                </div>

                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleViewPerformance(agent)}
                  >
                    Lihat Performa
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedAgent(agent)
                      setIsEditDialogOpen(true)
                    }}
                  >
                    <EditIcon className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteAgent(agent.id)}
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

      {/* Edit Agent Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Agen</DialogTitle>
          </DialogHeader>
          {selectedAgent && (
            <AgentForm
              agent={selectedAgent}
              onSubmit={handleUpdateAgent}
              onClose={() => {
                setIsEditDialogOpen(false)
                setSelectedAgent(null)
              }}
            />
          )}
        </DialogContent>
      </Dialog>

    </div>
  )
}

function AgentForm({
  agent,
  onSubmit,
  onClose,
}: {
  agent?: Agent
  onSubmit: (data: AgentFormData) => void
  onClose: () => void
}) {
  const [formData, setFormData] = useState<AgentFormData>({
    name: agent?.name || "",
    email: agent?.email || "",
    password: "", // Password only required for new agents
    phone: agent?.phone || "",
    location: agent?.location || "",
    status: agent?.status || "Active",
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name">Nama Lengkap *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Masukkan nama lengkap"
            required
          />
        </div>
        <div>
          <Label htmlFor="email">Alamat Email *</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="Masukkan email"
            required
          />
        </div>
      </div>

      {!agent && (
        <div>
          <Label htmlFor="password">Kata Sandi *</Label>
          <Input
            id="password"
            type="password"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            placeholder="Masukkan kata sandi untuk login agen"
            required
            minLength={8}
          />
          <p className="text-xs text-muted-foreground mt-1">
            Minimal 8 karakter. Agen akan menggunakan ini untuk masuk.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="phone">Nomor Telepon</Label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="Masukkan nomor telepon"
          />
        </div>
        <div>
          <Label htmlFor="location">Lokasi</Label>
          <Input
            id="location"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="Masukkan lokasi"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="status">Status</Label>
        <Select
          value={formData.status}
          onValueChange={(value: "Active" | "Inactive" | "Suspended") =>
            setFormData({ ...formData, status: value })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Active">Aktif</SelectItem>
            <SelectItem value="Inactive">Tidak Aktif</SelectItem>
            <SelectItem value="Suspended">Ditangguhkan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit">{agent ? "Perbarui Agen" : "Tambah Agen"}</Button>
      </div>
    </form>
  )
}
