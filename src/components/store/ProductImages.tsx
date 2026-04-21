// src/components/store/ProductImages.tsx
"use client";
import { useState } from "react";

interface Props {
  images: Array<{ url: string; altText?: string }>;
  name: string;
}

export default function ProductImages({ images, name }: Props) {
  const [selected, setSelected] = useState(0);

  if (images.length === 0) {
    return (
      <div className="aspect-square bg-gray-100 rounded-lg flex items-center justify-center text-6xl">
        💎
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="aspect-square bg-gray-50 rounded-lg overflow-hidden">
        <img
          src={images[selected]?.url}
          alt={images[selected]?.altText || name}
          className="w-full h-full object-cover"
        />
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`flex-shrink-0 w-16 h-16 rounded overflow-hidden border-2 ${
                i === selected ? "border-black" : "border-transparent"
              }`}
            >
              <img src={img.url} alt={img.altText || name} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
