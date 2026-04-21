// src/lib/validations/product.ts
import { z } from "zod";

export const DiamondAttributesSchema = z.object({
  carat: z.number().positive(),
  cut: z
    .enum(["Excellent", "Very Good", "Good", "Fair", "Poor"])
    .optional(),
  color: z.string().max(5).optional(),
  clarity: z.string().max(10).optional(),
  shape: z.string().max(50).optional(),
  fluorescence: z
    .enum(["None", "Faint", "Medium", "Strong", "Very Strong"])
    .optional(),
  certificate: z.enum(["GIA", "IGI", "AGS", "EGL", "HRD"]).optional(),
  certificateNumber: z.string().max(50).optional(),
  mmLength: z.number().positive().optional(),
  mmWidth: z.number().positive().optional(),
  mmDepth: z.number().positive().optional(),
  depthPercent: z.number().positive().optional(),
  tablePercent: z.number().positive().optional(),
  polish: z.string().optional(),
  symmetry: z.string().optional(),
});

export const GemstoneAttributesSchema = z.object({
  carat: z.number().positive().optional(),
  species: z.string().max(50).optional(),
  variety: z.string().max(50).optional(),
  color: z.string().max(50).optional(),
  origin: z.string().max(100).optional(),
  treatment: z.string().max(100).optional(),
  certificate: z.string().max(50).optional(),
  certificateNumber: z.string().max(50).optional(),
  mmLength: z.number().positive().optional(),
  mmWidth: z.number().positive().optional(),
  mmDepth: z.number().positive().optional(),
  shape: z.string().max(50).optional(),
});

export const CreateProductSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().max(5000).optional(),
  type: z.enum(["DIAMOND", "GEMSTONE"]),
  price: z.number().positive(),
  salePrice: z.number().positive().optional(),
  sku: z.string().min(1).max(100),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  attributes: z.union([DiamondAttributesSchema, GemstoneAttributesSchema]),
  stock: z.number().int().min(0).default(0),
  lowStockAt: z.number().int().min(0).default(3),
});

export const UpdateProductSchema = CreateProductSchema.partial();

export const ProductImageSchema = z.object({
  cloudinaryId: z.string(),
  url: z.string().url(),
  altText: z.string().optional(),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
  position: z.number().int().default(0),
});

// src/lib/validations/auth.ts
export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  phone: z.string().optional(),
});

// src/lib/validations/order.ts
export const AddressSchema = z.object({
  label: z.string().default("Home"),
  line1: z.string().min(1).max(200),
  line2: z.string().max(200).optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  postalCode: z.string().min(1).max(20),
  country: z.string().min(2).max(2).default("US"),
  isDefault: z.boolean().default(false),
});

export const CreateOrderSchema = z.object({
  addressId: z.string().cuid(),
  notes: z.string().max(500).optional(),
  stripePaymentId: z.string().optional(),
});

export const SearchQuerySchema = z.object({
  q: z.string().optional(),
  type: z.enum(["DIAMOND", "GEMSTONE"]).optional(),
  priceMin: z.coerce.number().optional(),
  priceMax: z.coerce.number().optional(),
  caratMin: z.coerce.number().optional(),
  caratMax: z.coerce.number().optional(),
  mmMin: z.coerce.number().optional(),
  mmMax: z.coerce.number().optional(),
  cut: z.string().optional(), // comma-separated
  color: z.string().optional(),
  clarity: z.string().optional(),
  shape: z.string().optional(),
  fluorescence: z.string().optional(),
  certificate: z.string().optional(),
  origin: z.string().optional(),
  treatment: z.string().optional(),
  species: z.string().optional(),
  variety: z.string().optional(),
  inStock: z.coerce.boolean().optional(),
  isFeatured: z.coerce.boolean().optional(),
  sort: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});
