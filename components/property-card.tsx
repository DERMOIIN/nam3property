import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { trackPropertyEvent } from "@/lib/property-analytics"
import { MapPin, Bed, Bath, Home, Car, Heart, Share2 } from "lucide-react"
import Image from "next/image"

interface PropertyCardProps {
  image: string
  name: string
  price: string
  originalPrice?: string
  location: string
  imageQuery: string
  whatsappNumber?: string
  isHotSale?: boolean
  index?: number
  propertyId?: string
  propertyType?: "regular" | "hot_sale" | "priority" | "featured"
  source?: string
}

export function PropertyCard({ 
  image, 
  name, 
  price, 
  originalPrice,
  location, 
  imageQuery, 
  whatsappNumber,
  isHotSale,
  index = 0,
  propertyId,
  propertyType = "regular",
  source = "home_properties_section",
}: PropertyCardProps) {
  // Mock additional data to match properties page design
  const mockData = {
    bedrooms: Math.floor(Math.random() * 4) + 2, // 2-5 bedrooms
    bathrooms: Math.floor(Math.random() * 3) + 2, // 2-4 bathrooms
    area: Math.floor(Math.random() * 300) + 100, // 100-400 m²
    parking: Math.floor(Math.random() * 3) + 1, // 1-3 parking
    features: ["Swimming Pool", "Garden", "Security", "Gym"],
    status: "available" as const,
  }

  const handleWhatsAppContact = () => {
    if (propertyId) {
      trackPropertyEvent({
        propertyId,
        propertyType: isHotSale ? "hot_sale" : propertyType,
        eventType: "whatsapp_click",
        source,
      })
    }

    if (whatsappNumber) {
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=Halo, saya tertarik dengan properti ${name} di ${location}. Bisa minta info lebih lanjut?`
      window.open(whatsappUrl, '_blank')
    } else {
      alert('Nomor WhatsApp agent tidak tersedia untuk properti ini')
    }
  }

  return (
    <Card
      className="group overflow-hidden bg-white border-2 border-primary/10 hover:border-primary/30 shadow-lg hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 animate-fade-in-up rounded-2xl h-full flex flex-col"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      <div className="relative h-64 sm:h-72 overflow-hidden">
        <Image
          src={`/abstract-geometric-shapes.png?height=288&width=400&query=${imageQuery}`}
          alt={name}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-110"
        />
        
        {/* Status Badge */}
        <div className="absolute top-4 right-4 z-10">
          <Badge className="bg-gradient-to-r from-primary to-primary/90 text-white font-semibold px-3 py-2 shadow-lg border border-primary/30">
            {mockData.status.toUpperCase()}
          </Badge>
        </div>

        {/* Hot Sale Badge */}
        {isHotSale && (
          <div className="absolute top-4 left-4 z-10">
            <Badge className="bg-gradient-to-r from-red-500 to-red-600 text-white font-bold px-3 py-2 shadow-lg animate-pulse">
              🔥 HOT SALE
            </Badge>
          </div>
        )}
        
        {/* Action Buttons */}
        <div className="absolute bottom-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <Button size="sm" variant="secondary" className="bg-white/95 hover:bg-white shadow-xl border border-primary/20 hover:border-primary/40 text-gray-700 hover:text-primary">
            <Heart className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="secondary" className="bg-white/95 hover:bg-white shadow-xl border border-primary/20 hover:border-primary/40 text-gray-700 hover:text-primary">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
        
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Premium Corner Accent */}
        <div className="absolute top-0 left-0 w-0 h-0 border-r-[50px] border-r-transparent border-t-[50px] border-t-primary/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      </div>

      <CardContent className="p-6 sm:p-8 flex-1 flex flex-col bg-white">
        <div className="flex-1">
          <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors duration-300 min-h-[3.5rem] flex items-center">
            {name}
          </h3>
          
          <div className="flex items-center gap-2 mb-4">
            <div className="flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-full">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="text-gray-700 text-sm sm:text-base font-medium">{location}</span>
            </div>
          </div>

          {/* Price Section */}
          <div className="flex items-baseline gap-3 mb-6 min-h-[3rem]">
            <span className={`text-2xl sm:text-3xl font-bold ${
              isHotSale 
                ? 'text-red-600' 
                : 'bg-gradient-to-r from-gray-900 to-primary bg-clip-text text-transparent'
            }`}>
              {price}
            </span>
            {isHotSale && originalPrice && (
              <div className="flex flex-col">
                <span className="text-lg text-gray-500 line-through">
                  {originalPrice}
                </span>
                <Badge variant="destructive" className="text-xs mt-1">
                  DISKON
                </Badge>
              </div>
            )}
          </div>

          {/* Property Details Grid */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-gray-50 to-primary/5 rounded-xl border border-primary/10 h-16">
              <Bed className="h-5 w-5 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-lg font-bold text-gray-900 block leading-tight">{mockData.bedrooms}</span>
                <p className="text-xs text-gray-600 leading-tight">Kamar Tidur</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-gray-50 to-primary/5 rounded-xl border border-primary/10 h-16">
              <Bath className="h-5 w-5 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-lg font-bold text-gray-900 block leading-tight">{mockData.bathrooms}</span>
                <p className="text-xs text-gray-600 leading-tight">Kamar Mandi</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-gray-50 to-primary/5 rounded-xl border border-primary/10 h-16">
              <Home className="h-5 w-5 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-lg font-bold text-gray-900 block leading-tight">{mockData.area}</span>
                <p className="text-xs text-gray-600 leading-tight">m²</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 bg-gradient-to-br from-gray-50 to-primary/5 rounded-xl border border-primary/10 h-16">
              <Car className="h-5 w-5 text-primary flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <span className="text-lg font-bold text-gray-900 block leading-tight">{mockData.parking}</span>
                <p className="text-xs text-gray-600 leading-tight">Parkir</p>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="flex flex-wrap gap-2 mb-6 min-h-[2.5rem] items-start">
            {mockData.features.slice(0, 2).map((feature, index) => (
              <Badge
                key={index}
                variant="outline"
                className="text-xs px-3 py-1 border-primary/30 text-primary hover:bg-primary hover:text-white transition-colors duration-300 bg-white"
              >
                {feature}
              </Badge>
            ))}
            {mockData.features.length > 2 && (
              <Badge
                variant="outline"
                className="text-xs px-3 py-1 border-primary/30 text-primary hover:bg-primary hover:text-white transition-colors duration-300 bg-white"
              >
                +{mockData.features.length - 2} lainnya
              </Badge>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-auto h-12">
          <Button className="flex-1 bg-gradient-to-r from-gray-900 to-black hover:from-black hover:to-gray-800 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 text-sm border border-primary/20 h-full">
            Lihat Detail
          </Button>
          <Button
            variant="outline"
            className="flex-1 border-2 border-primary text-primary hover:bg-primary hover:text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 text-sm bg-white h-full"
            onClick={handleWhatsAppContact}
          >
            <span className="flex items-center gap-1">
              WhatsApp <span className="text-primary group-hover:text-white">💬</span>
            </span>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
