"use client"

import { useSession } from "next-auth/react"
import { Building2Icon, HomeIcon, CalendarIcon, FileTextIcon, LogOutIcon, ArrowLeftIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { signOut } from "next-auth/react"
import Image from "next/image"
import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

type AgentSection = "overview" | "properties" | "schedule" | "reports"

interface AgentSidebarProps {
  activeSection: AgentSection
  onSectionChange: (section: AgentSection) => void
}

const navigationItems = [
  { id: "overview" as AgentSection, label: "Dashboard", icon: HomeIcon },
  { id: "properties" as AgentSection, label: "Properti Saya", icon: Building2Icon },
  { id: "schedule" as AgentSection, label: "Jadwal", icon: CalendarIcon },
  { id: "reports" as AgentSection, label: "Laporan", icon: FileTextIcon },
]

export function AgentSidebar({ activeSection, onSectionChange }: AgentSidebarProps) {
  const { data: session } = useSession()

  const handleLogout = async () => {
    try {
      console.log("Logging out from agent sidebar...")
      await signOut({ redirect: false })
      // Manual redirect after signout
      window.location.href = "/"
    } catch (error) {
      console.error("Logout error:", error)
      window.location.href = "/"
    }
  }

  const getUserDisplayName = () => {
    if (session?.user?.name) {
      return session.user.name
    }
    if (session?.user?.email) {
      return session.user.email.split('@')[0] // Get username part before @
    }
    return 'Agen'
  }

  const getUserInitials = () => {
    const name = getUserDisplayName()
    return name.charAt(0).toUpperCase()
  }

  return (
    <div className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col">
      {/* Logo Section with Back Button */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center justify-between gap-3 mb-3">
          <Link href="/">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-sidebar-foreground hover:bg-sidebar-accent"
            >
              <ArrowLeftIcon className="h-4 w-4 mr-1" />
              Kembali ke Beranda
            </Button>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <Image src="/images/nam3-logo.png" alt="NAM3 Property" width={120} height={40} className="h-8 w-auto" />
          <div className="text-xs text-muted-foreground">Portal Agen</div>
        </div>
      </div>

      {/* Agent Profile */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src="/placeholder.svg" alt="Agent" />
            <AvatarFallback>{getUserInitials()}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-medium text-sm">{getUserDisplayName()}</div>
            <div className="text-xs text-muted-foreground">Agen</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon
          return (
            <Button
              key={item.id}
              variant={activeSection === item.id ? "default" : "ghost"}
              className={cn(
                "w-full justify-start gap-3 h-11",
                activeSection === item.id
                  ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
              onClick={() => onSectionChange(item.id)}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Button>
          )
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-sidebar-border">
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 h-11 text-destructive hover:bg-destructive hover:text-destructive-foreground"
          onClick={handleLogout}
        >
          <LogOutIcon className="h-4 w-4" />
          Keluar
        </Button>
      </div>
    </div>
  )
}
