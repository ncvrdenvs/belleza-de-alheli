import type { Timestamp } from 'firebase/firestore';

export interface ProductVariant {
  id: string;
  name: string;
  color: string;
  size: string;
  stock: number;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  photoURL?: string | null;
  createdAt?: Timestamp;
  role?: 'Admin' | 'Cliente';
  rut?: string;
  firstName?: string;
  secondName?: string;
  thirdName?: string;
  firstLastName?: string;
  secondLastName?: string;
  phone?: string;
  address?: string;
  birthDate?: Timestamp | Date;
  street?: string;
  streetNumber?: string;
  apartment?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  gender?: string;
  // Soft delete fields
  isDeleted?: boolean;
  deletedAt?: Timestamp;
  status?: 'active' | 'inactive' | 'deleted';
}

export interface ProductData {
  id: string;
  name: string;
  model: string;
  code: string;
  description: string;
  value: number;
  salePrice?: number;
  enabled: boolean;
  brandId: string;
  brandName?: string; // Denormalized for display
  category1: string;
  category2: string;
  category3: string;
  ageGroup: string;
  stock: number;
  minStock: number;
  imagePreview?: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  rating?: number;
  reviewCount?: number;
  variants: ProductVariant[];
}

export interface Product extends ProductData {
  // Deprecated fields from static data
  brand?: string;
  skinType?: string[];
  imageIds?: string[];
}

export interface Brand {
  id: string;
  name: string;
  estado: 'Activo' | 'Inactivo';
}

export type OrderStatus = 'pendiente' | 'pagado' | 'preparando' | 'enviado' | 'entregado' | 'cancelado';

export interface OrderItem {
  productId: string;
  title: string; // or 'name' from CartItem
  quantity: number;
  price: number; // Precio al momento de la compra
  image: string;
  variant?: string; // Ej: "Tono 05", "Matte"
  variantId?: string; // Added to match CartItem
  name?: string; // Added to match CartItem (CartItem has 'name', OrderItem has 'title')
}

export interface Order {
  id: string;
  createdAt: Timestamp;
  date: Timestamp;
  status: OrderStatus;

  // Cliente
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;

  // Económico
  subtotal: number;
  shippingCost: number;
  total: number;
  paymentMethod: string; // 'mercado_pago' | 'manual_efectivo' | 'manual_transferencia'
  paymentId?: string;

  // Envío
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
  };
  trackingNumber?: string;

  // Productos
  items: OrderItem[];
}

export interface Testimonial {
  id: string;
  name: string;
  location: string;
  quote: string;
  imageId: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  name: string;
  price: number;
  image: string;
  stock: number;
}

export type ImagePlaceholder = {
  id: string;
  description: string;
  imageUrl: string;
  imageHint: string;
  type?: 'image' | 'promo';
  title?: string;
  subtitle?: string;
  buttonText?: string;
  href?: string;
};

export interface Promotion {
  id: string;
  name: string;
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  status: 'active' | 'inactive';
  startDate?: Timestamp;
  endDate?: Timestamp;
  createdAt: Timestamp;
  productIds: string[];
  isFeatured?: boolean;
  imageUrl?: string | null;
}

export interface EmailTemplate {
  id: string;
  name: string;
  description: string;
  subject: string;
  htmlContent: string;
  status: 'active' | 'inactive';
}

export interface SiteConfig {
  id: string;
  storeName?: string;
  contactEmail?: string;
  contactPhone?: string;
  supportEmail?: string;
  address?: string;
  shippingCost?: number;
  freeShippingThreshold?: number;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  updatedAt?: Timestamp;
}
