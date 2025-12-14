"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import { AgentSidebar } from "./agent-sidebar"
import { AgentOverview } from "./agent-overview"
import { AgentPropertyManagement } from "./agent-property-management"
import { AgentSchedule } from "./agent-schedule"
import { AgentReports } from "./agent-reports"
import { useIsMobile } from "@/components/ui/use-mobile"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { MenuIcon, Briefcase, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

type AgentSection = "overview" | "properties" | "schedule" | "reports"

export function AgentDashboard() {
  const [activeSection, setActiveSection] = useState<AgentSection>("overview")
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { data: session, status } = useSession()
  const isMobile = useIsMobile()

  // Listen for custom events from AgentOverview
  useEffect(() => {
    const handleSwitchToProperties = (event: CustomEvent) => {
      setActiveSection('properties')
      setMobileMenuOpen(false) // Close mobile menu if open
    }

    const handleSwitchToSchedule = (event: CustomEvent) => {
      setActiveSection('schedule')
      setMobileMenuOpen(false) // Close mobile menu if open
    }

    window.addEventListener('switchToProperties', handleSwitchToProperties as EventListener)
    window.addEventListener('switchToSchedule', handleSwitchToSchedule as EventListener)
    
    return () => {
      window.removeEventListener('switchToProperties', handleSwitchToProperties as EventListener)
      window.removeEventListener('switchToSchedule', handleSwitchToSchedule as EventListener)
    }
  }, [])

  // Redirect if not authenticated or not agent
  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!session?.user || session.user.role !== "agent") {
    return (
      <div className="flex h-screen items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-2">
              <Briefcase className="h-5 w-5" />
              Akses Ditolak
            </CardTitle>
            <CardDescription>
              Anda tidak memiliki izin untuk mengakses portal agen.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center">
              Silakan hubungi administrator jika Anda yakin ini adalah kesalahan.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const renderContent = () => {
    switch (activeSection) {
      case "overview":
        return <AgentOverview onSectionChange={handleSectionChange} />
      case "properties":
        return <AgentPropertyManagement />
      case "schedule":
        return <AgentSchedule />
      case "reports":
        return <AgentReports />
      default:
        return <AgentOverview onSectionChange={handleSectionChange} />
    }
  }

  const handleSectionChange = (section: AgentSection) => {
    setActiveSection(section)
    if (isMobile) {
      setMobileMenuOpen(false)
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {!isMobile && <AgentSidebar activeSection={activeSection} onSectionChange={handleSectionChange} />}

      {isMobile && (
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="p-0 w-72 sm:w-80">
            <AgentSidebar activeSection={activeSection} onSectionChange={handleSectionChange} />
          </SheetContent>
        </Sheet>
      )}

      <main className="flex-1 overflow-y-auto">
        {isMobile && (
          <div className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-3">
                <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
                      <MenuIcon className="h-5 w-5" />
                      <span className="sr-only">Buka menu</span>
                    </Button>
                  </SheetTrigger>
                </Sheet>
                <div className="flex flex-col">
                  <h1 className="font-semibold text-base leading-none">Portal Agen</h1>
                  <p className="text-xs text-muted-foreground mt-1">
                    {activeSection === "overview" && "Ringkasan Dashboard"}
                    {activeSection === "properties" && "Properti Saya"}
                    {activeSection === "schedule" && "Jadwal & Kalender"}
                    {activeSection === "reports" && "Laporan Agen"}
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="text-xs">
                      {session.user.name?.charAt(0) || session.user.email?.charAt(0) || 'A'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden sm:inline truncate max-w-24">
                    {session.user.name || session.user.email}
                  </span>
                </div>
                <Link href="/">
                  <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Kembali ke Beranda</span>
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}

        <div className={isMobile ? "p-3 sm:p-4" : "p-6"}>{renderContent()}</div>
      </main>
    </div>
  )
}
