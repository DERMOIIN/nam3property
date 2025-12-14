"use client"
import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Building2Icon,
  UsersIcon,
  CalendarIcon,
  PlusIcon,
  PhoneIcon,
  ClockIcon,
  ArrowRightIcon,
  HomeIcon,
  DollarSignIcon,
  EyeIcon,
} from "lucide-react"
import { supabase } from "@/lib/supabase"

type AgentSection = "overview" | "properties" | "schedule"

interface AgentOverviewProps {
  onSectionChange: (section: AgentSection) => void
}

interface AgentStats {
  myProperties: number
  totalViews: number
  activeProperties: number
  pendingProperties: number
}

export function AgentOverview({ onSectionChange }: AgentOverviewProps) {
  const { data: session } = useSession()
  const [stats, setStats] = useState<AgentStats>({
    myProperties: 0,
    totalViews: 0,
    activeProperties: 0,
    pendingProperties: 0
  })
  const [isLoading, setIsLoading] = useState(true)
  const [recentProperties, setRecentProperties] = useState<any[]>([])
  const [upcomingSchedules, setUpcomingSchedules] = useState<any[]>([])

  useEffect(() => {
    if (session?.user?.id) {
      fetchAgentStats()
      fetchRecentProperties()
      fetchUpcomingSchedules()
    }
  }, [session?.user?.id])

  const fetchAgentStats = async () => {
    if (!session?.user?.id) return

    try {
      setIsLoading(true)
      
      // Fetch agent's properties
      const { data: properties, error: propertiesError } = await supabase
        .from('properties')
        .select('*')
        .eq('agent_id', session.user.id)

      if (propertiesError) {
        console.error('Error fetching agent properties:', propertiesError)
        return
      }

      const activeProperties = properties?.filter(p => p.status === 'available').length || 0
      const pendingProperties = properties?.filter(p => p.status === 'pending').length || 0
      
      // Calculate total views (sum of all property views)
      const totalViews = properties?.reduce((sum, property) => sum + (property.views || 0), 0) || 0

      setStats({
        myProperties: properties?.length || 0,
        totalViews,
        activeProperties,
        pendingProperties
      })
    } catch (error) {
      console.error('Error fetching agent stats:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchRecentProperties = async () => {
    if (!session?.user?.id) return

    try {
      const { data: properties, error } = await supabase
        .from('properties')
        .select('title, housing_name, status, created_at')
        .eq('agent_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(3)

      if (error) {
        console.error('Error fetching recent properties:', error)
        return
      }

      setRecentProperties(properties || [])
    } catch (error) {
      console.error('Error fetching recent properties:', error)
    }
  }

  const fetchUpcomingSchedules = async () => {
    if (!session?.user?.id) return

    try {
      const today = new Date()
      const todayString = today.toISOString().split('T')[0]
      
      const { data: schedules, error } = await supabase
        .from('schedules')
        .select('title, description, date, time, type')
        .eq('agent_id', session.user.id)
        .gte('date', todayString)
        .order('date', { ascending: true })
        .order('time', { ascending: true })
        .limit(3)

      if (error) {
        console.error('Error fetching upcoming schedules:', error)
        return
      }

      setUpcomingSchedules(schedules || [])
    } catch (error) {
      console.error('Error fetching upcoming schedules:', error)
    }
  }

  const getUserDisplayName = () => {
    if (session?.user?.name) {
      return session.user.name
    }
    if (session?.user?.email) {
      return session.user.email.split('@')[0] // Get username part before @
    }
    return 'Agent'
  }

  const statsData = [
    {
      title: "Properti Saya",
      value: isLoading ? "..." : stats.myProperties.toString(),
      description: "Total daftar",
      icon: Building2Icon,
      color: "text-blue-600",
    },
    {
      title: "Total Tampilan",
      value: isLoading ? "..." : stats.totalViews.toLocaleString(),
      description: "Tampilan sepanjang waktu",
      icon: EyeIcon,
      color: "text-green-600",
    },
    {
      title: "Properti Aktif",
      value: isLoading ? "..." : stats.activeProperties.toString(),
      description: "Tersedia untuk dijual",
      icon: HomeIcon,
      color: "text-purple-600",
    },
    {
      title: "Properti Tertunda",
      value: isLoading ? "..." : stats.pendingProperties.toString(),
      description: "Dalam proses peninjauan",
      icon: ClockIcon,
      color: "text-orange-600",
    },
  ]

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
          Selamat datang, {getUserDisplayName()}! 👋
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base">
          Kelola properti Anda dengan mudah dan efisien
        </p>
      </div>

      {/* Quick Access Buttons */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2">
        <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => onSectionChange("properties")}>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Building2Icon className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base">Properti Saya</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">Kelola daftar</p>
                </div>
              </div>
              <ArrowRightIcon className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => onSectionChange("schedule")}>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CalendarIcon className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base">Jadwal</h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">Kalender & pengingat</p>
                </div>
              </div>
              <ArrowRightIcon className="h-4 w-4 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
        {statsData.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground truncate">{stat.title}</CardTitle>
                <Icon className={`h-4 w-4 flex-shrink-0 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-lg sm:text-2xl font-bold text-foreground">{stat.value}</div>
                <p className="text-xs text-muted-foreground truncate">{stat.description}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Recent Activity */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-foreground text-base sm:text-lg">Properti Terbaru</CardTitle>
            <p className="text-sm text-muted-foreground">Daftar terbaru Anda</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 sm:space-y-4">
              {recentProperties.length > 0 ? (
                recentProperties.map((property, index) => {
                  const timeAgo = new Date(property.created_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short'
                  })
                  
                  return (
                    <div key={index} className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate">
                          {property.housing_name || property.title}
                        </p>
                        <p className="text-xs text-muted-foreground">{timeAgo}</p>
                      </div>
                      <div
                        className={`px-2 py-1 rounded-full text-xs flex-shrink-0 ${
                          property.status === "available" 
                            ? "bg-green-100 text-green-700" 
                            : property.status === "pending"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {property.status === "available" ? "Active" : 
                         property.status === "pending" ? "Pending" : 
                         property.status}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">Belum ada properti</p>
                  <p className="text-xs text-muted-foreground">Tambahkan properti pertama Anda untuk memulai</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-foreground text-base sm:text-lg">Jadwal Mendatang</CardTitle>
            <p className="text-sm text-muted-foreground">Janji temu dan pengingat berikutnya</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {upcomingSchedules.length > 0 ? (
                upcomingSchedules.map((schedule, index) => {
                  const scheduleDate = new Date(schedule.date)
                  const today = new Date()
                  const tomorrow = new Date(today)
                  tomorrow.setDate(tomorrow.getDate() + 1)
                  
                  let dateDisplay = ""
                  if (scheduleDate.toDateString() === today.toDateString()) {
                    dateDisplay = "Hari Ini"
                  } else if (scheduleDate.toDateString() === tomorrow.toDateString()) {
                    dateDisplay = "Besok"
                  } else {
                    dateDisplay = scheduleDate.toLocaleDateString('id-ID', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short'
                    })
                  }
                  
                  // Format time from 24h to 12h format
                  const timeFormatted = new Date(`2000-01-01T${schedule.time}`).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                  })
                  
                  const getTypeColor = (type: string) => {
                    switch (type) {
                      case 'appointment':
                        return 'bg-blue-100 text-blue-700'
                      case 'reminder':
                        return 'bg-yellow-100 text-yellow-700'
                      case 'note':
                        return 'bg-green-100 text-green-700'
                      default:
                        return 'bg-gray-100 text-gray-700'
                    }
                  }
                  
                  return (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm font-medium text-foreground truncate">{schedule.title}</p>
                          <span className={`px-2 py-1 rounded-full text-xs flex-shrink-0 ${getTypeColor(schedule.type)}`}>
                            {schedule.type}
                          </span>
                        </div>
                        {schedule.description && (
                          <p className="text-xs text-muted-foreground truncate">{schedule.description}</p>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground text-right flex-shrink-0 ml-2">
                        <div>{dateDisplay}</div>
                        <div>{timeFormatted}</div>
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-4">
                  <CalendarIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">Tidak ada jadwal mendatang</p>
                  <p className="text-xs text-muted-foreground">Tambahkan janji temu di tab Jadwal</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Tips */}
      <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
        <CardContent className="pt-4 sm:pt-6">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="flex-shrink-0">
              <div className="flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 bg-blue-100 rounded-full">
                <PlusIcon className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-blue-900 mb-2 text-sm sm:text-base">Tips Cepat</h3>
              <ul className="text-xs sm:text-sm text-blue-800 space-y-1">
                <li>• Tambahkan foto berkualitas tinggi untuk setiap properti</li>
                <li>• Pastikan nomor WhatsApp selalu aktif untuk kontak cepat</li>
                <li>• Gunakan jadwal & reminder untuk mengatur waktu dengan baik</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
