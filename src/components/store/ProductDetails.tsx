// src/components/store/ProductDetails.tsx
export default function ProductDetails({ description }: { description?: string }) {
  if (!description) return null;
  return (
    <div className="prose prose-sm max-w-none text-gray-600">
      <p>{description}</p>
    </div>
  );
}
