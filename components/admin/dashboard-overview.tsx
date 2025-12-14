"use client"

import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2Icon, TrendingUpIcon, UsersIcon, DollarSignIcon, ArrowRightIcon, UserCheckIcon } from "lucide-react"
import { supabase } from "@/lib/supabase"

type AdminSection = "overview" | "hot-sales" | "featured-properties" | "agents" | "activity"

interface DashboardOverviewProps {
  onSectionChange: (section: AdminSection) => void
}

interface Stats {
  totalProperties: number
  activeHotSales: number
  totalUsers: number
  totalAgents: number
  featuredProperties: number
}

  export function DashboardOverview({ onSectionChange }: DashboardOverviewProps) {
    const [stats, setStats] = useState<Stats>({
      totalProperties: 0,
      activeHotSales: 0,
      totalUsers: 0,
      totalAgents: 0,
      featuredProperties: 0
    })
    const [isLoading, setIsLoading] = useState(true)
    const [recentProperties, setRecentProperties] = useState<any[]>([])
    const [recentHotSales, setRecentHotSales] = useState<any[]>([])

    const fetchStats = async () => {
      try {
        setIsLoading(true)
        
        // Fetch total properties
        const { data: properties, error: propertiesError } = await supabase
          .from('properties')
          .select('id', { count: 'exact' })
        
        // Fetch active hot sales
        const { data: hotSales, error: hotSalesError } = await supabase
          .from('hot_sales')
          .select('id', { count: 'exact' })
          .eq('is_active', true)
        
        // Fetch total users
        const { data: users, error: usersError } = await supabase
          .from('users')
          .select('id', { count: 'exact' })
        
        // Fetch total agents
        const { data: agents, error: agentsError } = await supabase
          .from('users')
          .select('id', { count: 'exact' })
          .eq('role', 'agent')
        
        // Fetch featured properties from the correct table
        const { data: featured, error: featuredError } = await supabase
          .from('featured_properties')
          .select('id', { count: 'exact' })
          .eq('is_active', true)

        if (propertiesError) console.error('Error fetching properties:', propertiesError)
        if (hotSalesError) console.error('Error fetching hot sales:', hotSalesError)
        if (usersError) console.error('Error fetching users:', usersError)
        if (agentsError) console.error('Error fetching agents:', agentsError)
        if (featuredError) console.error('Error fetching featured:', featuredError)

        // Calculate total properties as sum of all property-related items
        const regularPropertiesCount = properties?.length || 0
        const hotSalesCount = hotSales?.length || 0
        const featuredPropertiesCount = featured?.length || 0
        const totalPropertiesCount = regularPropertiesCount + hotSalesCount + featuredPropertiesCount

        setStats({
          totalProperties: totalPropertiesCount,
          activeHotSales: hotSalesCount,
          totalUsers: users?.length || 0,
          totalAgents: agents?.length || 0,
          featuredProperties: featuredPropertiesCount
        })
      } catch (error) {
        console.error('Error fetching dashboard stats:', error)
      } finally {
        setIsLoading(false)
      }
    }

    const fetchRecentProperties = async () => {
      try {
        const { data: properties, error } = await supabase
          .from('properties')
          .select('title, housing_name, status, created_at')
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

    const fetchRecentHotSales = async () => {
      try {
        const { data: hotSales, error } = await supabase
          .from('hot_sales')
          .select('title, discount_percentage, created_at')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(3)

        if (error) {
          console.error('Error fetching recent hot sales:', error)
          return
        }

        setRecentHotSales(hotSales || [])
      } catch (error) {
        console.error('Error fetching recent hot sales:', error)
      }
    }

    useEffect(() => {
      fetchStats()
      fetchRecentProperties()
      fetchRecentHotSales()
    }, [])

    // Add a function to refresh data that can be called externally
    useEffect(() => {
      const handleRefreshDashboard = () => {
        fetchStats()
        fetchRecentProperties()
        fetchRecentHotSales()
      }

      // Listen for custom refresh events
      window.addEventListener('refreshDashboard', handleRefreshDashboard)
      
      // Also refresh when the component becomes visible (user switches back to dashboard)
      const handleVisibilityChange = () => {
        if (!document.hidden) {
          handleRefreshDashboard()
        }
      }
      
      document.addEventListener('visibilitychange', handleVisibilityChange)

      return () => {
        window.removeEventListener('refreshDashboard', handleRefreshDashboard)
        document.removeEventListener('visibilitychange', handleVisibilityChange)
      }
    }, [])

    const statsData = [
      {
        title: "Total Properti",
        value: isLoading ? "..." : stats.totalProperties.toString(),
        description: "Semua daftar gabungan",
        icon: Building2Icon,
        color: "text-blue-600",
      },
      {
        title: "Hot Sales",
        value: isLoading ? "..." : stats.activeHotSales.toString(),
        description: "Promosi aktif",
        icon: TrendingUpIcon,
        color: "text-red-600",
      },
      {
        title: "Properti Unggulan",
        value: isLoading ? "..." : stats.featuredProperties.toString(),
        description: "Sorotan beranda",
        icon: Building2Icon,
        color: "text-green-600",
      },
      {
        title: "Total Agen",
        value: isLoading ? "..." : stats.totalAgents.toString(),
        description: "Anggota tim aktif",
        icon: UserCheckIcon,
        color: "text-purple-600",
      },
    ]
    return (
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Ringkasan Dashboard</h1>
          <p className="text-muted-foreground text-sm sm:text-base">Selamat datang di Panel Admin NAM3 Property</p>
        </div>

        {/* Quick Access Buttons */}
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => onSectionChange("hot-sales")}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <TrendingUpIcon className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base">Hot Sales</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground">Kelola promosi</p>
                  </div>
                </div>
                <ArrowRightIcon className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => onSectionChange("featured-properties")}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Building2Icon className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base">Properti Unggulan</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground">Kelola sorotan</p>
                  </div>
                </div>
                <ArrowRightIcon className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => onSectionChange("agents")}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <UserCheckIcon className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base">Agen</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground">Kelola tim</p>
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
                  <Icon className={cn("h-4 w-4 flex-shrink-0", stat.color)} />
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
              <CardDescription className="text-sm">Penambahan properti terakhir</CardDescription>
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
                          className={cn(
                            "px-2 py-1 rounded-full text-xs flex-shrink-0",
                            property.status === "available" ? "bg-green-100 text-green-700" : 
                            property.status === "pending" ? "bg-yellow-100 text-yellow-700" :
                            "bg-gray-100 text-gray-700",
                          )}
                        >
                          {property.status === "available" ? "Published" : 
                          property.status === "pending" ? "Pending" : 
                          property.status}
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground">Belum ada properti</p>
                    <p className="text-xs text-muted-foreground">Properti akan muncul di sini setelah ditambahkan</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-foreground">Performa Hot Sales</CardTitle>
              <CardDescription>Status promosi saat ini</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentHotSales.length > 0 ? (
                  recentHotSales.map((sale, index) => {
                    const timeAgo = new Date(sale.created_at).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short'
                    })
                    
                    return (
                      <div key={index} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-foreground">{sale.title}</p>
                          <p className="text-xs text-muted-foreground">Ditambahkan {timeAgo}</p>
                        </div>
                        <div className="px-2 py-1 rounded-full text-xs bg-red-100 text-red-700">
                          {sale.discount_percentage}% OFF
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground">Tidak ada hot sales aktif</p>
                    <p className="text-xs text-muted-foreground">Hot sales akan muncul di sini setelah ditambahkan</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }
