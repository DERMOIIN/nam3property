"use client"

import {
  Building2Icon,
  HomeIcon,
  TrendingUpIcon,
  FileTextIcon,
  UsersIcon,
  SettingsIcon,
  LogOutIcon,
  UserCheckIcon,
  ArrowLeftIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import Link from "next/link"

type AdminSection = "overview" | "hot-sales" | "featured-properties" | "agents" | "activity"

interface AdminSidebarProps {
  activeSection: AdminSection
  onSectionChange: (section: AdminSection) => void
}

const navigationItems = [
  { id: "overview" as AdminSection, label: "Dashboard", icon: HomeIcon },
  { id: "hot-sales" as AdminSection, label: "Hot Sales", icon: TrendingUpIcon },
  { id: "featured-properties" as AdminSection, label: "Properti Unggulan", icon: Building2Icon },
  { id: "activity" as AdminSection, label: "Aktivitas Properti", icon: FileTextIcon },
  { id: "agents" as AdminSection, label: "Agen", icon: UserCheckIcon },
]

export function AdminSidebar({ activeSection, onSectionChange }: AdminSidebarProps) {
  const handleLogout = async () => {
    try {
      console.log("Logging out from admin sidebar...")
      await signOut({ redirect: false })
      // Manual redirect after signout
      window.location.href = "/"
    } catch (error) {
      console.error("Logout error:", error)
      window.location.href = "/"
    }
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
          <div className="text-xs text-muted-foreground">Admin</div>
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
