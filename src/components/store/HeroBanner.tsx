// src/components/store/HeroBanner.tsx
export default function HeroBanner() {
  return (
    <div className="bg-gray-900 text-white py-24 px-4 text-center">
      <p className="text-sm uppercase tracking-widest text-gray-400 mb-3">
        Certified Natural Stones
      </p>
      <h1 className="text-4xl md:text-5xl font-semibold mb-4">
        Diamonds &amp; Gemstones
      </h1>
      <p className="text-gray-400 max-w-md mx-auto mb-8">
        GIA certified diamonds, Burma rubies, Kashmir sapphires, Colombian emeralds and rare collector stones.
      </p>
      <div className="flex justify-center gap-3">
        <a
          href="/store/products?type=DIAMOND"
          className="bg-white text-black px-6 py-3 rounded font-medium hover:bg-gray-100"
        >
          Shop Diamonds
        </a>
        <a
          href="/store/products?type=GEMSTONE"
          className="border border-white text-white px-6 py-3 rounded font-medium hover:bg-white hover:text-black"
        >
          Shop Gemstones
        </a>
      </div>
    </div>
  );
}
