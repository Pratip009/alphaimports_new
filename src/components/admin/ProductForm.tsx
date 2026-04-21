// src/components/admin/ProductForm.tsx
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createProductAction,
  updateProductAction,
  deleteProductAction,
  addProductImageAction,
  removeProductImageAction,
} from "@/actions/product.actions";

interface ProductFormProps {
  mode: "create" | "edit";
  product?: {
    id: string;
    name: string;
    description?: string | null;
    type: "DIAMOND" | "GEMSTONE";
    price: number;
    salePrice?: number;
    sku: string;
    isActive: boolean;
    isFeatured: boolean;
    attributes: Record<string, unknown>;
    images: Array<{
      id: string;
      cloudinaryId: string;
      url: string;
      altText?: string | null;
      position: number;
    }>;
    inventory?: { stock: number; reserved: number; lowStockAt: number };
  };
}

// Diamond attribute fields config
const DIAMOND_FIELDS = [
  { key: "carat", label: "Carat", type: "number", step: "0.01", required: true },
  { key: "shape", label: "Shape", type: "select", options: ["Round", "Princess", "Cushion", "Oval", "Emerald", "Radiant", "Pear", "Marquise", "Heart", "Asscher"] },
  { key: "cut", label: "Cut", type: "select", options: ["Excellent", "Very Good", "Good", "Fair", "Poor"] },
  { key: "color", label: "Color", type: "select", options: ["D", "E", "F", "G", "H", "I", "J", "K", "L", "M"] },
  { key: "clarity", label: "Clarity", type: "select", options: ["FL", "IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1", "I2", "I3"] },
  { key: "fluorescence", label: "Fluorescence", type: "select", options: ["None", "Faint", "Medium", "Strong", "Very Strong"] },
  { key: "certificate", label: "Certificate", type: "select", options: ["GIA", "IGI", "AGS", "EGL", "HRD"] },
  { key: "certificateNumber", label: "Cert. Number", type: "text" },
  { key: "mmLength", label: "Length (mm)", type: "number", step: "0.01" },
  { key: "mmWidth", label: "Width (mm)", type: "number", step: "0.01" },
  { key: "mmDepth", label: "Depth (mm)", type: "number", step: "0.01" },
  { key: "depthPercent", label: "Depth %", type: "number", step: "0.01" },
  { key: "tablePercent", label: "Table %", type: "number", step: "0.01" },
  { key: "polish", label: "Polish", type: "select", options: ["Excellent", "Very Good", "Good", "Fair", "Poor"] },
  { key: "symmetry", label: "Symmetry", type: "select", options: ["Excellent", "Very Good", "Good", "Fair", "Poor"] },
];

const GEMSTONE_FIELDS = [
  { key: "carat", label: "Carat", type: "number", step: "0.01" },
  { key: "species", label: "Species", type: "text" },
  { key: "variety", label: "Variety", type: "text" },
  { key: "color", label: "Color", type: "text" },
  { key: "origin", label: "Origin", type: "text" },
  { key: "treatment", label: "Treatment", type: "text" },
  { key: "shape", label: "Shape", type: "text" },
  { key: "certificate", label: "Certificate", type: "text" },
  { key: "certificateNumber", label: "Cert. Number", type: "text" },
  { key: "mmLength", label: "Length (mm)", type: "number", step: "0.01" },
  { key: "mmWidth", label: "Width (mm)", type: "number", step: "0.01" },
  { key: "mmDepth", label: "Depth (mm)", type: "number", step: "0.01" },
];

export default function ProductForm({ mode, product }: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [type, setType] = useState<"DIAMOND" | "GEMSTONE">(
    product?.type ?? "DIAMOND"
  );
  const [attributes, setAttributes] = useState<Record<string, unknown>>(
    product?.attributes ?? {}
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const attrFields = type === "DIAMOND" ? DIAMOND_FIELDS : GEMSTONE_FIELDS;

  const handleAttrChange = (key: string, value: string) => {
    setAttributes((prev) => {
      const numFields = attrFields.find((f) => f.key === key && f.type === "number");
      return {
        ...prev,
        [key]: numFields && value !== "" ? parseFloat(value) : value || undefined,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});
    setServerError(null);

    const form = e.currentTarget;
    const formData = new FormData(form);
    // Inject the JSON-serialised attributes
    formData.set("attributes", JSON.stringify(attributes));

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createProductAction(formData)
          : await updateProductAction(product!.id, formData);

      if (result.success) {
        router.push("/admin/products");
      } else if ("errors" in result && result.errors) {
        setErrors(result.errors as Record<string, string[]>);
      } else if ("error" in result) {
        setServerError(result.error as string);
      }
    });
  };

  const handleDelete = () => {
    if (!product) return;
    if (!confirm("Delete this product? This cannot be undone.")) return;
    startTransition(async () => {
      await deleteProductAction(product.id);
      router.push("/admin/products");
    });
  };

  // ── Cloudinary upload via signed URL ──────────────────────────────────────
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !product) return;

    setUploadingImage(true);
    try {
      // 1. Get signed params from our API
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "products" }),
      });
      const { signature, timestamp, apiKey, cloudName, folder } =
        await signRes.json();

      // 2. Upload directly to Cloudinary
      const uploadForm = new FormData();
      uploadForm.append("file", file);
      uploadForm.append("api_key", apiKey);
      uploadForm.append("timestamp", timestamp);
      uploadForm.append("signature", signature);
      uploadForm.append("folder", folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: uploadForm }
      );
      const uploadData = await uploadRes.json();

      // 3. Save image reference in DB via server action
      await addProductImageAction(product.id, {
        cloudinaryId: uploadData.public_id,
        url: uploadData.secure_url,
        width: uploadData.width,
        height: uploadData.height,
        position: product.images.length,
      });

      // Refresh page to show new image
      router.refresh();
    } catch (err) {
      alert("Image upload failed. Please try again.");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = async (imageId: string, cloudinaryId: string) => {
    if (!product) return;
    if (!confirm("Remove this image?")) return;
    await removeProductImageAction(product.id, imageId, cloudinaryId);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-8">
      {serverError && (
        <div className="bg-red-50 border border-red-200 rounded p-3 text-sm text-red-700">
          {serverError}
        </div>
      )}

      {/* ── Core Fields ──────────────────────────────────────────────────────── */}
      <section className="bg-white rounded-lg shadow p-6 space-y-4">
        <h2 className="font-semibold">Basic Information</h2>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">
              Product Name <span className="text-red-500">*</span>
            </label>
            <input
              name="name"
              defaultValue={product?.name}
              required
              className="w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
            {errors.name && <FieldError messages={errors.name} />}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Type <span className="text-red-500">*</span>
            </label>
            <select
              name="type"
              value={type}
              onChange={(e) => {
                setType(e.target.value as "DIAMOND" | "GEMSTONE");
                setAttributes({});
              }}
              className="w-full border rounded px-3 py-2 text-sm"
            >
              <option value="DIAMOND">Diamond</option>
              <option value="GEMSTONE">Gemstone</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              SKU <span className="text-red-500">*</span>
            </label>
            <input
              name="sku"
              defaultValue={product?.sku}
              required
              className="w-full border rounded px-3 py-2 text-sm"
            />
            {errors.sku && <FieldError messages={errors.sku} />}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Price (USD) <span className="text-red-500">*</span>
            </label>
            <input
              name="price"
              type="number"
              step="0.01"
              min="0"
              defaultValue={product?.price}
              required
              className="w-full border rounded px-3 py-2 text-sm"
            />
            {errors.price && <FieldError messages={errors.price} />}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Sale Price (optional)</label>
            <input
              name="salePrice"
              type="number"
              step="0.01"
              min="0"
              defaultValue={product?.salePrice}
              className="w-full border rounded px-3 py-2 text-sm"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              name="description"
              defaultValue={product?.description ?? ""}
              rows={4}
              className="w-full border rounded px-3 py-2 text-sm resize-none"
            />
          </div>
        </div>

        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="hidden"
              name="isActive"
              value="false"
            />
            <input
              type="checkbox"
              name="isActive"
              value="true"
              defaultChecked={product?.isActive ?? true}
              className="rounded"
            />
            Active (visible in store)
          </label>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="hidden"
              name="isFeatured"
              value="false"
            />
            <input
              type="checkbox"
              name="isFeatured"
              value="true"
              defaultChecked={product?.isFeatured ?? false}
              className="rounded"
            />
            Featured on homepage
          </label>
        </div>
      </section>

      {/* ── Inventory ─────────────────────────────────────────────────────────── */}
      <section className="bg-white rounded-lg shadow p-6 space-y-4">
        <h2 className="font-semibold">Inventory</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Stock Quantity</label>
            <input
              name="stock"
              type="number"
              min="0"
              defaultValue={product?.inventory?.stock ?? 0}
              className="w-full border rounded px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Low Stock Alert At</label>
            <input
              name="lowStockAt"
              type="number"
              min="0"
              defaultValue={product?.inventory?.lowStockAt ?? 3}
              className="w-full border rounded px-3 py-2 text-sm"
            />
          </div>
          {product?.inventory && (
            <div className="col-span-2 text-xs text-gray-500">
              Reserved: {product.inventory.reserved} units (held in pending orders)
            </div>
          )}
        </div>
      </section>

      {/* ── Attributes ────────────────────────────────────────────────────────── */}
      <section className="bg-white rounded-lg shadow p-6 space-y-4">
        <h2 className="font-semibold">
          {type === "DIAMOND" ? "Diamond" : "Gemstone"} Attributes
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {attrFields.map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium mb-1">
                {field.label}
                {"required" in field && field.required && (
                  <span className="text-red-500 ml-1">*</span>
                )}
              </label>
              {field.type === "select" ? (
                <select
                  value={(attributes[field.key] as string) ?? ""}
                  onChange={(e) => handleAttrChange(field.key, e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                >
                  <option value="">— Select —</option>
                  {(field.options as string[]).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type}
                  step={"step" in field ? field.step : undefined}
                  value={(attributes[field.key] as string) ?? ""}
                  onChange={(e) => handleAttrChange(field.key, e.target.value)}
                  className="w-full border rounded px-3 py-2 text-sm"
                />
              )}
            </div>
          ))}
        </div>
        {/* Hidden input carries the serialised JSON */}
        <input type="hidden" name="attributes" value={JSON.stringify(attributes)} />
      </section>

      {/* ── Images ────────────────────────────────────────────────────────────── */}
      {mode === "edit" && product && (
        <section className="bg-white rounded-lg shadow p-6 space-y-4">
          <h2 className="font-semibold">Images</h2>

          <div className="grid grid-cols-4 gap-3">
            {product.images.map((img) => (
              <div key={img.id} className="relative group">
                <img
                  src={img.url}
                  alt={img.altText ?? ""}
                  className="w-full aspect-square object-cover rounded border"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(img.id, img.cloudinaryId)}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ×
                </button>
              </div>
            ))}

            <label className="border-2 border-dashed rounded aspect-square flex flex-col items-center justify-center cursor-pointer hover:border-black transition-colors text-gray-400 hover:text-black">
              {uploadingImage ? (
                <span className="text-xs">Uploading…</span>
              ) : (
                <>
                  <span className="text-2xl mb-1">+</span>
                  <span className="text-xs">Add Image</span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploadingImage}
                className="sr-only"
              />
            </label>
          </div>
          <p className="text-xs text-gray-400">
            First image is used as the primary product image. Max 10MB per image.
          </p>
        </section>
      )}

      {mode === "create" && (
        <p className="text-sm text-gray-500">
          💡 Images can be added after the product is created.
        </p>
      )}

      {/* ── Actions ───────────────────────────────────────────────────────────── */}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="bg-black text-white px-6 py-2.5 rounded font-medium hover:bg-gray-800 disabled:opacity-50 text-sm"
        >
          {isPending
            ? "Saving…"
            : mode === "create"
            ? "Create Product"
            : "Save Changes"}
        </button>

        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="border px-6 py-2.5 rounded font-medium hover:bg-gray-50 text-sm"
        >
          Cancel
        </button>

        {mode === "edit" && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="ml-auto text-red-500 hover:text-red-700 text-sm px-4 py-2.5"
          >
            Delete Product
          </button>
        )}
      </div>
    </form>
  );
}

function FieldError({ messages }: { messages: string[] }) {
  return (
    <ul className="mt-1 space-y-0.5">
      {messages.map((m) => (
        <li key={m} className="text-xs text-red-500">
          {m}
        </li>
      ))}
    </ul>
  );
}
