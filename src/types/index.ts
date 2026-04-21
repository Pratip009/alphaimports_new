// src/types/index.ts
// Shared TypeScript types across the application

export type ProductType = "DIAMOND" | "GEMSTONE";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";
export type UserRole = "CUSTOMER" | "MANAGER" | "ADMIN";

// ─── Diamond Attributes ───────────────────────────────────────────────────────
export interface DiamondAttributes {
  carat: number;
  cut?: "Excellent" | "Very Good" | "Good" | "Fair" | "Poor";
  color?: string; // D, E, F, G, H, I, J, K...
  clarity?: string; // FL, IF, VVS1, VVS2, VS1, VS2, SI1, SI2, I1...
  shape?: string; // Round, Princess, Cushion, Oval, Emerald...
  fluorescence?: "None" | "Faint" | "Medium" | "Strong" | "Very Strong";
  certificate?: "GIA" | "IGI" | "AGS" | "EGL" | "HRD";
  certificateNumber?: string;
  mmLength?: number;
  mmWidth?: number;
  mmDepth?: number;
  depthPercent?: number;
  tablePercent?: number;
  polish?: string;
  symmetry?: string;
}

// ─── Gemstone Attributes ──────────────────────────────────────────────────────
export interface GemstoneAttributes {
  carat?: number;
  species?: string; // Beryl, Corundum, etc.
  variety?: string; // Ruby, Sapphire, Emerald, etc.
  color?: string;
  origin?: string; // Burma, Colombia, Kashmir, etc.
  treatment?: string; // None, Heated, Oiled, etc.
  certificate?: string;
  certificateNumber?: string;
  mmLength?: number;
  mmWidth?: number;
  mmDepth?: number;
  shape?: string;
}

export type ProductAttributes = DiamondAttributes | GemstoneAttributes;

// ─── Product (as stored in DB / returned to client) ──────────────────────────
export interface Product {
  id: string;
  slug: string;
  name: string;
  description?: string;
  type: ProductType;
  price: number;
  salePrice?: number;
  sku: string;
  isActive: boolean;
  isFeatured: boolean;
  attributes: ProductAttributes;
  images: ProductImage[];
  inventory?: Inventory;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImage {
  id: string;
  cloudinaryId: string;
  url: string;
  altText?: string;
  width?: number;
  height?: number;
  position: number;
}

export interface Inventory {
  stock: number;
  reserved: number;
  lowStockAt: number;
}

// ─── User ─────────────────────────────────────────────────────────────────────
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
}

// ─── Cart ─────────────────────────────────────────────────────────────────────
export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  primaryImage?: string;
  quantity: number;
}

// ─── Order ────────────────────────────────────────────────────────────────────
export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  tax: number;
  shippingCost: number;
  total: number;
  createdAt: string;
  items: OrderItem[];
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  product?: Pick<Product, "name" | "slug" | "images">;
}

// ─── API Responses ────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
