import { Button } from "@/components/ui/button"
import Link from "next/link"

export function HeroSection() {
  return (
    <section className="relative min-h-screen h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <img
          src="/luxury-modern-house-exterior-with-beautiful-landsc.png"
          alt="Properti Mewah"
          className="w-full h-full object-cover animate-in zoom-in-95 duration-[3000ms] ease-out"
        />
        <div className="absolute inset-0 bg-black/40 animate-in fade-in duration-[1500ms] delay-300 ease-out"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 text-center text-white max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4 sm:mb-6 text-balance animate-in fade-in slide-in-from-bottom-4 duration-[1200ms] delay-500 ease-out">
          Temukan Properti
          <span className="text-primary block animate-in fade-in slide-in-from-bottom-4 duration-[1200ms] delay-700 ease-out">
            Impian Anda
          </span>
        </h1>
        <p className="text-lg sm:text-xl md:text-2xl mb-6 sm:mb-8 text-pretty max-w-2xl mx-auto leading-relaxed animate-in fade-in slide-in-from-bottom-3 duration-[1000ms] delay-900 ease-out">
          Temukan rumah mewah dan properti premium bersama NAM3 Property. Mitra tepercaya Anda dalam dunia properti.
        </p>
        <div className="animate-in fade-in slide-in-from-bottom-2 duration-[800ms] delay-1100 ease-out">
          <Link href="/properties">
            <Button
              size="lg"
              className="bg-white hover:bg-gray-100 text-black px-6 sm:px-8 py-3 sm:py-4 text-base sm:text-lg font-semibold border border-gray-200 hover:scale-105 hover:shadow-xl transition-all duration-300 group"
            >
              <span className="group-hover:translate-x-1 transition-transform duration-200">Lihat Properti</span>
            </Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
