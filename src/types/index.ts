export type ApparelCategory = 'round-neck-t-shirts' | 'polo-t-shirts' | 'hoodies' | 'caps';

// ==========================================
// ADMIN PRODUCT MANAGEMENT NORMALIZED ENTITIES
// ==========================================

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export type ProductStatus = 'Draft' | 'Published' | 'Archived';

export interface ProductVariant {
  id: string;
  product_id: string;
  color_name: string;
  color_hex?: string;
  size: string;
  sku?: string;
  price_adjustment: number;
  stock_quantity: number | null; // null = untracked, 0 = out of stock
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type ImageSource = 'Original' | 'Professionally Created';
export type ImageViewType = 'Front' | 'Back' | 'Side' | 'Model' | 'Detail' | 'Other';
export type ImageApprovalStatus = 'Draft' | 'Approved' | 'Rejected';

export interface ProductImage {
  id: string;
  product_id: string;
  variant_id?: string | null;
  storage_path: string;
  image_source: ImageSource;
  view_type: ImageViewType;
  approval_status: ImageApprovalStatus;
  is_primary: boolean;
  display_order: number;
  alt_text?: string;
  created_at: string;
  updated_at: string;
}

export interface BulkPriceTier {
  id: string;
  product_id: string;
  min_quantity: number;
  max_quantity: number | null;
  unit_price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductPricing {
  id: string;
  product_id: string;
  pricing_type: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface GarmentColorOption {
  name: string;
  hex: string;
  image: string;
  hover_image?: string;
  isDark?: boolean;
}

export type GarmentColor = GarmentColorOption;

export interface PricingSlab {
  minQty: number;
  maxQty: number | null;
  pricePerPiece: number;
  label: string;
}

export type BulkDiscountTier = PricingSlab;

export type PrintZoneId = 'left_chest' | 'center_chest' | 'full_front' | 'upper_back' | 'full_back' | string;

export interface PrintZoneConfig {
  id: PrintZoneId;
  name: string;
  maxDimensions: string;
  isBack?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ApparelCategory;
  category_id?: string;
  subcategory?: string | null;
  collection_name?: string | null;
  style?: string;
  quality_level?: string;
  fit?: string;
  fabric_composition?: string | null;
  fabric_finish?: string | null;
  intended_usage?: string | null;
  display_order?: number;
  min_order_quantity?: number;
  printing_options?: string[];
  base_price?: number;
  price: number; // Base unit price for 1-4 units
  original_price?: number;
  rating: number;
  reviews_count: number;
  badge?: string;
  gsm?: number | null;
  fabric: string;
  description: string;
  features: string[];
  colors: GarmentColorOption[];
  sizes: string[];
  in_stock: boolean;
  inventory_tracking_enabled?: boolean;
  is_published?: boolean;
  status?: ProductStatus;
  featured?: boolean;
  is_deal?: boolean;
  deal_discount_percent?: number;
  created_at?: string;
  updated_at?: string;
  // Relational joins
  category_rel?: Category;
  variants?: ProductVariant[];
  images?: ProductImage[];
  bulk_price_tiers?: BulkPriceTier[];
  product_pricing?: ProductPricing[];
}

export interface CustomDesignPlacement {
  zone: 'front_chest' | 'front_full' | 'full_front' | 'back' | 'back_neck' | 'back_full' | 'left_chest' | 'center_chest' | 'upper_back' | 'left_sleeve' | 'right_sleeve' | 'front_panel' | 'side_panel' | string;
  artworkUrl?: string;
  artworkName?: string;
  text?: string;
  fontFamily?: string;
  color?: string;
  scale?: number;
  posX?: number;
  posY?: number;
  rotation?: number;
  printTechnique?: 'dtf' | 'screen' | 'embroidery';
}

export interface BulkMatrixRow {
  id: string;
  color: string;
  size: string;
  quantity: number;
}

export interface CartItem {
  id: string;
  type: 'standard' | 'custom_apparel' | 'custom_tshirt' | 'bulk_batch';
  productId?: string;
  variantId?: string;
  customizationId?: string;
  name: string;
  category: ApparelCategory;
  image: string;
  price: number;
  quantity: number;
  selectedColor: string;
  selectedSize: string;
  artwork_url?: string;
  printingInstructions?: string;
  tierDiscount?: number;
  pricingSnapshot?: { basePrice: number; tiers: BulkPriceTier[]; placement: string; adjustment?: number; method?: string };
  // Custom 3D or direct design specifics
  customDetails?: {
    garmentType: ApparelCategory;
    gsm: number;
    colorHex: string;
    fit?: string;
    placementMode?: string;
    artworkAfterOrder?: boolean;
    instructions?: string;
    frontDesign?: CustomDesignPlacement;
    backDesign?: CustomDesignPlacement;
    surcharge: number;
    previewUrl?: string;
    /** Complete studio state, retained for editing and proof review. */
    layers?: { artworks: import('../components/studio/utils/textureGenerator').ArtworkItem[]; textItems: import('../components/studio/utils/textureGenerator').TextItem[] };
  };
  // Bulk matrix specifics
  bulkMatrixDetails?: {
    source?: 'bulk_desk' | 'product' | 'studio';
    rows: BulkMatrixRow[];
    sizeBreakdown?: Record<string, number>;
    totalUnits: number;
    slabApplied?: PricingSlab;
    printingType?: string;
  };
}

export interface OrderSubmission {
  customerId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  paymentMethod: 'partial_cod' | 'complete_online';
  paymentDetails: {
    advanceAmount: number; // 30%
    codRemainingAmount: number; // 70%
    fullAmountPaid: number;
    onlineDiscountApplied: number; // e.g. 100
  };
  items: CartItem[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  totalAmount: number;
  whatsappConfirmationStatus?: 'pending_contact' | 'awaiting_customer_confirmation' | 'confirmed';
}

export interface BulkQuoteSubmission {
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  productCategory: string;
  quantity: number;
  customizationType: string;
  targetDeliveryDate?: string;
  notes?: string;
}

export interface CustomerNotificationItem {
  id: string;
  userId: string;
  orderId?: string;
  type: 'order' | 'artwork' | 'quote' | 'production' | 'payment';
  title: string;
  message: string;
  linkUrl?: string;
  isRead: boolean;
  createdAt: string;
}
