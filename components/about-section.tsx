"use client"

import { Card, CardContent } from "@/components/ui/card"
import { useEffect, useRef, useState } from "react"
import { useTypewriter } from "@/hooks/use-typewriter"

function useAnimatedCounter(end: number, duration = 2000) {
  const [count, setCount] = useState(0)
  const [isVisible, setIsVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !isVisible) {
          setIsVisible(true)
        }
      },
      { threshold: 0.3 },
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [isVisible])

  useEffect(() => {
    if (!isVisible) return

    let startTime: number
    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime
      const progress = Math.min((currentTime - startTime) / duration, 1)

      setCount(Math.floor(progress * end))

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
  }, [isVisible, end, duration])

  return { count, ref }
}

export function AboutSection() {
  const propertiesCounter = useAnimatedCounter(500)
  const yearsCounter = useAnimatedCounter(10)

  const [startTypewriter, setStartTypewriter] = useState(false)
  const textRef = useRef<HTMLDivElement>(null)

  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const images = [
    {
      src: "/real-estate-team.png",
      alt: "Tim NAM3 Property",
    },
    {
      src: "/modern-luxury-real-estate-office-interior.png",
      alt: "Interior Kantor Mewah Modern",
    },
    {
      src: "/luxury-villa-sunset-view.png",
      alt: "Villa Mewah Saat Senja",
    },
  ]

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => (prevIndex + 1) % images.length)
    }, 4000) // Change image every 4 seconds

    return () => clearInterval(interval)
  }, [images.length])

  const aboutText1 =
    "Dengan pengalaman lebih dari satu dekade di industri properti, NAM3 Property telah menjadi nama tepercaya dalam pengembangan dan penjualan properti mewah. Kami berfokus pada properti hunian dan komersial premium yang melampaui ekspektasi."
  const aboutText2 =
    "Komitmen kami terhadap kualitas, perhatian pada detail, dan layanan yang personal memastikan setiap klien menemukan investasi properti yang tepat."

  const { displayText: displayText1, isComplete: isComplete1 } = useTypewriter(startTypewriter ? aboutText1 : "", 30)
  const { displayText: displayText2 } = useTypewriter(isComplete1 ? aboutText2 : "", 30)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStartTypewriter(true)
        }
      },
      { threshold: 0.3 },
    )

    if (textRef.current) {
      observer.observe(textRef.current)
    }

    return () => observer.disconnect()
  }, [])

  return (
    <section id="about" className="py-12 sm:py-16 lg:py-20 bg-muted/30 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 items-center">
          {/* Text Content */}
          <div className="order-2 lg:order-1 animate-in fade-in slide-in-from-left duration-1000" ref={textRef}>
            <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4 sm:mb-6 animate-in fade-in slide-in-from-bottom duration-700 delay-200">
              Tentang <span className="text-primary">NAM3 Property</span>
            </h2>
            <p className="text-base sm:text-lg text-muted-foreground mb-4 sm:mb-6 leading-relaxed min-h-[120px] sm:min-h-[100px]">
              {displayText1}
              {startTypewriter && !isComplete1 && <span className="animate-pulse">|</span>}
            </p>
            <p className="text-base sm:text-lg text-muted-foreground mb-6 sm:mb-8 leading-relaxed min-h-[80px] sm:min-h-[60px]">
              {displayText2}
              {isComplete1 && displayText2.length < aboutText2.length && <span className="animate-pulse">|</span>}
            </p>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 animate-in fade-in slide-in-from-bottom duration-700 delay-500">
              <Card className="group hover:shadow-xl hover:scale-105 transition-all duration-300 hover:border-primary/20">
                <CardContent className="p-4 sm:p-6 text-center" ref={propertiesCounter.ref}>
                  <h3 className="text-2xl sm:text-3xl font-bold text-primary mb-2 group-hover:text-primary/80 transition-colors">
                    1000+
                  </h3>
                  <p className="text-sm sm:text-base text-muted-foreground group-hover:text-foreground transition-colors">
                    Properti Terjual
                  </p>
                </CardContent>
              </Card>
              <Card className="group hover:shadow-xl hover:scale-105 transition-all duration-300 hover:border-primary/20">
                <CardContent className="p-4 sm:p-6 text-center" ref={yearsCounter.ref}>
                  <h3 className="text-2xl sm:text-3xl font-bold text-primary mb-2 group-hover:text-primary/80 transition-colors">
                    5+
                  </h3>
                  <p className="text-sm sm:text-base text-muted-foreground group-hover:text-foreground transition-colors">
                    Tahun Pengalaman
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="relative order-1 lg:order-2 animate-in fade-in slide-in-from-right duration-1000 delay-300">
            <div className="relative overflow-hidden rounded-lg shadow-lg group">
              <div className="relative w-full h-64 sm:h-80 lg:h-96">
                {images.map((image, index) => (
                  <img
                    key={index}
                    src={image.src || "/placeholder.svg"}
                    alt={image.alt}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 group-hover:scale-110 ${
                      index === currentImageIndex
                        ? "opacity-100 translate-x-0"
                        : index < currentImageIndex
                          ? "opacity-0 -translate-x-full"
                          : "opacity-0 translate-x-full"
                    }`}
                  />
                ))}
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                {images.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all duration-300 ${
                      index === currentImageIndex ? "bg-primary scale-125" : "bg-white/50 hover:bg-white/80"
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="absolute -top-4 -right-4 w-20 h-20 bg-primary/10 rounded-full blur-xl animate-pulse"></div>
            <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-accent/10 rounded-full blur-lg animate-pulse delay-1000"></div>
          </div>
        </div>
      </div>
    </section>
  )
}
