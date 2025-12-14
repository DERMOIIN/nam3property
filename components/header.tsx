"use client"

import { useState, useEffect } from "react"
import { useSession, signIn, signOut } from "next-auth/react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import Image from "next/image"
import Link from "next/link"
import { User, LogOut, Settings, Shield, Briefcase } from "lucide-react"

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { data: session, status } = useSession()

  // Debug logging
  console.log("Header session status:", status)
  console.log("Header session user:", session?.user)
  console.log("Header session exists:", !!session)

  // Force re-render when session changes
  useEffect(() => {
    console.log("Session changed:", session?.user)
  }, [session])

  const handleSignIn = () => {
    signIn()
  }

  const handleSignOut = async () => {
    try {
      // Use signOut without callbackUrl to avoid middleware conflicts
      await signOut()
      // Manual redirect after signout
      setTimeout(() => {
        window.location.href = "/"
      }, 100)
    } catch (error) {
      console.error("Sign out error:", error)
      // Fallback: redirect to home page
      window.location.href = "/"
    }
  }

  const handleProfileClick = () => {
    if (session?.user) {
      const dashboardUrl = session.user.role === "admin" ? "/admin" : "/agent"
      window.location.href = dashboardUrl
    }
  }

  const getUserInitials = (name?: string | null) => {
    if (!name) return "U"
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Shield className="h-4 w-4" />
      case "agent":
        return <Briefcase className="h-4 w-4" />
      default:
        return <User className="h-4 w-4" />
    }
  }

  return (
    <header className="bg-white shadow-md border-b border-border/10 sticky top-0 z-50 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/">
              <Image
                src="/images/nam3-logo.png"
                alt="NAM3 Property"
                width={200}
                height={66}
                className="h-14 sm:h-16 w-auto hover:scale-105 transition-transform duration-200"
              />
            </Link>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex space-x-8">
            <Link
              href="/"
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-sm relative group"
            >
              Beranda
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-200 group-hover:w-full"></span>
            </Link>
            <Link
              href="/#about"
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-sm relative group"
            >
              Tentang Kami
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-200 group-hover:w-full"></span>
            </Link>
            <Link
              href="/properties"
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-sm relative group"
            >
              Properti
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-200 group-hover:w-full"></span>
            </Link>
            <Link
              href="/#contact"
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-sm relative group"
            >
              Kontak
              <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-200 group-hover:w-full"></span>
            </Link>
          </nav>

          {/* Authentication Section */}
          <div className="flex items-center space-x-4">
            {status === "loading" ? (
              <div className="h-8 w-8 animate-pulse bg-gray-200 rounded-full"></div>
            ) : session?.user ? (
              <Link 
                href={session.user.role === "admin" ? "/admin" : "/agent"}
                className="relative"
              >
                <Avatar className="h-10 w-10 cursor-pointer hover:opacity-80 transition-opacity">
                  <AvatarImage src="" alt={session.user.name || ""} />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {getUserInitials(session.user.name)}
                  </AvatarFallback>
                </Avatar>
              </Link>
            ) : (
              <Button onClick={handleSignIn} variant="default">
                Masuk
              </Button>
            )}

            {/* Mobile menu button */}
            <div className="md:hidden">
              <Button
                variant="ghost"
                size="sm"
                className="hover:bg-primary/10 transition-colors duration-200"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              </Button>
            </div>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border/10 py-4">
            <nav className="flex flex-col space-y-4">
              <Link
                href="/"
                className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-base px-2 py-1"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Beranda
              </Link>
              <Link
                href="/#about"
                className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-base px-2 py-1"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Tentang Kami
              </Link>
              <Link
                href="/properties"
                className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-base px-2 py-1"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Properti
              </Link>
              <Link
                href="/#contact"
                className="text-foreground hover:text-primary transition-colors duration-200 font-medium text-base px-2 py-1"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Kontak
              </Link>
              {!session?.user && (
                <Button onClick={handleSignIn} variant="default" className="w-full">
                  Masuk
                </Button>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
