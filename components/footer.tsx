export function Footer() {
  return (
    <footer className="bg-black text-white py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          {/* Company Info */}
          <div className="sm:col-span-2 md:col-span-2">
            <h3 className="text-xl sm:text-2xl font-bold text-primary mb-4">NAM3 Property</h3>
            <p className="text-sm sm:text-base text-gray-100 mb-4 leading-relaxed">
              Mitra tepercaya Anda dalam properti mewah. Kami fokus pada properti premium yang melampaui ekspektasi
              dan memberikan nilai terbaik.
            </p>
            <div className="flex space-x-4">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-sm">f</span>
              </div>
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-sm">t</span>
              </div>
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-sm">i</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-base sm:text-lg font-bold mb-4">Tautan Cepat</h4>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-sm sm:text-base text-gray-100 hover:text-primary transition-colors">
                  Beranda
                </a>
              </li>
              <li>
                <a href="#about" className="text-sm sm:text-base text-gray-100 hover:text-primary transition-colors">
                  Tentang Kami
                </a>
              </li>
              <li>
                <a
                  href="#properties"
                  className="text-sm sm:text-base text-gray-100 hover:text-primary transition-colors"
                >
                  Properti
                </a>
              </li>
              <li>
                <a href="#contact" className="text-sm sm:text-base text-gray-100 hover:text-primary transition-colors">
                  Kontak
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h4 className="text-base sm:text-lg font-bold mb-4">Kontak</h4>
            <ul className="space-y-2 text-sm sm:text-base text-gray-100">
              <li>+62 898-9808-688</li>
              <li>info@nam3property.com</li>
              <li>Jakarta, Indonesia</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-6 sm:mt-8 pt-6 sm:pt-8 text-center">
          <p className="text-sm sm:text-base text-gray-200">© 2025 NAM3 Property. Seluruh hak cipta dilindungi.</p>
        </div>
      </div>
    </footer>
  )
}
