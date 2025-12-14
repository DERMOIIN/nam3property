"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { trackPropertyEvent } from "@/lib/property-analytics"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, MapPinIcon, HomeIcon, TrendingUpIcon } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

interface HotSale {
  id: string
  title: string
  housing_name?: string
  description?: string
  original_price: number
  discount_percentage: number
  discounted_price: number
  location: string
  type: string
  image_url?: string
  agent_whatsapp?: string
  start_date: string
  end_date?: string
  is_active: boolean
  display_order: number
}

export function HotSalesSection() {
  const [hotSales, setHotSales] = useState<HotSale[]>([])
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedHotSale, setSelectedHotSale] = useState<HotSale | null>(null)

  useEffect(() => {
    fetchHotSales()
  }, [])

  const fetchHotSales = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from('hot_sales')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .limit(6)

      if (error) throw error
      setHotSales(data || [])
    } catch (error) {
      console.error('Error fetching hot sales:', error)
      setHotSales([])
    } finally {
      setIsLoading(false)
    }
  }

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % hotSales.length)
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + hotSales.length) % hotSales.length)
  }

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const handleOpenDetail = (hotSale: HotSale) => {
    setSelectedHotSale(hotSale)

    if (hotSale.id) {
      trackPropertyEvent({
        propertyId: hotSale.id,
        propertyType: "hot_sale",
        eventType: "view",
        source: "hot_sales_detail",
      })
    }
  }

  const handleWhatsAppFromDetail = (hotSale: HotSale) => {
    if (hotSale.id) {
      trackPropertyEvent({
        propertyId: hotSale.id,
        propertyType: "hot_sale",
        eventType: "whatsapp_click",
        source: "hot_sales_detail",
      })
    }

    if (hotSale.agent_whatsapp) {
      const propertyName = hotSale.housing_name || hotSale.title
      const whatsappUrl = `https://wa.me/${hotSale.agent_whatsapp}?text=Halo, saya tertarik dengan hot sale ${propertyName} di ${hotSale.location}. Bisa minta info lebih lanjut?`
      window.open(whatsappUrl, '_blank')
    } else {
      alert('Nomor WhatsApp agent tidak tersedia untuk properti ini')
    }
  }

  if (isLoading) {
    return (
      <section className="py-16 bg-gradient-to-br from-white via-gray-50 to-primary/10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
              🔥 Koleksi Hot Sales
            </h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              Penawaran terbatas dengan diskon menarik - jangan sampai terlewat!
            </p>
          </div>
          <div className="flex items-center justify-center h-96">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </div>
      </section>
    )
  }

  if (hotSales.length === 0) {
    return (
      <section className="py-16 bg-gradient-to-br from-white via-gray-50 to-primary/10">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
              🔥 Koleksi Hot Sales
            </h2>
            <p className="text-lg text-gray-700 max-w-2xl mx-auto">
              Penawaran terbatas dengan diskon menarik - jangan sampai terlewat!
            </p>
          </div>
          <div className="text-center py-12">
            <TrendingUpIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">Belum ada hot sales tersedia saat ini.</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="py-16 bg-gradient-to-br from-white via-gray-50 to-primary/10">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-primary mb-4">
            🔥 Koleksi Hot Sales
          </h2>
          <p className="text-lg text-gray-700 max-w-2xl mx-auto">
            Penawaran terbatas dengan diskon menarik - jangan sampai terlewat!
          </p>
        </div>

        <div className="relative max-w-6xl mx-auto">
          <div className="overflow-hidden rounded-3xl shadow-2xl border border-primary/20">
            <div 
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {hotSales.map((hotSale) => (
                <div key={hotSale.id} className="w-full flex-shrink-0">
                  <div className="relative h-[320px] sm:h-[420px] md:h-[520px] lg:h-[620px]">
                    {hotSale.image_url ? (
                      <Image
                        src={hotSale.image_url}
                        alt={hotSale.housing_name || hotSale.title}
                        fill
                        sizes="(min-width: 1024px) 960px, 100vw"
                        className="object-cover object-center"
                        priority={currentSlide === 0}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-gray-100 via-white to-primary/20 flex items-center justify-center">
                        <HomeIcon className="h-24 w-24 text-primary" />
                      </div>
                    )}
                    
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                    
                    {/* Hot Sale Badges */}
                    <div className="absolute top-4 left-4 flex flex-col sm:flex-row gap-2 sm:gap-3 z-20">
                      <span className="bg-gradient-to-r from-primary to-primary/90 text-white px-3 py-2 rounded-full text-xs sm:text-sm font-bold shadow-lg animate-pulse border border-primary/30">
                        🔥 HOT SALE
                      </span>
                      <span className="bg-gradient-to-r from-white to-gray-100 text-primary px-3 py-2 rounded-full text-xs sm:text-sm font-bold shadow-lg border border-primary">
                        DISKON {hotSale.discount_percentage}%
                      </span>
                    </div>
                    
                    <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 md:p-8 text-white">
                      <div className="max-w-2xl">
                        <h3 className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold mb-2 sm:mb-3 text-white drop-shadow-lg">
                          {hotSale.housing_name || hotSale.title}
                        </h3>
                        
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 mb-3 sm:mb-4 text-white/90">
                          <div className="flex items-center gap-2 bg-black/30 px-2 sm:px-3 py-1 rounded-full backdrop-blur-sm">
                            <MapPinIcon className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
                            <span className="text-xs sm:text-sm">{hotSale.location}</span>
                          </div>
                          <div className="flex items-center gap-2 bg-black/30 px-2 sm:px-3 py-1 rounded-full backdrop-blur-sm">
                            <HomeIcon className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
                            <span className="capitalize text-xs sm:text-sm">{hotSale.type}</span>
                          </div>
                        </div>
                        
                        {/* Price Section with Discount */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-4 sm:mb-6">
                          <div className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-primary drop-shadow-lg">
                            {formatRupiah(hotSale.discounted_price)}
                          </div>
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <div className="text-base sm:text-lg md:text-xl text-white/80 line-through bg-black/30 px-2 py-1 rounded backdrop-blur-sm">
                              {formatRupiah(hotSale.original_price)}
                            </div>
                            <Badge className="bg-green-500 text-white px-3 py-1 text-xs sm:text-sm font-semibold border border-primary/30 shadow-lg w-fit">
                              💰 Hemat {formatRupiah(hotSale.original_price - hotSale.discounted_price)}
                            </Badge>
                          </div>
                        </div>
                        
                        {hotSale.description && (
                          <p className="text-white/90 mb-4 sm:mb-6 line-clamp-2 drop-shadow text-sm sm:text-base">
                            {hotSale.description}
                          </p>
                        )}
                        
                        <Button 
                          size="lg" 
                          className="bg-white hover:bg-gray-100 text-primary font-semibold px-6 sm:px-8 py-2 sm:py-3 rounded-full shadow-xl border border-white/30 transition-all duration-300 hover:scale-105 text-sm sm:text-base"
                          onClick={() => handleOpenDetail(hotSale)}
                        >
                          Lihat Detail
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Buttons */}
          {hotSales.length > 1 && (
            <>
              <Button
                variant="outline"
                size="icon"
                className="absolute left-2 sm:left-4 top-1/2 transform -translate-y-1/2 bg-white/95 hover:bg-white shadow-xl border-2 border-primary/20 hover:border-primary text-gray-900 hover:text-primary backdrop-blur-sm z-30 h-8 w-8 sm:h-10 sm:w-10"
                onClick={prevSlide}
              >
                <ChevronLeft className="h-3 w-3 sm:h-5 sm:w-5" />
              </Button>
              
              <Button
                variant="outline"
                size="icon"
                className="absolute right-2 sm:right-4 top-1/2 transform -translate-y-1/2 bg-white/95 hover:bg-white shadow-xl border-2 border-primary/20 hover:border-primary text-gray-900 hover:text-primary backdrop-blur-sm z-30 h-8 w-8 sm:h-10 sm:w-10"
                onClick={nextSlide}
              >
                <ChevronRight className="h-3 w-3 sm:h-5 sm:w-5" />
              </Button>
            </>
          )}

          {/* Dots Indicator */}
          {hotSales.length > 1 && (
            <div className="flex justify-center mt-6 sm:mt-8 space-x-2 sm:space-x-3">
              {hotSales.map((_, index) => (
                <button
                  key={index}
                  className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full transition-all duration-300 ${
                    index === currentSlide 
                      ? 'bg-primary shadow-lg scale-125' 
                      : 'bg-white/70 hover:bg-primary/50 border border-primary/20'
                  }`}
                  onClick={() => setCurrentSlide(index)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog
        open={!!selectedHotSale}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedHotSale(null)
          }
        }}
      >
        <DialogContent className="max-w-3xl w-[95vw] p-0 max-h-[90vh] overflow-y-auto">
          {selectedHotSale && (
            <div className="flex flex-col">
              {selectedHotSale.image_url && (
                <div className="w-full bg-black flex items-center justify-center">
                  <div className="relative w-full h-56 sm:h-72 md:h-[380px] lg:h-[420px]">
                    <Image
                      src={selectedHotSale.image_url}
                      alt={selectedHotSale.housing_name || selectedHotSale.title}
                      fill
                      sizes="(min-width: 768px) 640px, 100vw"
                      className="object-contain"
                    />
                  </div>
                </div>
              )}
              <div className="p-6 space-y-4 bg-white">
                <DialogHeader className="p-0">
                  <DialogTitle className="text-xl md:text-2xl font-bold">
                    {selectedHotSale.housing_name || selectedHotSale.title}
                  </DialogTitle>
                </DialogHeader>
                <div className="text-sm text-gray-600 flex items-center gap-2">
                  <MapPinIcon className="h-4 w-4 text-primary" />
                  <span>{selectedHotSale.location}</span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold text-primary">
                    {formatRupiah(selectedHotSale.discounted_price)}
                  </span>
                  <span className="text-sm text-gray-500 line-through">
                    {formatRupiah(selectedHotSale.original_price)}
                  </span>
                  <Badge className="bg-green-500 text-white text-xs">
                    -{selectedHotSale.discount_percentage}%
                  </Badge>
                </div>
                {selectedHotSale.description && (
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {selectedHotSale.description}
                  </p>
                )}
                <div className="pt-4 border-t mt-2 flex flex-col md:flex-row gap-3">
                  <Button
                    className="flex-1 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
                    onClick={() => handleWhatsAppFromDetail(selectedHotSale)}
                  >
                    Hubungi Sekarang 💬
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
