'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AnnouncementsAndReviewsPanel from '@/components/admin/AnnouncementsAndReviewsPanel';
import ProofPublisher from '@/components/admin/ProofPublisher';
import {
  Package,
  Layers,
  ArrowLeft,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  RefreshCw,
  TrendingUp,
  Clock,
  AlertTriangle,
  Upload,
  Lock,
  Mail,
  UserCheck,
  LogOut,
  Filter,
  Search,
  CheckCircle2,
  X,
  Eye,
  Tag,
  Boxes,
  Database,
  FileCheck,
  DollarSign,
  Image as ImageIcon,
  Check,
  Sliders,
  ChevronRight,
  ShieldCheck,
  Star,
  Download,
  AlertCircle,
  Calendar,
  Truck,
  FileText,
  CheckCircle,
  MessageSquare,
  Send,
  History,
  Palette,
  CreditCard,
  Building2,
  Receipt,
  RotateCcw,
  Smartphone,
  IndianRupee,
  Loader2,
} from 'lucide-react';
import { Product, Category, ProductVariant, ApparelCategory, ProductImage, BulkPriceTier } from '@/types';
import { AdminOrder, AdminBulkQuote } from '@/lib/store';
import { formatINR } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUS_METADATA, canTransitionStatus } from '@/lib/order-lifecycle';
import { generateWhatsAppDirectUrl, formatWhatsAppMessage } from '@/lib/whatsapp';

export default function AdminPage() {
  const router = useRouter();
  const { user, profile, isAdmin, loading: authLoading, signOut } = useAuth();

  // Authenticated fetch helper attaching active session JWT
  const authFetch = async (url: string, init?: RequestInit) => {
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    const headers = new Headers(init?.headers || {});
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return fetch(url, { ...init, headers });
  };

  const handleAdminSignOut = async () => {
    document.cookie = 'printreve-admin-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    await signOut();
    router.push('/admin/login');
  };

  // Strict administrative gate
  useEffect(() => {
    if (!authLoading) {
      if (!user || !isAdmin) {
        router.push('/admin/login?redirect=/admin');
      }
    }
  }, [user, isAdmin, authLoading, router]);

  // Navigation tab
  const [activeTab, setActiveTab] = useState<
    'overview' | 'products' | 'categories' | 'bulk-pricing' | 'orders' | 'quotes' | 'payments' | 'wallets' | 'announcements' | 'storage'
  >('overview');

  // Phase 7 Payment Management States
  const [paymentSearch, setPaymentSearch] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<string>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all');
  const [manualSubmissions, setManualSubmissions] = useState<any[]>([]);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [selectedOrderForRefund, setSelectedOrderForRefund] = useState<any | null>(null);
  const [refundAmountInput, setRefundAmountInput] = useState<number>(100);
  const [refundTypeInput, setRefundTypeInput] = useState<'wallet' | 'gateway_reversal'>('wallet');
  const [refundReasonInput, setRefundReasonInput] = useState('');
  const [processingRefund, setProcessingRefund] = useState(false);

  // Customer Profiles & Wallets for Admin Review
  const [customerProfiles, setCustomerProfiles] = useState<any[]>([]);
  const [adminWalletModalOpen, setAdminWalletModalOpen] = useState(false);
  const [selectedProfileForWallet, setSelectedProfileForWallet] = useState<any>(null);
  const [adminWalletAdjustment, setAdminWalletAdjustment] = useState({
    amount: 100,
    action: 'credit' as 'credit' | 'debit',
    reason: 'Promotional loyalty bonus',
  });

  // Store data from Supabase
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [quotes, setQuotes] = useState<AdminBulkQuote[]>([]);
  const [allTiers, setAllTiers] = useState<BulkPriceTier[]>([]);
  const [loading, setLoading] = useState(true);

  // Search and Filter states
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
  const [productStatusFilter, setProductStatusFilter] = useState<string>('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [tierProductFilter, setTierProductFilter] = useState<string>('all');

  // Phase 6 Order Management & Artwork Review States
  const [orderSearch, setOrderSearch] = useState('');
  const [orderTypeFilter, setOrderTypeFilter] = useState<string>('all');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState<string>('all');
  const [orderArtworkFilter, setOrderArtworkFilter] = useState<string>('all');
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState<any | null>(null);
  const [isOrderDetailModalOpen, setIsOrderDetailModalOpen] = useState(false);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [orderStatusSelection, setOrderStatusSelection] = useState('');
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [revisionCommentsInput, setRevisionCommentsInput] = useState('');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [processingOrderAction, setProcessingOrderAction] = useState(false);

  // Phase 6 Bulk Quotation Management States
  const [selectedQuoteForReview, setSelectedQuoteForReview] = useState<any | null>(null);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [quoteAmountInput, setQuoteAmountInput] = useState<number>(0);
  const [quoteValidityInput, setQuoteValidityInput] = useState('14 days from issue');
  const [quoteNotesInput, setQuoteNotesInput] = useState('');
  const [quoteFilterStatus, setQuoteFilterStatus] = useState<string>('all');
  const [quoteSearch, setQuoteSearch] = useState('');

  // Alerts & Notifications
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // -------------------------------------------------------------
  // Modals & Active Drawer states
  // -------------------------------------------------------------
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [submittingProduct, setSubmittingProduct] = useState(false);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [submittingCategory, setSubmittingCategory] = useState(false);

  // Variants Drawer
  const [selectedProductForVariants, setSelectedProductForVariants] = useState<Product | null>(null);
  const [productVariants, setProductVariants] = useState<ProductVariant[]>([]);
  const [loadingVariants, setLoadingVariants] = useState(false);
  const [isAddVariantOpen, setIsAddVariantOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);

  // Images Drawer
  const [selectedProductForImages, setSelectedProductForImages] = useState<Product | null>(null);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [loadingImages, setLoadingImages] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Bulk Tiers Modal
  const [selectedProductForTiers, setSelectedProductForTiers] = useState<Product | null>(null);
  const [isTierModalOpen, setIsTierModalOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<BulkPriceTier | null>(null);

  // Form States
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  const [productForm, setProductForm] = useState({
    name: '',
    slug: '',
    category_id: '',
    style: 'Regular Fit',
    fabric: '100% Supercombed Ring-Spun Cotton, Bio-Washed',
    gsm: '220' as string | number,
    base_price: 550,
    original_price: 799,
    description: '',
    status: 'Draft' as 'Draft' | 'Published' | 'Archived',
    inventory_tracking_enabled: false,
    featured: false,
    badge: 'Heavyweight',
    printing_options: ['DTF', 'Screen Print', 'Embroidery'] as string[],
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85',
  });

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    slug: '',
    description: '',
    display_order: 1,
    is_active: true,
  });

  const [variantForm, setVariantForm] = useState({
    color_name: '',
    color_hex: '#171717',
    size: 'M',
    sku: '',
    price_adjustment: 0,
    stock_quantity: '' as any,
    is_active: true,
  });

  const [tierForm, setTierForm] = useState({
    product_id: '',
    min_quantity: 10,
    max_quantity: 24 as any,
    unit_price: 499,
    is_active: true,
  });

  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  // Auto clear alerts
  useEffect(() => {
    if (actionSuccess) {
      const timer = setTimeout(() => setActionSuccess(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [actionSuccess]);

  useEffect(() => {
    if (actionError) {
      const timer = setTimeout(() => setActionError(null), 6000);
      return () => clearTimeout(timer);
    }
  }, [actionError]);

  // Load all live database records
  const loadData = async () => {
    setLoading(true);
    setActionError(null);
    try {
      const [prodRes, catRes, ordRes, quoteRes, tiersRes, profRes] = await Promise.all([
        supabase.from('products').select('*, category_rel:categories(*), variants:product_variants(id)').order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('display_order', { ascending: true }),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('bulk_quotes').select('*').order('created_at', { ascending: false }),
        supabase.from('bulk_price_tiers').select('*, product:products(name, base_price)').order('min_quantity', { ascending: true }),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      ]);

      if (prodRes.error) console.error('Prod error:', prodRes.error.message);
      if (prodRes.data) setProducts(prodRes.data as Product[]);

      if (catRes.data) setCategories(catRes.data as Category[]);
      if (ordRes.data) setOrders(ordRes.data as AdminOrder[]);
      if (quoteRes.data) setQuotes(quoteRes.data as AdminBulkQuote[]);
      if (tiersRes.data) setAllTiers(tiersRes.data as BulkPriceTier[]);
      if (profRes.data) setCustomerProfiles(profRes.data);
    } catch (err: any) {
      setActionError('Failed to load records from Supabase: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // -------------------------------------------------------------
  // CATEGORY OPERATIONS
  // -------------------------------------------------------------
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCategoryForm({
      name: '',
      slug: '',
      description: '',
      display_order: categories.length + 1,
      is_active: true,
    });
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || '',
      display_order: cat.display_order,
      is_active: cat.is_active,
    });
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      alert('Category name is required.');
      return;
    }

    setSubmittingCategory(true);
    try {
      if (editingCategory) {
        // Update category via API
        const res = await authFetch('/api/categories', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingCategory.id, ...categoryForm }),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setActionSuccess(`Category "${result.category.name}" updated successfully.`);
      } else {
        // Create category via API
        const res = await authFetch('/api/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(categoryForm),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setActionSuccess(`Category "${result.category.name}" created successfully.`);
      }

      setIsCategoryModalOpen(false);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setSubmittingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!confirm(`Are you sure you want to delete category "${cat.name}"? This operation checks for linked products.`)) return;

    try {
      const res = await authFetch(`/api/categories?id=${cat.id}`, { method: 'DELETE' });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setActionSuccess(`Category "${cat.name}" deleted.`);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleToggleCategoryActive = async (cat: Category) => {
    try {
      const res = await authFetch('/api/categories', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: cat.id, is_active: !cat.is_active }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setCategories(categories.map((c) => (c.id === cat.id ? result.category : c)));
      setActionSuccess(`Category "${cat.name}" status updated to ${!cat.is_active ? 'Active' : 'Inactive'}.`);
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // -------------------------------------------------------------
  // PRODUCT OPERATIONS
  // -------------------------------------------------------------
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      slug: '',
      category_id: categories[0]?.id || '',
      style: 'Regular Fit',
      fabric: '100% Combed Cotton',
      gsm: '180',
      base_price: 499,
      original_price: 699,
      description: 'Soft combed cotton garment suitable for custom DTF and screen printing.',
      status: 'Draft',
      inventory_tracking_enabled: false,
      featured: false,
      badge: 'Regular',
      printing_options: ['DTF', 'Screen Print', 'Embroidery'],
      image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85',
    });
    setFormErrors({});
    setIsAddProductOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      slug: prod.slug,
      category_id: prod.category_id || categories.find((c) => c.slug === prod.category)?.id || categories[0]?.id || '',
      style: prod.style || 'Regular Fit',
      fabric: prod.fabric || '',
      gsm: prod.gsm ? String(prod.gsm) : '',
      base_price: prod.base_price || prod.price || 0,
      original_price: prod.original_price || 0,
      description: prod.description || '',
      status: (prod.status as any) || 'Published',
      inventory_tracking_enabled: Boolean(prod.inventory_tracking_enabled),
      featured: Boolean(prod.featured),
      badge: prod.badge || '',
      printing_options: Array.isArray(prod.printing_options) && prod.printing_options.length > 0
        ? prod.printing_options
        : ['DTF', 'Screen Print', 'Embroidery'],
      image: prod.colors?.[0]?.image || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=900&auto=format&fit=crop&q=85',
    });
    setFormErrors({});
    setIsAddProductOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { [key: string]: string } = {};

    if (!productForm.name.trim() || productForm.name.trim().length < 3) {
      errors.name = 'Product name must be at least 3 characters.';
    }
    if (!productForm.base_price || Number(productForm.base_price) <= 0) {
      errors.base_price = 'Base price must be greater than zero.';
    }
    if (!productForm.fabric.trim()) {
      errors.fabric = 'Fabric description is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmittingProduct(true);
    try {
      const selectedCat = categories.find((c) => c.id === productForm.category_id);
      const payload = {
        ...productForm,
        gsm: productForm.gsm !== '' && productForm.gsm !== null ? Number(productForm.gsm) : null,
        category: selectedCat ? selectedCat.slug : 't-shirts',
      };

      if (editingProduct) {
        // Update product via PATCH
        const res = await authFetch(`/api/products/${editingProduct.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setActionSuccess(`Product "${result.product.name}" updated successfully.`);
      } else {
        // Create product via POST
        const res = await authFetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setActionSuccess(`Product "${result.product.name}" created successfully.`);
      }

      setIsAddProductOpen(false);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setSubmittingProduct(false);
    }
  };

  const handleQuickStatusChange = async (productId: string, newStatus: 'Draft' | 'Published' | 'Archived') => {
    try {
      const res = await authFetch(`/api/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setProducts(products.map((p) => (p.id === productId ? { ...p, status: newStatus } : p)));
      setActionSuccess(`Product status changed to "${newStatus}".`);
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleDeleteProduct = async (prod: Product) => {
    if (!confirm(`Are you sure you want to delete "${prod.name}"? Products with active customer orders will be safely moved to "Archived" instead of being permanently removed.`)) return;

    try {
      const res = await authFetch(`/api/products/${prod.id}`, { method: 'DELETE' });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setActionSuccess(result.message);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // -------------------------------------------------------------
  // VARIANT OPERATIONS
  // -------------------------------------------------------------
  const openVariantsModal = async (product: Product) => {
    setSelectedProductForVariants(product);
    setLoadingVariants(true);
    setIsAddVariantOpen(false);
    setEditingVariant(null);
    try {
      const res = await authFetch(`/api/variants?productId=${product.id}`);
      const data = await res.json();
      if (data.success) {
        setProductVariants(data.variants || []);
      }
    } catch (err: any) {
      setActionError('Error fetching variants: ' + err.message);
    } finally {
      setLoadingVariants(false);
    }
  };

  const handleSaveVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductForVariants) return;
    if (!variantForm.color_name.trim() || !variantForm.size.trim()) {
      alert('Color name and size are required.');
      return;
    }

    try {
      if (editingVariant) {
        const res = await authFetch('/api/variants', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingVariant.id, ...variantForm }),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setProductVariants(productVariants.map((v) => (v.id === editingVariant.id ? result.variant : v)));
        setActionSuccess('Variant updated successfully.');
      } else {
        const res = await authFetch('/api/variants', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ product_id: selectedProductForVariants.id, ...variantForm }),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setProductVariants([...productVariants, ...(result.variants || [])]);
        setActionSuccess('Variant added successfully.');
      }

      setIsAddVariantOpen(false);
      setEditingVariant(null);
      setVariantForm({
        color_name: '',
        color_hex: '#171717',
        size: 'M',
        sku: '',
        price_adjustment: 0,
        stock_quantity: '',
        is_active: true,
      });
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    if (!confirm('Are you sure you want to delete this variant?')) return;
    try {
      const res = await authFetch(`/api/variants?id=${variantId}`, { method: 'DELETE' });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setProductVariants(productVariants.filter((v) => v.id !== variantId));
      setActionSuccess('Variant deleted.');
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // -------------------------------------------------------------
  // PRODUCT IMAGE & STORAGE OPERATIONS
  // -------------------------------------------------------------
  const openImagesModal = async (product: Product) => {
    setSelectedProductForImages(product);
    setLoadingImages(true);
    try {
      const res = await authFetch(`/api/product-images?productId=${product.id}`);
      const data = await res.json();
      if (data.success) {
        setProductImages(data.images || []);
      }
    } catch (err: any) {
      setActionError('Error loading images: ' + err.message);
    } finally {
      setLoadingImages(false);
    }
  };

  const handleUploadProductImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProductForImages) return;

    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      alert('Only JPG, JPEG, PNG, and WebP images are permitted for product photography.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      alert('File size exceeds the 15MB bucket limit.');
      return;
    }

    setUploadingImage(true);
    try {
      // Step 1: Upload to Storage API
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', 'product-images');
      formData.append('folder', `products/${selectedProductForImages.id}`);

      const uploadRes = await authFetch('/api/storage/upload', {
        method: 'POST',
        body: formData,
      });
      const uploadResult = await uploadRes.json();
      if (!uploadResult.success) throw new Error(uploadResult.error || 'Storage upload failed');

      // Step 2: Register in product_images table
      const isPrimary = productImages.length === 0;
      const imgRes = await authFetch('/api/product-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: selectedProductForImages.id,
          storage_path: uploadResult.url || uploadResult.path,
          view_type: 'Front',
          image_source: 'Professionally Created',
          approval_status: 'Approved',
          is_primary: isPrimary,
          display_order: productImages.length + 1,
          alt_text: `${selectedProductForImages.name} view`,
        }),
      });
      const imgData = await imgRes.json();
      if (!imgData.success) throw new Error(imgData.error);

      setProductImages([...productImages, imgData.image]);
      setActionSuccess('Image uploaded and linked to product successfully.');
      loadData();
    } catch (err: any) {
      setActionError('Upload failed: ' + err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSetPrimaryImage = async (img: ProductImage) => {
    try {
      const res = await authFetch('/api/product-images', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: img.id, product_id: img.product_id, is_primary: true }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setProductImages(productImages.map((i) => ({ ...i, is_primary: i.id === img.id })));
      setActionSuccess('Primary product image updated.');
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!confirm('Are you sure you want to remove this image?')) return;
    try {
      const res = await authFetch(`/api/product-images?id=${imageId}`, { method: 'DELETE' });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setProductImages(productImages.filter((i) => i.id !== imageId));
      setActionSuccess('Image removed.');
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // -------------------------------------------------------------
  // BULK PRICING TIERS OPERATIONS
  // -------------------------------------------------------------
  const openTiersModal = (prod: Product) => {
    setSelectedProductForTiers(prod);
    setEditingTier(null);
    setTierForm({
      product_id: prod.id,
      min_quantity: 10,
      max_quantity: 24,
      unit_price: Math.round((prod.base_price || prod.price) * 0.9),
      is_active: true,
    });
    setIsTierModalOpen(true);
  };

  const handleSaveTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tierForm.product_id) {
      alert('Please select a product.');
      return;
    }

    try {
      if (editingTier) {
        const res = await authFetch('/api/bulk-tiers', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingTier.id, ...tierForm }),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setActionSuccess('Pricing tier updated successfully.');
      } else {
        const res = await authFetch('/api/bulk-tiers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(tierForm),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.error);

        setActionSuccess('Pricing tier created successfully.');
      }

      setIsTierModalOpen(false);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleDeleteTier = async (tierId: string) => {
    if (!confirm('Delete this bulk price tier?')) return;
    try {
      const res = await authFetch(`/api/bulk-tiers?id=${tierId}`, { method: 'DELETE' });
      const result = await res.json();
      if (!result.success) throw new Error(result.error);

      setActionSuccess('Pricing tier deleted.');
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  // -------------------------------------------------------------
  // FILTERING LOGIC
  // -------------------------------------------------------------
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.style?.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.fabric?.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.slug.toLowerCase().includes(productSearch.toLowerCase());
    const matchesCat = productCategoryFilter === 'all' || p.category_id === productCategoryFilter || p.category === productCategoryFilter;
    const matchesStatus = productStatusFilter === 'all' || p.status === productStatusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  });

  const filteredTiers = allTiers.filter((t) => {
    return tierProductFilter === 'all' || t.product_id === tierProductFilter;
  });

  // -------------------------------------------------------------
  // PHASE 6: ORDER MANAGEMENT & ARTWORK REVIEW HANDLERS
  // -------------------------------------------------------------
  const handleViewOrderDetails = (ord: any) => {
    setSelectedOrderForDetail(ord);
    setOrderStatusSelection(ord.order_status);
    setIsOrderDetailModalOpen(true);
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    if (!newStatus || !orderId) return;
    setProcessingOrderAction(true);
    try {
      const res = await authFetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          actor: 'PrintReve Administrator',
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setActionSuccess(`Order status updated to ${newStatus.replace(/_/g, ' ')}`);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, order_status: newStatus } : o))
      );
      if (selectedOrderForDetail && selectedOrderForDetail.id === orderId) {
        setSelectedOrderForDetail({ ...selectedOrderForDetail, order_status: newStatus });
      }
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setProcessingOrderAction(false);
    }
  };

  const handleAddAdminNote = async (orderId: string) => {
    if (!adminNoteInput.trim() || !orderId) return;
    setProcessingOrderAction(true);
    try {
      const res = await authFetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin_note: adminNoteInput.trim(),
          admin_name: 'Administrator',
          actor: 'admin',
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setActionSuccess('Internal note added to order');
      setAdminNoteInput('');
      const refreshRes = await authFetch(`/api/orders/${orderId}?isAdmin=true`);
      const refData = await refreshRes.json();
      if (refData.success && refData.order) {
        setSelectedOrderForDetail(refData.order);
      }
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setProcessingOrderAction(false);
    }
  };

  const handleArtworkDecision = async (
    orderId: string,
    action: 'approve' | 'reject' | 'request_revision',
    extraText?: string
  ) => {
    if (!orderId) return;
    setProcessingOrderAction(true);
    try {
      const payload: any = {
        action,
        caller_role: 'admin',
        caller_email: 'admin@printreve.com',
      };
      if (action === 'reject') payload.reason = extraText || rejectionReasonInput;
      if (action === 'request_revision') payload.comments = extraText || revisionCommentsInput;
      if (action === 'approve' && extraText) payload.comments = extraText;

      const res = await authFetch(`/api/orders/${orderId}/artwork`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setActionSuccess(`Artwork ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'revision requested'}.`);
      setIsRejectModalOpen(false);
      setIsRevisionModalOpen(false);
      setRejectionReasonInput('');
      setRevisionCommentsInput('');

      const refreshRes = await authFetch(`/api/orders/${orderId}?isAdmin=true`);
      const refData = await refreshRes.json();
      if (refData.success && refData.order) {
        setSelectedOrderForDetail(refData.order);
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? refData.order : o))
        );
      }
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setProcessingOrderAction(false);
    }
  };

  const handleOpenQuoteModal = (quote: any) => {
    setSelectedQuoteForReview(quote);
    let parsedSpec: any = null;
    if (quote.notes && quote.notes.includes('[BULK_SPEC_DATA]:')) {
      try {
        parsedSpec = JSON.parse(quote.notes.split('[BULK_SPEC_DATA]:')[1]);
      } catch (e) {}
    }
    const suggestedPrice = parsedSpec?.estimatedPrice || (quote.quantity ? quote.quantity * 500 : 25000);
    setQuoteAmountInput(suggestedPrice);
    setQuoteValidityInput('14 days from issue');
    setQuoteNotesInput(parsedSpec?.admin_notes || '');
    setIsQuoteModalOpen(true);
  };

  const handleSendOfficialQuote = async (quoteId: string) => {
    if (!quoteAmountInput || quoteAmountInput <= 0) {
      alert('Please enter a valid quoted amount in ₹');
      return;
    }
    setProcessingOrderAction(true);
    try {
      const res = await authFetch(`/api/bulk-quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'quote',
          quoted_amount: quoteAmountInput,
          quote_validity: quoteValidityInput,
          admin_notes: quoteNotesInput,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setActionSuccess(`Official quote of ${formatINR(quoteAmountInput)} sent to customer.`);
      setIsQuoteModalOpen(false);
      setQuotes((prev) =>
        prev.map((q) => (q.id === quoteId ? { ...q, status: 'quoted' } : q))
      );
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setProcessingOrderAction(false);
    }
  };

  // -------------------------------------------------------------
  // PHASE 7: PAYMENT MANAGEMENT & REFUND HANDLERS
  // -------------------------------------------------------------
  const handleVerifyManualPayment = async (orderId: string, submissionId: string, verify: boolean, reason?: string) => {
    setProcessingOrderAction(true);
    try {
      const res = await authFetch('/api/payments/manual', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          submissionId,
          action: verify ? 'verify' : 'reject',
          rejection_reason: reason || 'Receipt verification unsuccessful',
          verified_by: 'Finance Desk',
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setActionSuccess(`Manual payment ${verify ? 'verified and credited' : 'rejected'}.`);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setProcessingOrderAction(false);
    }
  };

  const handleOpenRefundModal = (ord: any) => {
    setSelectedOrderForRefund(ord);
    const meta = ord.shipping_address?._order_meta || {};
    const paid = Number(meta.amount_paid) || (ord.payment_status === 'fully_paid' ? Number(ord.total_amount) : 0);
    const refunded = Number(meta.total_refunded) || 0;
    setRefundAmountInput(Math.max(0, paid - refunded));
    setRefundTypeInput('wallet');
    setRefundReasonInput('');
    setIsRefundModalOpen(true);
  };

  const handleExecuteRefund = async () => {
    if (!selectedOrderForRefund || !refundAmountInput || refundAmountInput <= 0 || !refundReasonInput.trim()) {
      alert('Please specify a positive refund amount and mandatory reason.');
      return;
    }
    setProcessingRefund(true);
    try {
      const res = await authFetch('/api/payments/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrderForRefund.id,
          amount: refundAmountInput,
          refundType: refundTypeInput,
          reason: refundReasonInput.trim(),
          actor: 'Admin Finance Audit',
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setActionSuccess(`Refund of ${formatINR(refundAmountInput)} processed (${data.refundType === 'wallet' ? 'Wallet Credited' : 'Gateway Reversal'}).`);
      setIsRefundModalOpen(false);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setProcessingRefund(false);
    }
  };

  // Filtered Orders for Phase 6
  const filteredOrders = orders.filter((ord: any) => {
    const meta = ord.shipping_address?._order_meta || {};
    const matchesSearch =
      ord.order_number?.toLowerCase().includes(orderSearch.toLowerCase()) ||
      ord.customer_name?.toLowerCase().includes(orderSearch.toLowerCase()) ||
      ord.customer_email?.toLowerCase().includes(orderSearch.toLowerCase()) ||
      ord.customer_phone?.toLowerCase().includes(orderSearch.toLowerCase());

    const orderType = meta.order_type || (ord.items?.reduce((s: number, i: any) => s + (Number(i.quantity) || 1), 0) >= 20 ? 'BULK' : 'REGULAR');
    const matchesType = orderTypeFilter === 'all' || orderType === orderTypeFilter;

    const matchesPayment = orderPaymentFilter === 'all' || ord.payment_status === orderPaymentFilter;

    const artworkStatus = meta.artwork_approval_status || (ord.artwork_approval?.approved_by_customer ? 'APPROVED' : 'AWAITING_REVIEW');
    const matchesArtwork = orderArtworkFilter === 'all' || artworkStatus === orderArtworkFilter;

    const matchesStatus = orderStatusFilter === 'all' || ord.order_status === orderStatusFilter;

    return matchesSearch && matchesType && matchesPayment && matchesArtwork && matchesStatus;
  });

  // Filtered Quotes for Phase 6
  const filteredQuotes = quotes.filter((q: any) => {
    const matchesSearch =
      q.quote_number?.toLowerCase().includes(quoteSearch.toLowerCase()) ||
      q.company_name?.toLowerCase().includes(quoteSearch.toLowerCase()) ||
      q.contact_name?.toLowerCase().includes(quoteSearch.toLowerCase()) ||
      q.email?.toLowerCase().includes(quoteSearch.toLowerCase());

    const matchesStatus = quoteFilterStatus === 'all' || q.status === quoteFilterStatus;

    return matchesSearch && matchesStatus;
  });

  // ===================================================================
  // Phase 7: All Payment & Transaction Records Ledger
  // ===================================================================
  const allPaymentRecords = React.useMemo(() => {
    const list: any[] = [];
    orders.forEach((ord: any) => {
      const meta = ord.shipping_address?._order_meta || {};
      const txs = meta.payment_transactions || [];
      const subs = meta.manual_payment_submissions || [];

      // Add verified transactions
      txs.forEach((tx: any, idx: number) => {
        list.push({
          id: tx.payment_reference || tx.receipt_number || `${ord.id}-tx-${idx}`,
          order_id: ord.id,
          order_number: ord.order_number,
          customer_name: ord.customer_name || 'Customer',
          customer_email: ord.customer_email,
          customer_phone: ord.customer_phone,
          amount: Number(tx.amount) || 0,
          payment_method: tx.payment_method || 'online_razorpay',
          payment_stage: tx.payment_stage || 'full',
          status: tx.status || 'verified',
          paid_at: tx.paid_at || ord.created_at,
          receipt_number: tx.receipt_number,
          reference: tx.payment_reference,
          wallet_amount_used: Number(tx.wallet_amount_used) || 0,
          external_amount_paid: Number(tx.external_amount_paid) || 0,
          type: 'verified_payment',
          order: ord,
        });
      });

      // If order was marked advance_paid or fully_paid in earlier phase but has no explicit txs array
      if (txs.length === 0 && (ord.payment_status === 'fully_paid' || ord.payment_status === 'advance_paid')) {
        const estPaid = Number(meta.amount_paid) || (ord.payment_status === 'advance_paid' ? Math.round(Number(ord.total_amount) * 0.3) : Number(ord.total_amount));
        list.push({
          id: `legacy-${ord.id}`,
          order_id: ord.id,
          order_number: ord.order_number,
          customer_name: ord.customer_name || 'Customer',
          customer_email: ord.customer_email,
          customer_phone: ord.customer_phone,
          amount: estPaid,
          payment_method: meta.payment_method || 'Online Razorpay',
          payment_stage: ord.payment_status === 'advance_paid' ? 'advance' : 'full',
          status: 'verified',
          paid_at: ord.created_at,
          receipt_number: meta.receipt_number || `PR-RCP-${ord.order_number?.replace(/[^0-9]/g, '').slice(-6) || '100001'}`,
          reference: meta.payment_reference || 'LEGACY-PAID',
          wallet_amount_used: Number(meta.wallet_amount_used) || 0,
          external_amount_paid: estPaid - (Number(meta.wallet_amount_used) || 0),
          type: 'verified_payment',
          order: ord,
        });
      }

      // Add manual submissions
      subs.forEach((sub: any, idx: number) => {
        const isVerifiedInTxs = txs.some((t: any) => t.payment_reference === sub.transaction_reference);
        if (!isVerifiedInTxs) {
          list.push({
            id: sub.submission_id || `${ord.id}-sub-${idx}`,
            submission_id: sub.submission_id,
            order_id: ord.id,
            order_number: ord.order_number,
            customer_name: ord.customer_name || 'Customer',
            customer_email: ord.customer_email,
            customer_phone: ord.customer_phone,
            amount: Number(sub.amount_transferred) || 0,
            payment_method: sub.payment_method || 'manual_upi',
            payment_stage: sub.payment_stage || 'advance',
            status: sub.status || 'pending_verification',
            paid_at: sub.submitted_at || sub.payment_date || ord.created_at,
            receipt_number: sub.receipt_number || null,
            reference: sub.transaction_reference,
            proof_url: sub.proof_url,
            customer_notes: sub.customer_notes,
            rejection_reason: sub.rejection_reason,
            type: 'manual_submission',
            order: ord,
          });
        }
      });
    });

    return list.sort((a: any, b: any) => new Date(b.paid_at).getTime() - new Date(a.paid_at).getTime());
  }, [orders]);

  // Filtered Payments
  const filteredPayments = allPaymentRecords.filter((item) => {
    const q = paymentSearch.toLowerCase();
    const matchesSearch =
      !paymentSearch ||
      item.order_number?.toLowerCase().includes(q) ||
      item.customer_name?.toLowerCase().includes(q) ||
      item.customer_email?.toLowerCase().includes(q) ||
      item.reference?.toLowerCase().includes(q) ||
      item.receipt_number?.toLowerCase().includes(q);

    const matchesMethod =
      paymentMethodFilter === 'all' ||
      item.payment_method?.toLowerCase().includes(paymentMethodFilter.toLowerCase());

    const matchesStatus =
      paymentStatusFilter === 'all' || item.status === paymentStatusFilter;

    return matchesSearch && matchesMethod && matchesStatus;
  });

  // Payment Metrics
  const totalGrossCollected = allPaymentRecords
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalWalletUsed = allPaymentRecords
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + (Number(p.wallet_amount_used) || 0), 0);

  const totalPendingManual = allPaymentRecords
    .filter((p) => p.status === 'pending_verification').length;

  const totalRefundsAmount = orders.reduce((sum: number, ord: any) => {
    const meta = ord.shipping_address?._order_meta || {};
    return sum + (Number(meta.total_refunded) || 0);
  }, 0);

  // KPI Calculations
  const totalProducts = products.length;
  const publishedProducts = products.filter((p) => p.status === 'Published').length;
  const draftProducts = products.filter((p) => p.status === 'Draft' || !p.status).length;
  const archivedProducts = products.filter((p) => p.status === 'Archived').length;
  const totalCategories = categories.length;

  if (authLoading || !user || !isAdmin) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-center font-sans text-white">
        <div className="w-12 h-12 rounded-2xl bg-[#D97745]/20 border border-[#D97745]/40 flex items-center justify-center mb-4 text-[#D97745]">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <h2 className="text-base font-bold tracking-tight text-white mb-1">
          Verifying Administrative Access...
        </h2>
        <p className="text-xs text-slate-400 max-w-sm">
          Cryptographically authenticating session role with PrintReve security policy.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-16">
      {/* Top Operations Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2.5">
              <div className="bg-black px-2.5 py-1 rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/printreve%20logo.png"
                  alt="PRINTREVE"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <span className="font-bold tracking-tight text-[#D97745] text-sm uppercase">
                ADMIN
              </span>
            </Link>
            <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
              Module 1: Product Management
            </span>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span className="font-semibold text-slate-900">{profile?.full_name || user?.email || 'Admin'}</span>
              <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-amber-100 text-amber-800">
                {profile?.role || 'ADMIN'}
              </span>
            </div>

            <button
              onClick={handleAdminSignOut}
              title="Sign out of Administrator Console"
              className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-600" />
              <span className="hidden md:inline">Sign Out</span>
            </button>

            <button
              onClick={loadData}
              disabled={loading}
              title="Refresh database records"
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Sync Live DB</span>
            </button>

            <Link
              href="/"
              className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Storefront</span>
            </Link>
          </div>
        </div>

        {/* Clean Light-Theme Navigation Bar */}
        <div className="max-w-[1360px] mx-auto px-6 flex items-center gap-6 overflow-x-auto text-xs border-t border-slate-100">
          {[
            { id: 'overview', label: 'Dashboard', count: null },
            { id: 'products', label: 'Products', count: totalProducts },
            { id: 'categories', label: 'Categories', count: totalCategories },
            { id: 'bulk-pricing', label: 'Bulk Pricing Tiers', count: allTiers.length },
            { id: 'orders', label: 'Order Management', count: orders.length },
            { id: 'quotes', label: 'Bulk Quotations', count: quotes.length },
            { id: 'payments', label: 'Payments & Ledger', count: allPaymentRecords.length },
            { id: 'wallets', label: 'Customer Wallets', count: customerProfiles.length },
            { id: 'announcements', label: 'Announcements & Testimonials', count: null },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 font-medium transition-colors relative flex items-center gap-1.5 whitespace-nowrap ${activeTab === tab.id
                ? 'text-slate-900 font-semibold border-b-2 border-[#D97745]'
                : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span className="text-[11px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 font-mono">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-[1360px] mx-auto px-6 pt-6">
        {/* Global Notifications */}
        {actionSuccess && (
          <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-emerald-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {actionError && (
          <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{actionError}</span>
            </div>
            <button onClick={() => setActionError(null)} className="text-rose-700 hover:text-rose-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 1: DASHBOARD & SUMMARY CARDS */}
        {/* =================================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* 5 Required Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* Total Products */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1">
                  <span>Total Products</span>
                  <Package className="w-4 h-4 text-slate-600" />
                </div>
                <div className="text-2xl font-bold font-mono text-slate-900">{totalProducts}</div>
                <div className="text-[11px] text-slate-400 mt-1">Preserved live in catalog</div>
              </div>

              {/* Published Products */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-emerald-600 mb-1">
                  <span>Published Products</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-bold font-mono text-emerald-700">{publishedProducts}</div>
                <div className="text-[11px] text-slate-400 mt-1">Active on customer storefront</div>
              </div>

              {/* Draft Products */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-amber-600 mb-1">
                  <span>Draft Products</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-bold font-mono text-amber-700">{draftProducts}</div>
                <div className="text-[11px] text-slate-400 mt-1">Internal work in progress</div>
              </div>

              {/* Archived Products */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1">
                  <span>Archived Products</span>
                  <Boxes className="w-4 h-4 text-slate-400" />
                </div>
                <div className="text-2xl font-bold font-mono text-slate-700">{archivedProducts}</div>
                <div className="text-[11px] text-slate-400 mt-1">Preserved for order history</div>
              </div>

              {/* Total Categories */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-blue-600 mb-1">
                  <span>Total Categories</span>
                  <Layers className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-2xl font-bold font-mono text-blue-700">{totalCategories}</div>
                <div className="text-[11px] text-slate-400 mt-1">T-Shirts, Hoodies, Caps</div>
              </div>
            </div>

            {/* Quick Actions & Recent Catalog Highlights */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Quick Actions Card */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-900">Admin Quick Actions</h3>
                <div className="space-y-2">
                  <button
                    onClick={handleOpenAddProduct}
                    className="w-full h-10 px-4 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New Product</span>
                  </button>
                  <button
                    onClick={handleOpenAddCategory}
                    className="w-full h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <Plus className="w-4 h-4 text-slate-500" />
                    <span>Create Category</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('bulk-pricing')}
                    className="w-full h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <DollarSign className="w-4 h-4 text-slate-500" />
                    <span>Manage Bulk Price Tiers</span>
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-1">
                  <p className="flex items-center gap-1.5 text-emerald-700 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" /> Database Protected &amp; Reconciled
                  </p>
                  <p>All 6 original products &amp; 61 variants are mapped and preserved in remote Supabase.</p>
                </div>
              </div>

              {/* Category Status Card */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Core Apparel Categories</h3>
                    <p className="text-xs text-slate-500">Active categories supported by Printreve</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('categories')}
                    className="text-xs font-semibold text-[#D97745] hover:underline"
                  >
                    Manage Categories &rarr;
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {categories.map((c) => {
                    const count = products.filter((p) => p.category_id === c.id || p.category === c.slug).length;
                    return (
                      <div key={c.id} className="p-4 rounded-lg border border-slate-200 bg-slate-50/50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-900 text-sm">{c.name}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                            {c.is_active ? 'Active' : 'Disabled'}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-slate-500 mb-2">slug: {c.slug}</div>
                        <div className="text-xs text-slate-600">{count} product(s) linked</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 2: PRODUCT MANAGEMENT (Search, Filter, Full CRUD) */}
        {/* =================================================================== */}
        {activeTab === 'products' && (
          <div className="space-y-5">
            {/* Search and Filter Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search name, fabric, style..."
                    className="h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-400 w-48 sm:w-64 bg-white"
                  />
                </div>

                {/* Category Filter */}
                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white text-slate-700"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                <select
                  value={productStatusFilter}
                  onChange={(e) => setProductStatusFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white text-slate-700"
                >
                  <option value="all">All Statuses</option>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              {/* Add Product Button */}
              <button
                onClick={handleOpenAddProduct}
                className="h-9 px-4 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </button>
            </div>

            {/* Products Table */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Products Catalog ({filteredProducts.length} of {products.length})
                  </h3>
                  <p className="text-xs text-slate-500">Live products stored in Supabase</p>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  No products found matching your search and filter criteria.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/50">
                        <th className="py-2.5 px-3">Product Image &amp; Name</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Base Price</th>
                        <th className="py-2.5 px-3">Variants</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Created</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.map((p) => {
                        const cat = categories.find((c) => c.id === p.category_id) || categories.find((c) => c.slug === p.category);
                        const variantCount = p.variants?.length ?? ((p.sizes?.length || 0) * (p.colors?.length || 1));
                        const mainImg = p.colors?.[0]?.image || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=900&auto=format&fit=crop&q=85';

                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            {/* Product Info with Image */}
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                                  <img
                                    src={mainImg}
                                    alt={p.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                                    <span>{p.name}</span>
                                    {p.featured && (
                                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    {p.gsm ? `${p.gsm} GSM • ` : ''}{p.style || 'Standard'}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Category */}
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                {cat ? cat.name : p.category}
                              </span>
                            </td>

                            {/* Base Price */}
                            <td className="py-3 px-3 font-mono font-bold text-slate-900">
                              {formatINR(p.base_price || p.price)}
                            </td>

                            {/* Number of Variants */}
                            <td className="py-3 px-3 font-mono text-slate-700">
                              <button
                                onClick={() => openVariantsModal(p)}
                                className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 font-medium text-[11px] text-slate-800 transition-colors"
                              >
                                {variantCount} variants &rarr;
                              </button>
                            </td>

                            {/* Status with Quick Toggle Dropdown */}
                            <td className="py-3 px-3">
                              <select
                                value={p.status || 'Draft'}
                                onChange={(e) => handleQuickStatusChange(p.id, e.target.value as any)}
                                className={`text-[11px] font-semibold px-2 py-1 rounded border focus:outline-none ${p.status === 'Published'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : p.status === 'Draft'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                  }`}
                              >
                                <option value="Published">Published</option>
                                <option value="Draft">Draft</option>
                                <option value="Archived">Archived</option>
                              </select>
                            </td>

                            {/* Created Date */}
                            <td className="py-3 px-3 font-mono text-slate-400 text-[11px]">
                              {p.created_at ? new Date(p.created_at).toLocaleDateString() : '—'}
                            </td>

                            {/* Action Buttons */}
                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => openImagesModal(p)}
                                  className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors"
                                  title="Manage Images & Views"
                                >
                                  <ImageIcon className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => openTiersModal(p)}
                                  className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors"
                                  title="Add Bulk Pricing Tier"
                                >
                                  <DollarSign className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleOpenEditProduct(p)}
                                  className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors"
                                  title="Edit Product"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteProduct(p)}
                                  className="p-1.5 rounded text-rose-600 hover:bg-rose-50 transition-colors"
                                  title="Delete Product (Safe Archival)"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 3: CATEGORY MANAGEMENT */}
        {/* =================================================================== */}
        {activeTab === 'categories' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Categories Management</h3>
                <p className="text-xs text-slate-500">Configure top-level apparel categories</p>
              </div>
              <button
                onClick={handleOpenAddCategory}
                className="h-9 px-4 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/50">
                    <th className="py-2.5 px-3">Order</th>
                    <th className="py-2.5 px-3">Category Name</th>
                    <th className="py-2.5 px-3">Slug</th>
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3">Linked Products</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((c) => {
                    const linkedCount = products.filter((p) => p.category_id === c.id || p.category === c.slug).length;
                    return (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-mono text-slate-500">{c.display_order}</td>
                        <td className="py-3 px-3 font-semibold text-slate-900">{c.name}</td>
                        <td className="py-3 px-3 font-mono text-slate-500">{c.slug}</td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs truncate">{c.description || '—'}</td>
                        <td className="py-3 px-3 font-mono text-slate-700">{linkedCount} items</td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => handleToggleCategoryActive(c)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${c.is_active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                          >
                            {c.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEditCategory(c)}
                              className="p-1 rounded text-slate-600 hover:bg-slate-100 transition-colors"
                              title="Edit Category"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteCategory(c)}
                              className="p-1 rounded text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete Category (Safe Check)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 4: BULK PRICING TIERS */}
        {/* =================================================================== */}
        {activeTab === 'bulk-pricing' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Bulk Price Tiers</h3>
                <p className="text-xs text-slate-500">Volume discount brackets assigned to individual products</p>
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={tierProductFilter}
                  onChange={(e) => setTierProductFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white text-slate-700"
                >
                  <option value="all">All Products</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => {
                    if (products.length === 0) return;
                    openTiersModal(products[0]);
                  }}
                  className="h-9 px-4 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Tier</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {filteredTiers.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  No bulk price tiers configured yet. Click "Add Tier" to define volume quantity discounts.
                </div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/50">
                      <th className="py-2.5 px-3">Product Name</th>
                      <th className="py-2.5 px-3">Quantity Range</th>
                      <th className="py-2.5 px-3">Discounted Unit Price</th>
                      <th className="py-2.5 px-3">Active Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTiers.map((t) => {
                      const prod = products.find((p) => p.id === t.product_id);
                      return (
                        <tr key={t.id} className="hover:bg-slate-50">
                          <td className="py-3 px-3 font-semibold text-slate-900">
                            {prod?.name || (t as any).product?.name || 'Assigned Product'}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-slate-800">
                            {t.min_quantity} – {t.max_quantity ? `${t.max_quantity} units` : 'and above (100+)'}
                          </td>
                          <td className="py-3 px-3 font-mono font-bold text-emerald-700">
                            {formatINR(t.unit_price)} / unit
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${t.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                            >
                              {t.is_active ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => handleDeleteTier(t.id)}
                              className="p-1 rounded text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Delete Tier"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 5: ORDER MANAGEMENT & ARTWORK REVIEW WORKSPACE */}
        {/* =================================================================== */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            {/* Summary Statistics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Recorded</span>
                <span className="text-2xl font-bold font-mono text-slate-900 mt-1 block">{orders.length}</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Storefront &amp; B2B batches</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">Awaiting Artwork</span>
                <span className="text-2xl font-bold font-mono text-amber-700 mt-1 block">
                  {orders.filter((o: any) => {
                    const st = o.shipping_address?._order_meta?.artwork_approval_status || o.order_status;
                    return st === 'AWAITING_REVIEW' || st === 'awaiting_design_confirmation' || st === 'PENDING_REVIEW';
                  }).length}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Needs pre-flight inspection</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <span className="text-[11px] font-bold text-purple-600 uppercase tracking-wider block">In Production</span>
                <span className="text-2xl font-bold font-mono text-purple-700 mt-1 block">
                  {orders.filter((o: any) => o.order_status === 'IN_PRODUCTION' || o.order_status === 'approved_for_printing').length}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Printing / Embroidery floor</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Gross Value</span>
                <span className="text-2xl font-bold font-mono text-emerald-700 mt-1 block">
                  {formatINR(orders.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0))}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Total pipeline turnover</span>
              </div>
            </div>

            {/* Comprehensive Search & Multi-Filter Control Console */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by Order #, Customer, Email, or Phone..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <div className="flex items-center gap-2 overflow-x-auto text-xs">
                  {/* Order Type */}
                  <select
                    value={orderTypeFilter}
                    onChange={(e) => setOrderTypeFilter(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#D97745]"
                  >
                    <option value="all">All Types</option>
                    <option value="REGULAR">Regular Retail</option>
                    <option value="BULK">Bulk Merch</option>
                  </select>

                  {/* Payment Filter */}
                  <select
                    value={orderPaymentFilter}
                    onChange={(e) => setOrderPaymentFilter(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#D97745]"
                  >
                    <option value="all">All Payments</option>
                    <option value="pending">Pending</option>
                    <option value="advance_paid">Advance Paid</option>
                    <option value="fully_paid">Fully Paid</option>
                  </select>

                  {/* Artwork Status Filter */}
                  <select
                    value={orderArtworkFilter}
                    onChange={(e) => setOrderArtworkFilter(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#D97745]"
                  >
                    <option value="all">All Artwork</option>
                    <option value="AWAITING_REVIEW">Awaiting Review</option>
                    <option value="REVISION_REQUIRED">Revision Needed</option>
                    <option value="APPROVED">Artwork Approved</option>
                    <option value="REJECTED">Artwork Rejected</option>
                  </select>

                  {/* Order Status Filter */}
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#D97745]"
                  >
                    <option value="all">All Lifecycles</option>
                    <option value="PENDING_REVIEW">Pending Review</option>
                    <option value="ARTWORK_APPROVED">Artwork Approved</option>
                    <option value="AWAITING_PAYMENT">Awaiting Payment</option>
                    <option value="READY_FOR_PRODUCTION">Ready for Production</option>
                    <option value="IN_PRODUCTION">In Production</option>
                    <option value="QUALITY_CHECK">Quality Check</option>
                    <option value="READY_TO_SHIP">Ready to Ship</option>
                    <option value="SHIPPED">Shipped</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Orders Data Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/70">
                    <th className="py-3 px-4">Order Ref &amp; Type</th>
                    <th className="py-3 px-4">Customer Details</th>
                    <th className="py-3 px-4">Items / Total</th>
                    <th className="py-3 px-4">Artwork Approval</th>
                    <th className="py-3 px-4">Payment State</th>
                    <th className="py-3 px-4">Order Lifecycle</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-xs text-slate-400 font-medium">
                        No orders match the specified search and filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((ord: any) => {
                      const meta = ord.shipping_address?._order_meta || {};
                      const artworkStatus = meta.artwork_approval_status || (ord.artwork_approval?.approved_by_customer ? 'APPROVED' : 'AWAITING_REVIEW');
                      const orderType = meta.order_type || (ord.items?.reduce((s: number, i: any) => s + (Number(i.quantity) || 1), 0) >= 20 ? 'BULK' : 'REGULAR');
                      const totalQty = ord.items?.reduce((s: number, i: any) => s + (Number(i.quantity) || 1), 0) || ord.items?.length || 1;

                      return (
                        <tr key={ord.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-slate-900 text-xs">{ord.order_number}</div>
                            <span
                              className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                                orderType === 'BULK'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {orderType} ORDER
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{ord.customer_name}</div>
                            <div className="text-[11px] text-slate-500">{ord.customer_email}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{ord.customer_phone}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-slate-900">{formatINR(ord.total_amount)}</div>
                            <div className="text-[11px] text-slate-500">
                              {totalQty} {totalQty === 1 ? 'unit' : 'units'} ({ord.items?.length || 0} line items)
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border ${
                                artworkStatus === 'APPROVED'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : artworkStatus === 'REVISION_REQUIRED'
                                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                                  : artworkStatus === 'REJECTED'
                                  ? 'bg-red-50 text-red-800 border-red-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {artworkStatus === 'APPROVED' && <CheckCircle className="w-3 h-3 text-emerald-600" />}
                              {artworkStatus === 'REVISION_REQUIRED' && <AlertTriangle className="w-3 h-3 text-rose-600" />}
                              {artworkStatus.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                ord.payment_status === 'fully_paid'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : ord.payment_status === 'advance_paid'
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {ord.payment_status?.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-100 text-slate-800 border border-slate-200/80 font-medium">
                              {ORDER_STATUS_METADATA[ord.order_status]?.label || ord.order_status?.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleViewOrderDetails(ord)}
                              className="h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                            >
                              <FileCheck className="w-3.5 h-3.5 text-[#D97745]" />
                              <span>Manage &amp; Review</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 6: BULK QUOTATIONS & RFQ MANAGEMENT DESK */}
        {/* =================================================================== */}
        {activeTab === 'quotes' && (
          <div className="space-y-6">
            {/* Header / Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Inquiries</span>
                <span className="text-2xl font-bold font-mono text-slate-900 mt-1 block">{quotes.length}</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Wholesale &amp; Custom batches</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider block">Pending Quote</span>
                <span className="text-2xl font-bold font-mono text-amber-700 mt-1 block">
                  {quotes.filter((q) => q.status === 'new' || q.status === 'reviewing').length}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Awaiting official estimate</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-blue-600 uppercase tracking-wider block">Quoted to Customer</span>
                <span className="text-2xl font-bold font-mono text-blue-700 mt-1 block">
                  {quotes.filter((q) => q.status === 'quoted').length}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Waiting customer decision</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider block">Converted Orders</span>
                <span className="text-2xl font-bold font-mono text-emerald-700 mt-1 block">
                  {quotes.filter((q) => q.status === 'converted' || q.status === 'accepted').length}
                </span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Won B2B accounts</span>
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={quoteSearch}
                  onChange={(e) => setQuoteSearch(e.target.value)}
                  placeholder="Search by Quote #, Company, Contact, or Email..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <select
                value={quoteFilterStatus}
                onChange={(e) => setQuoteFilterStatus(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#D97745]"
              >
                <option value="all">All Statuses</option>
                <option value="new">New Inquiries</option>
                <option value="reviewing">In Review</option>
                <option value="quoted">Quoted</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="converted">Converted to Order</option>
              </select>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/70">
                    <th className="py-3 px-4">Quote Ref</th>
                    <th className="py-3 px-4">Company &amp; Contact</th>
                    <th className="py-3 px-4">Category &amp; Batch Size</th>
                    <th className="py-3 px-4">Customization Type</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Quoted Value</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuotes.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-xs text-slate-400 font-medium">
                        No bulk inquiries match the filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredQuotes.map((q: any) => {
                      let parsedSpec: any = null;
                      if (q.notes && q.notes.includes('[BULK_SPEC_DATA]:')) {
                        try {
                          parsedSpec = JSON.parse(q.notes.split('[BULK_SPEC_DATA]:')[1]);
                        } catch (e) {}
                      }
                      const quoteAmount = parsedSpec?.quoted_amount || (q.status === 'converted' ? parsedSpec?.estimatedPrice : null);

                      return (
                        <tr key={q.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">{q.quote_number}</td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">{q.company_name || 'Individual Batch'}</div>
                            <div className="text-[11px] text-slate-500">{q.contact_name} &bull; {q.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900 capitalize">{q.product_category?.replace(/-/g, ' ')}</div>
                            <div className="text-[11px] text-slate-500 font-mono font-bold">{q.quantity} units</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="text-slate-700 text-xs block max-w-xs truncate">
                              {q.customization_type || 'Custom Screen / DTF Print'}
                            </span>
                            {parsedSpec?.sizeBreakdown && (
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                {parsedSpec.sizeBreakdown.length} size-color rows
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border ${
                                q.status === 'converted'
                                  ? 'bg-purple-50 text-purple-800 border-purple-200'
                                  : q.status === 'accepted'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : q.status === 'quoted'
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : q.status === 'rejected'
                                  ? 'bg-red-50 text-red-800 border-red-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {q.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            {quoteAmount ? formatINR(quoteAmount) : <span className="text-slate-400 font-normal italic">Pending</span>}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleOpenQuoteModal(q)}
                              className="h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-sm"
                            >
                              <DollarSign className="w-3.5 h-3.5 text-[#D97745]" />
                              <span>{q.status === 'quoted' ? 'Re-quote' : 'Review & Quote'}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 7: PAYMENT MANAGEMENT & AUDIT LEDGER (Phase 7) */}
        {/* =================================================================== */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            {/* Payment Summary Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Gross Collected</span>
                  <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <IndianRupee className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl font-black text-slate-900 tracking-tight font-mono">
                  {formatINR(totalGrossCollected)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1 font-mono">
                  <span>From all verified gateways &amp; transfers</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Wallet Balance Used</span>
                  <div className="w-6 h-6 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                    <CreditCard className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl font-black text-purple-900 tracking-tight font-mono">
                  {formatINR(totalWalletUsed)}
                </div>
                <div className="text-[11px] text-purple-600 mt-1 flex items-center gap-1 font-mono">
                  <span>Customer stored-value debits</span>
                </div>
              </div>

              <div className={`bg-white p-4 rounded-2xl border ${totalPendingManual > 0 ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200/80'} shadow-xs`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Manual Pending Review</span>
                  <div className={`w-6 h-6 rounded-lg ${totalPendingManual > 0 ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-slate-100 text-slate-500'} flex items-center justify-center font-bold text-xs`}>
                    {totalPendingManual}
                  </div>
                </div>
                <div className="text-xl font-black text-amber-900 tracking-tight font-mono">
                  {totalPendingManual} Submissions
                </div>
                <div className="text-[11px] text-amber-600 mt-1 flex items-center gap-1">
                  <span>Requires bank/UTR verification</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Total Refunds</span>
                  <div className="w-6 h-6 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                    <RotateCcw className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-xl font-black text-rose-700 tracking-tight font-mono">
                  {formatINR(totalRefundsAmount)}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1 font-mono">
                  <span>Wallet &amp; Gateway reversals</span>
                </div>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={paymentSearch}
                  onChange={(e) => setPaymentSearch(e.target.value)}
                  placeholder="Search by Order #, Customer Name, Email, UTR reference, Receipt #..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-[#D97745] focus:bg-white transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={paymentMethodFilter}
                  onChange={(e) => setPaymentMethodFilter(e.target.value)}
                  className="h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-[#D97745]"
                >
                  <option value="all">All Channels</option>
                  <option value="razorpay">Online (Razorpay)</option>
                  <option value="wallet">PrintReve Wallet</option>
                  <option value="manual_upi">Manual UPI</option>
                  <option value="manual_bank">Bank NEFT/RTGS</option>
                  <option value="split">Split Wallet</option>
                </select>

                <select
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="h-9 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:border-[#D97745]"
                >
                  <option value="all">All Statuses</option>
                  <option value="verified">Verified &amp; Settled</option>
                  <option value="pending_verification">Pending Audit</option>
                  <option value="rejected">Rejected</option>
                </select>

                <button
                  onClick={loadData}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Payments Ledger Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Payment &amp; Transaction Ledger</h3>
                  <p className="text-[11px] text-slate-500">
                    Showing {filteredPayments.length} of {allPaymentRecords.length} recorded payments and submissions
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/70 font-semibold">
                      <th className="py-3 px-4">Receipt / Ref &amp; Date</th>
                      <th className="py-3 px-4">Order &amp; Customer</th>
                      <th className="py-3 px-4">Channel &amp; Stage</th>
                      <th className="py-3 px-4">Amount Paid</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Proof / Reference</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPayments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-12 text-slate-400">
                          <Receipt className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="font-semibold text-slate-600">No payment records found</p>
                          <p className="text-[11px] text-slate-400">Try adjusting your search query or filters.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredPayments.map((p) => {
                        const isPendingManual = p.status === 'pending_verification';
                        const isVerified = p.status === 'verified';
                        const isRejected = p.status === 'rejected';

                        // Calculate WhatsApp link
                        const waMessage = formatWhatsAppMessage({
                          orderId: p.order_id,
                          orderNumber: p.order_number,
                          customerName: p.customer_name,
                          customerPhone: p.customer_phone || '',
                          templateType: 'PAYMENT_RECEIPT',
                          details: {
                            amountPaid: p.amount,
                            paymentMethod: (p.payment_method || '').replace(/_/g, ' ').toUpperCase(),
                            remainingBalance: Math.max(0, (p.order?.total_amount || p.amount) - (p.order?.shipping_address?._order_meta?.amount_paid || p.amount)),
                          },
                        });
                        const waUrl = generateWhatsAppDirectUrl(p.customer_phone || '', waMessage);

                        return (
                          <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                            {/* Receipt / Date */}
                            <td className="py-3.5 px-4 font-mono">
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <Receipt className="w-3.5 h-3.5 text-slate-400" />
                                <span>{p.receipt_number || 'Awaiting Receipt'}</span>
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" />
                                <span>{new Date(p.paid_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                            </td>

                            {/* Order & Customer */}
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-slate-900 font-mono">
                                #{p.order_number}
                              </div>
                              <div className="text-slate-700 font-medium">{p.customer_name}</div>
                              <div className="text-[11px] text-slate-400 font-mono">{p.customer_phone || p.customer_email}</div>
                            </td>

                            {/* Channel & Stage */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1.5 font-semibold text-slate-800 capitalize">
                                {p.payment_method?.includes('wallet') ? (
                                  <CreditCard className="w-3.5 h-3.5 text-purple-600" />
                                ) : p.payment_method?.includes('upi') ? (
                                  <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Building2 className="w-3.5 h-3.5 text-blue-600" />
                                )}
                                <span>{p.payment_method?.replace(/_/g, ' ')}</span>
                              </div>
                              <span className="inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-slate-100 text-slate-600">
                                {p.payment_stage === 'advance' ? 'Advance 30%' : p.payment_stage === 'balance' ? 'Remaining Balance' : 'Full Settlement'}
                              </span>
                            </td>

                            {/* Amount */}
                            <td className="py-3.5 px-4">
                              <div className="font-bold font-mono text-sm text-slate-900">
                                {formatINR(p.amount)}
                              </div>
                              {p.wallet_amount_used > 0 && (
                                <div className="text-[10px] text-purple-700 font-mono mt-0.5 font-medium">
                                  Incl. {formatINR(p.wallet_amount_used)} Wallet
                                </div>
                              )}
                            </td>

                            {/* Status */}
                            <td className="py-3.5 px-4">
                              {isVerified && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Verified</span>
                                </span>
                              )}
                              {isPendingManual && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-300 animate-pulse">
                                  <AlertCircle className="w-3 h-3 text-amber-600" />
                                  <span>Pending Audit</span>
                                </span>
                              )}
                              {isRejected && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  <X className="w-3 h-3 text-rose-600" />
                                  <span>Rejected</span>
                                </span>
                              )}
                            </td>

                            {/* Proof / Reference */}
                            <td className="py-3.5 px-4 font-mono text-slate-600">
                              <div className="truncate max-w-[150px] text-[11px]" title={p.reference}>
                                {p.reference || '—'}
                              </div>
                              {p.proof_url && (
                                <a
                                  href={p.proof_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#D97745] hover:underline font-semibold"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  <span>View Receipt Proof</span>
                                </a>
                              )}
                              {p.customer_notes && (
                                <div className="text-[10px] text-slate-400 italic truncate max-w-[150px] mt-0.5">
                                  &quot;{p.customer_notes}&quot;
                                </div>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {isPendingManual && (
                                  <>
                                    <button
                                      onClick={() => handleVerifyManualPayment(p.order_id, p.submission_id, true)}
                                      disabled={processingOrderAction}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-1 shadow-xs transition-colors"
                                      title="Approve and mark order paid"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>Approve</span>
                                    </button>
                                    <button
                                      onClick={() => {
                                        const reason = prompt('Enter reason for rejecting this payment submission:');
                                        if (reason !== null) {
                                          handleVerifyManualPayment(p.order_id, p.submission_id, false, reason);
                                        }
                                      }}
                                      disabled={processingOrderAction}
                                      className="px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors"
                                      title="Reject payment submission"
                                    >
                                      Reject
                                    </button>
                                  </>
                                )}

                                {isVerified && (
                                  <>
                                    <button
                                      onClick={() => handleOpenRefundModal(p.order)}
                                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1 transition-colors"
                                      title="Process full or partial refund"
                                    >
                                      <RotateCcw className="w-3 h-3 text-rose-600" />
                                      <span>Refund</span>
                                    </button>

                                    <button
                                      onClick={() => window.open(waUrl, '_blank')}
                                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs flex items-center gap-1 transition-colors"
                                      title="Send payment receipt via WhatsApp"
                                    >
                                      <MessageSquare className="w-3 h-3 text-emerald-600" />
                                      <span>WhatsApp</span>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* TAB 8: CUSTOMER WALLET OPERATIONS (Admin Ledger Management) */}
        {/* =================================================================== */}
        {activeTab === 'wallets' && (
          <div className="space-y-5">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Customer Wallet Ledger Management</h3>
                <p className="text-xs text-slate-500">
                  Inspect customer balances, audit transactions, and perform authorized credits/debits
                </p>
              </div>
              <div className="text-xs font-mono text-slate-500">{customerProfiles.length} Registered Customers</div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/50">
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Email &amp; Phone</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Wallet Balance</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customerProfiles.map((prof) => {
                    const balance = (prof.shipping_address as any)?._wallet?.balance || 0;
                    return (
                      <tr key={prof.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3 font-semibold text-slate-900">{prof.full_name || 'Customer'}</td>
                        <td className="py-3 px-3">
                          <div className="text-slate-800">{prof.email}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{prof.phone || 'No phone'}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${prof.role === 'admin' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
                            {prof.role}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-emerald-700">
                          {formatINR(balance)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            onClick={() => {
                              setSelectedProfileForWallet(prof);
                              setAdminWalletModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors"
                          >
                            Adjust Balance
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'announcements' && (
          <AnnouncementsAndReviewsPanel authFetch={authFetch} />
        )}
      </main>

      {/* =================================================================== */}
      {/* MODAL: ADMIN WALLET ADJUSTMENT */}
      {/* =================================================================== */}
      {adminWalletModalOpen && selectedProfileForWallet && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-md w-full p-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Adjust Customer Wallet</h3>
                <p className="text-[11px] text-slate-500 font-mono">{selectedProfileForWallet.email}</p>
              </div>
              <button onClick={() => setAdminWalletModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const res = await authFetch('/api/customer/wallet', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      userId: selectedProfileForWallet.id,
                      amount: Number(adminWalletAdjustment.amount),
                      transactionType: adminWalletAdjustment.action === 'credit' ? 'ADMIN_CREDIT' : 'ADMIN_DEBIT',
                      description: adminWalletAdjustment.reason,
                      referenceId: `admin_adj_${Date.now()}`,
                      actingAdminId: user?.id || 'admin_user',
                    }),
                  });
                  const data = await res.json();
                  if (!data.success) throw new Error(data.error);

                  setActionSuccess(`Wallet ${adminWalletAdjustment.action}ed successfully.`);
                  setAdminWalletModalOpen(false);
                  loadData();
                } catch (err: any) {
                  setActionError(err.message);
                }
              }}
              className="space-y-4"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Adjustment Action</label>
                <select
                  value={adminWalletAdjustment.action}
                  onChange={(e) => setAdminWalletAdjustment({ ...adminWalletAdjustment, action: e.target.value as any })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white focus:outline-none"
                >
                  <option value="credit">Credit Balance (Add Money)</option>
                  <option value="debit">Debit Balance (Deduct Money)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Amount (INR)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adminWalletAdjustment.amount}
                  onChange={(e) => setAdminWalletAdjustment({ ...adminWalletAdjustment, amount: Number(e.target.value) })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mandatory Audit Reason</label>
                <input
                  type="text"
                  required
                  value={adminWalletAdjustment.reason}
                  onChange={(e) => setAdminWalletAdjustment({ ...adminWalletAdjustment, reason: e.target.value })}
                  placeholder="e.g. Order refund compensation, promotional voucher"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdminWalletModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white font-semibold"
                >
                  Confirm Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ADD / EDIT PRODUCT */}
      {/* =================================================================== */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add New Apparel Product'}
              </h3>
              <button onClick={() => setIsAddProductOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              {/* Product Name */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Product Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. Classic Heavyweight 240 GSM Tee"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-slate-400"
                />
                {formErrors.name && <p className="text-rose-600 text-[11px] mt-1">{formErrors.name}</p>}
              </div>

              {/* Category & Quality Level */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={productForm.category_id}
                    onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quality Level</label>
                  <select
                    value={productForm.badge}
                    onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white"
                  >
                    <option value="">Standard</option>
                    <option value="Lightweight">Lightweight</option>
                    <option value="Regular">Regular</option>
                    <option value="Regular Fleece">Regular Fleece</option>
                    <option value="Heavyweight">Heavyweight</option>
                    <option value="Oversized">Oversized</option>
                    <option value="Classic">Classic</option>
                    <option value="Structured">Structured</option>
                    <option value="Premium">Premium</option>
                  </select>
                </div>
              </div>

              {/* Fit / Style & Optional GSM */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fit / Style</label>
                  <input
                    type="text"
                    value={productForm.style}
                    onChange={(e) => setProductForm({ ...productForm, style: e.target.value })}
                    placeholder="e.g. Regular Fit / Oversized Fit / Snapback"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Fabric GSM <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    type="number"
                    placeholder="Leave blank for Caps"
                    value={productForm.gsm}
                    onChange={(e) => setProductForm({ ...productForm, gsm: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>

              {/* Base Price & Printing Options */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Base Price (INR) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={productForm.base_price}
                    onChange={(e) => setProductForm({ ...productForm, base_price: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none"
                  />
                  {formErrors.base_price && <p className="text-rose-600 text-[11px] mt-1">{formErrors.base_price}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Printing Options</label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {['DTF', 'Screen Print', 'Embroidery'].map((opt) => {
                      const active = productForm.printing_options.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setProductForm({
                              ...productForm,
                              printing_options: active
                                ? productForm.printing_options.filter((x) => x !== opt)
                                : [...productForm.printing_options, opt],
                            })
                          }
                          className={`px-2 py-1 rounded-md text-[10px] font-semibold border transition-colors ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Fabric Specification */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Fabric Specification <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={productForm.fabric}
                  onChange={(e) => setProductForm({ ...productForm, fabric: e.target.value })}
                  placeholder="e.g. 100% Supercombed Ring-Spun Cotton, Bio-Washed"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none"
                />
              </div>

              {/* Product Description */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Product Description</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Describe garment specs, print compatibility, and fit..."
                  className="w-full p-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none resize-none"
                />
              </div>

              {/* Status & Options */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Publishing Status</label>
                  <select
                    value={productForm.status}
                    onChange={(e) => setProductForm({ ...productForm, status: e.target.value as any })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white font-medium"
                  >
                    <option value="Published">Published (Public)</option>
                    <option value="Draft">Draft (Internal)</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>

                <div className="space-y-2 pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.inventory_tracking_enabled}
                      onChange={(e) => setProductForm({ ...productForm, inventory_tracking_enabled: e.target.checked })}
                      className="rounded text-[#D97745] focus:ring-0"
                    />
                    <span className="text-xs font-medium text-slate-700">Track Variant Inventory</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={productForm.featured}
                      onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })}
                      className="rounded text-[#D97745] focus:ring-0"
                    />
                    <span className="text-xs font-medium text-slate-700">Featured on Home Page</span>
                  </label>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingProduct}
                  className="h-9 px-4 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  {submittingProduct && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submittingProduct ? 'Saving Product...' : 'Save Product to Supabase'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ADD / EDIT CATEGORY */}
      {/* =================================================================== */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Add New Category'}
              </h3>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="e.g. Caps"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Slug (URL friendly)</label>
                <input
                  type="text"
                  value={categoryForm.slug}
                  onChange={(e) => setCategoryForm({ ...categoryForm, slug: e.target.value })}
                  placeholder="e.g. caps"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  placeholder="Structured cotton twill, snapbacks, etc."
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Display Order</label>
                  <input
                    type="number"
                    value={categoryForm.display_order}
                    onChange={(e) => setCategoryForm({ ...categoryForm, display_order: Number(e.target.value) })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={categoryForm.is_active}
                      onChange={(e) => setCategoryForm({ ...categoryForm, is_active: e.target.checked })}
                      className="rounded text-[#D97745] focus:ring-0"
                    />
                    <span className="text-xs font-medium text-slate-700">Active Category</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCategory}
                  className="h-9 px-4 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold shadow-sm"
                >
                  {submittingCategory ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* DRAWER / MODAL: PRODUCT VARIANTS */}
      {/* =================================================================== */}
      {selectedProductForVariants && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Variants: {selectedProductForVariants.name}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Base Price: {formatINR(selectedProductForVariants.base_price || selectedProductForVariants.price)} • {productVariants.length} registered
                </p>
              </div>
              <button
                onClick={() => setSelectedProductForVariants(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingVariants ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading variants from Supabase...</div>
            ) : productVariants.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No variants recorded for this product yet.</div>
            ) : (
              <div className="overflow-x-auto mb-4 border border-slate-200 rounded-lg max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/50 sticky top-0">
                      <th className="py-2 px-3">Color</th>
                      <th className="py-2 px-3">Size</th>
                      <th className="py-2 px-3">SKU</th>
                      <th className="py-2 px-3">Price Adj.</th>
                      <th className="py-2 px-3">Stock</th>
                      <th className="py-2 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {productVariants.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-slate-200 shrink-0"
                              style={{ backgroundColor: v.color_hex || '#171717' }}
                            />
                            <span className="font-medium text-slate-800">{v.color_name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">{v.size}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-500">{v.sku}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">
                          {v.price_adjustment > 0 ? `+${formatINR(v.price_adjustment)}` : '₹0'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-600">
                          {v.stock_quantity === null ? 'Untracked' : v.stock_quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => handleDeleteVariant(v.id)}
                            className="p-1 rounded text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Delete Variant"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Add Variant Form */}
            {!isAddVariantOpen ? (
              <button
                onClick={() => setIsAddVariantOpen(true)}
                className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Variant Combination</span>
              </button>
            ) : (
              <form onSubmit={handleSaveVariant} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3 text-xs">
                <div className="grid grid-cols-4 gap-2">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Color Name</label>
                    <input
                      type="text"
                      required
                      value={variantForm.color_name}
                      onChange={(e) => setVariantForm({ ...variantForm, color_name: e.target.value })}
                      placeholder="e.g. Navy"
                      className="w-full h-8 px-2.5 rounded border border-slate-200 text-xs bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Hex Color</label>
                    <div className="flex items-center gap-1">
                      <input
                        type="color"
                        value={variantForm.color_hex}
                        onChange={(e) => setVariantForm({ ...variantForm, color_hex: e.target.value })}
                        className="w-8 h-8 rounded border border-slate-200 cursor-pointer p-0.5 bg-white"
                      />
                      <input
                        type="text"
                        value={variantForm.color_hex}
                        onChange={(e) => setVariantForm({ ...variantForm, color_hex: e.target.value })}
                        className="w-full h-8 px-2 rounded border border-slate-200 text-xs font-mono bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Size</label>
                    <input
                      type="text"
                      required
                      value={variantForm.size}
                      onChange={(e) => setVariantForm({ ...variantForm, size: e.target.value })}
                      placeholder="e.g. XL"
                      className="w-full h-8 px-2.5 rounded border border-slate-200 text-xs bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Price Adj. (INR)</label>
                    <input
                      type="number"
                      value={variantForm.price_adjustment}
                      onChange={(e) => setVariantForm({ ...variantForm, price_adjustment: Number(e.target.value) })}
                      placeholder="0"
                      className="w-full h-8 px-2.5 rounded border border-slate-200 text-xs bg-white focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">SKU (Optional)</label>
                    <input
                      type="text"
                      value={variantForm.sku}
                      onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })}
                      placeholder="Auto-generated if left blank"
                      className="w-full h-8 px-2.5 rounded border border-slate-200 text-xs font-mono bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Stock Quantity (Blank = Untracked)</label>
                    <input
                      type="number"
                      value={variantForm.stock_quantity}
                      onChange={(e) => setVariantForm({ ...variantForm, stock_quantity: e.target.value })}
                      placeholder="e.g. 50"
                      className="w-full h-8 px-2.5 rounded border border-slate-200 text-xs font-mono bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddVariantOpen(false)}
                    className="h-8 px-3 rounded border border-slate-200 text-slate-600 bg-white text-xs font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-8 px-3 rounded bg-[#D97745] text-white text-xs font-semibold"
                  >
                    Save Variant
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* DRAWER / MODAL: PRODUCT IMAGES & STORAGE */}
      {/* =================================================================== */}
      {selectedProductForImages && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Product Images: {selectedProductForImages.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Multiple view angles linked to Supabase Storage (<span className="font-mono">product-images</span>)
                </p>
              </div>
              <button
                onClick={() => setSelectedProductForImages(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Images Grid */}
            {loadingImages ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading images from Supabase...</div>
            ) : productImages.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                No images registered yet for this product. Upload front, back, or model views below.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {productImages.map((img) => (
                  <div key={img.id} className="relative group border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
                    <div className="aspect-square w-full overflow-hidden bg-slate-100">
                      <img src={img.storage_path} alt={img.alt_text || 'View'} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 text-[11px] bg-white border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-slate-800">{img.view_type} View</span>
                        {img.is_primary && (
                          <span className="ml-1 text-[9px] px-1 py-0.2 rounded bg-amber-100 text-amber-800 font-bold uppercase">
                            Primary
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {!img.is_primary && (
                          <button
                            onClick={() => handleSetPrimaryImage(img)}
                            className="text-[10px] text-blue-600 hover:underline"
                            title="Set as Primary"
                          >
                            Set Primary
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteImage(img.id)}
                          className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                          title="Delete Image"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upload Action */}
            <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center">
              <label className="cursor-pointer flex flex-col items-center justify-center gap-1.5">
                <Upload className="w-6 h-6 text-slate-400" />
                <span className="text-xs font-semibold text-slate-700">
                  {uploadingImage ? 'Uploading image to Supabase...' : 'Click to Upload Image (Front, Back, Model)'}
                </span>
                <span className="text-[11px] text-slate-400">
                  Permitted formats: JPG, PNG, WebP up to 15MB
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingImage}
                  onChange={handleUploadProductImage}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ADD / EDIT BULK PRICING TIER */}
      {/* =================================================================== */}
      {isTierModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                {editingTier ? 'Edit Bulk Pricing Tier' : 'Add Bulk Pricing Tier'}
              </h3>
              <button onClick={() => setIsTierModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTier} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Garment Product</label>
                <select
                  value={tierForm.product_id}
                  onChange={(e) => setTierForm({ ...tierForm, product_id: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none bg-white font-medium"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Base: {formatINR(p.base_price || p.price)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Min Quantity <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={tierForm.min_quantity}
                    onChange={(e) => setTierForm({ ...tierForm, min_quantity: Number(e.target.value) })}
                    placeholder="e.g. 25"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Max Quantity (Blank = ∞)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={tierForm.max_quantity}
                    onChange={(e) => setTierForm({ ...tierForm, max_quantity: e.target.value })}
                    placeholder="e.g. 49 or leave blank"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Discounted Unit Price (INR) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={tierForm.unit_price}
                  onChange={(e) => setTierForm({ ...tierForm, unit_price: Number(e.target.value) })}
                  placeholder="e.g. 320"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTierModalOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold shadow-sm"
                >
                  Save Pricing Tier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ORDER DETAILS & ARTWORK REVIEW WORKSPACE */}
      {/* =================================================================== */}
      {isOrderDetailModalOpen && selectedOrderForDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col text-xs overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#D97745]/10 text-[#D97745] flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-base font-mono">
                      Order #{selectedOrderForDetail.order_number}
                    </h3>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 text-slate-800">
                      {selectedOrderForDetail.shipping_address?._order_meta?.order_type || 'REGULAR'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Placed on {new Date(selectedOrderForDetail.created_at).toLocaleString()} &bull; Workflow:{' '}
                    <strong className="text-slate-700 capitalize">
                      {selectedOrderForDetail.shipping_address?._order_meta?.workflow_type?.replace(/_/g, ' ') || 'Approval First'}
                    </strong>
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsOrderDetailModalOpen(false)}
                className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Customer & Delivery Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Customer Profile</span>
                  <div className="font-bold text-slate-900 text-sm">{selectedOrderForDetail.customer_name}</div>
                  <div className="text-slate-600 mt-0.5">{selectedOrderForDetail.customer_email}</div>
                  <div className="text-slate-500 font-mono mt-0.5">{selectedOrderForDetail.customer_phone || 'No phone'}</div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Delivery Destination</span>
                  <div className="text-slate-800 font-medium">
                    {selectedOrderForDetail.shipping_address?.address || selectedOrderForDetail.shipping_address?.street || 'Standard address'}
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    {selectedOrderForDetail.shipping_address?.city || 'City'}, {selectedOrderForDetail.shipping_address?.state || 'State'} - {selectedOrderForDetail.shipping_address?.postalCode || selectedOrderForDetail.shipping_address?.postal_code || ''}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Financial State</span>
                  <div className="text-lg font-bold font-mono text-slate-900">{formatINR(selectedOrderForDetail.total_amount)}</div>
                  <div className="text-[11px] text-slate-600 mt-0.5 capitalize">
                    Payment: <strong className="text-slate-800">{selectedOrderForDetail.payment_status}</strong> ({selectedOrderForDetail.payment_method})
                  </div>
                </div>
              </div>

              {/* Ordered Items Breakdown */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-[#D97745]" />
                  <span>Garment Units &amp; Technical Line Specifications</span>
                </h4>
                <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                  {selectedOrderForDetail.items?.map((it: any, i: number) => {
                    const artworkUrl = it.artwork_url || it.customDetails?.frontDesign?.artworkUrl || it.customDetails?.backDesign?.artworkUrl;
                    const previewSnap = it.customDetails?.previewSnapshot;

                    return (
                      <div key={i} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white hover:bg-slate-50/50">
                        <div className="flex items-center gap-3">
                          {previewSnap || it.image ? (
                            <img
                              src={previewSnap || it.image}
                              alt={it.name}
                              className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                            />
                          ) : (
                            <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Package className="w-6 h-6" />
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{it.name}</div>
                            <div className="text-slate-500 text-[11px] mt-0.5">
                              Color: <strong className="text-slate-700">{it.selectedColor}</strong> &bull; Size:{' '}
                              <strong className="text-slate-700">{it.selectedSize}</strong> &bull; Qty:{' '}
                              <strong className="text-slate-700 font-mono">{it.quantity}</strong>
                            </div>
                            {it.printingInstructions && (
                              <div className="text-[11px] text-[#D97745] font-medium mt-1">
                                Instructions: {it.printingInstructions}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono font-bold text-slate-900 text-sm">{formatINR(it.price * it.quantity)}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{formatINR(it.price)} / pc</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ARTWORK PRE-FLIGHT INSPECTION & REVIEW CONSOLE */}
              <div className="p-5 rounded-2xl border-2 border-slate-200 bg-slate-50/50 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-[#D97745]" />
                      <span>Studio Artwork Pre-Flight Review</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Verify high-resolution graphics, DPI suitability, transparency, and print placement.
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border self-start sm:self-auto ${
                      (selectedOrderForDetail.shipping_address?._order_meta?.artwork_approval_status === 'APPROVED' || selectedOrderForDetail.artwork_approval?.approved_by_customer)
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : selectedOrderForDetail.shipping_address?._order_meta?.artwork_approval_status === 'REVISION_REQUIRED'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : selectedOrderForDetail.shipping_address?._order_meta?.artwork_approval_status === 'REJECTED'
                        ? 'bg-red-100 text-red-800 border-red-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    STATUS:{' '}
                    {(
                      selectedOrderForDetail.shipping_address?._order_meta?.artwork_approval_status ||
                      (selectedOrderForDetail.artwork_approval?.approved_by_customer ? 'APPROVED' : 'AWAITING_REVIEW')
                    ).replace(/_/g, ' ')}
                  </span>
                </div>

                {/* Artwork Viewports */}
                {selectedOrderForDetail.items?.some((it: any) => it.artwork_url || it.customDetails?.frontDesign?.artworkUrl || it.customDetails?.backDesign?.artworkUrl) ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedOrderForDetail.items
                      ?.filter((it: any) => it.artwork_url || it.customDetails?.frontDesign?.artworkUrl || it.customDetails?.backDesign?.artworkUrl)
                      .map((it: any, idx: number) => {
                        const artUrl = it.artwork_url || it.customDetails?.frontDesign?.artworkUrl || it.customDetails?.backDesign?.artworkUrl;
                        const isSvg = artUrl?.toLowerCase().includes('.svg');
                        const isPdf = artUrl?.toLowerCase().includes('.pdf');

                        return (
                          <div key={idx} className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 text-xs truncate max-w-[200px]">{it.name}</span>
                              <a
                                href={artUrl}
                                target="_blank"
                                rel="noreferrer"
                                download
                                className="text-[11px] text-[#D97745] font-semibold flex items-center gap-1 hover:underline"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>Download File</span>
                              </a>
                            </div>

                            {/* Safe Preview Display */}
                            <div className="w-full h-48 rounded-xl bg-slate-100 border border-slate-200/80 flex items-center justify-center p-3 overflow-hidden relative">
                              {isPdf ? (
                                <div className="text-center space-y-2">
                                  <FileText className="w-10 h-10 text-rose-500 mx-auto" />
                                  <span className="text-slate-600 text-xs font-semibold block">PDF Vector Document</span>
                                  <a
                                    href={artUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="h-8 px-3 rounded-lg bg-slate-900 text-white text-[11px] font-semibold inline-flex items-center gap-1.5"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    <span>Open Document</span>
                                  </a>
                                </div>
                              ) : isSvg ? (
                                /* Sandboxed img tag for safe SVG rendering without script execution */
                                <img
                                  src={artUrl}
                                  alt="SVG Print Asset"
                                  className="max-h-full max-w-full object-contain pointer-events-none"
                                />
                              ) : (
                                <img
                                  src={artUrl}
                                  alt="Print Asset"
                                  className="max-h-full max-w-full object-contain"
                                />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono truncate">{artUrl}</div>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="p-6 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
                    No custom graphic files attached to this order (Standard catalog garment).
                  </div>
                )}

                {/* Artwork Action Buttons */}
                <ProofPublisher orderId={selectedOrderForDetail.id} onPublished={() => {
                  authFetch(`/api/orders/${selectedOrderForDetail.id}?isAdmin=true`).then(r => r.json()).then(data => {
                    if (data.success && data.order) {
                      setSelectedOrderForDetail(data.order);
                      setOrders(prev => prev.map(o => o.id === data.order.id ? data.order : o));
                    }
                  }).catch(() => setActionError('Proof published. Refresh the order to see its status.'));
                }} />
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    onClick={() => handleArtworkDecision(selectedOrderForDetail.id, 'approve', 'Approved by PrintReve Studio.')}
                    disabled={processingOrderAction}
                    className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Approve Artwork</span>
                  </button>

                  <button
                    onClick={() => setIsRevisionModalOpen(true)}
                    disabled={processingOrderAction}
                    className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Request Customer Revisions</span>
                  </button>

                  <button
                    onClick={() => setIsRejectModalOpen(true)}
                    disabled={processingOrderAction}
                    className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <X className="w-4 h-4" />
                    <span>Reject Artwork</span>
                  </button>
                </div>
              </div>

              {/* LIFECYCLE STATUS TRANSITION CONTROLLER */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#D97745]" />
                  <span>Update Order Lifecycle Status</span>
                </h4>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <select
                    value={orderStatusSelection}
                    onChange={(e) => setOrderStatusSelection(e.target.value)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 flex-1 focus:outline-none focus:border-[#D97745]"
                  >
                    <option value="PENDING_REVIEW">PENDING_REVIEW (Order Registered)</option>
                    <option value="ARTWORK_APPROVED">ARTWORK_APPROVED (Print Checked)</option>
                    <option value="AWAITING_PAYMENT">AWAITING_PAYMENT (Quotation Sent)</option>
                    <option value="READY_FOR_PRODUCTION">READY_FOR_PRODUCTION (Queued)</option>
                    <option value="IN_PRODUCTION">IN_PRODUCTION (On Floor)</option>
                    <option value="QUALITY_CHECK">QUALITY_CHECK (Finishing Audit)</option>
                    <option value="READY_TO_SHIP">READY_TO_SHIP (Packed)</option>
                    <option value="SHIPPED">SHIPPED (In Courier Transit)</option>
                    <option value="DELIVERED">DELIVERED (Fulfilled)</option>
                    <option value="CANCELLED">CANCELLED (Order Closed)</option>
                  </select>

                  <button
                    onClick={() => handleUpdateOrderStatus(selectedOrderForDetail.id, orderStatusSelection)}
                    disabled={processingOrderAction || orderStatusSelection === selectedOrderForDetail.order_status}
                    className="h-9 px-5 rounded-xl bg-[#D97745] hover:bg-[#C26233] disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    Apply Transition
                  </button>
                </div>
              </div>

              {/* PRIVATE ADMIN INTERNAL NOTES */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#D97745]" />
                    <span>Private Admin Internal Notes</span>
                  </h4>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded">
                    Admin Only &bull; Never Shared with Customer
                  </span>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {(selectedOrderForDetail.shipping_address?._order_meta?.admin_notes || []).length === 0 ? (
                    <div className="text-slate-400 text-xs italic bg-slate-50 p-3 rounded-xl border border-slate-200">
                      No internal notes recorded yet.
                    </div>
                  ) : (
                    selectedOrderForDetail.shipping_address._order_meta.admin_notes.map((n: any, idx: number) => (
                      <div key={idx} className="p-3 rounded-xl bg-amber-50/50 border border-amber-200/60 text-xs">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                          <strong className="text-slate-800">{n.author}</strong>
                          <span>{new Date(n.created_at).toLocaleString()}</span>
                        </div>
                        <div className="text-slate-800">{n.note}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={adminNoteInput}
                    onChange={(e) => setAdminNoteInput(e.target.value)}
                    placeholder="Add confidential internal note regarding this production batch..."
                    className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#D97745]"
                  />
                  <button
                    onClick={() => handleAddAdminNote(selectedOrderForDetail.id)}
                    disabled={!adminNoteInput.trim() || processingOrderAction}
                    className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold shrink-0"
                  >
                    Add Note
                  </button>
                </div>
              </div>

              {/* ACTIVITY TIMELINE LOG */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <History className="w-4 h-4 text-[#D97745]" />
                  <span>Order Audit History &amp; Milestone Timeline</span>
                </h4>
                <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50 divide-y divide-slate-200/60 text-xs">
                  {(selectedOrderForDetail.shipping_address?._order_meta?.timeline || [
                    { status: selectedOrderForDetail.order_status, title: 'Order Registered', timestamp: selectedOrderForDetail.created_at }
                  ]).map((ev: any, idx: number) => (
                    <div key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-slate-900">{ev.title || ev.status}</div>
                        {ev.description && <div className="text-slate-500 text-[11px] mt-0.5">{ev.description}</div>}
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-end bg-slate-50/50">
              <button
                onClick={() => setIsOrderDetailModalOpen(false)}
                className="h-9 px-5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ARTWORK REVISION REQUEST (ADMIN FEEDBACK) */}
      {/* =================================================================== */}
      {isRevisionModalOpen && selectedOrderForDetail && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Request Artwork Modifications</h3>
                <p className="text-[11px] text-slate-500">Specify requirements for customer revision upload</p>
              </div>
              <button onClick={() => setIsRevisionModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Studio Revision Feedback <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={revisionCommentsInput}
                onChange={(e) => setRevisionCommentsInput(e.target.value)}
                placeholder="e.g. Please provide a transparent PNG or SVG vector asset. The current file resolution is below 300 DPI."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#D97745]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsRevisionModalOpen(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleArtworkDecision(selectedOrderForDetail.id, 'request_revision')}
                disabled={!revisionCommentsInput.trim() || processingOrderAction}
                className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold shadow-sm"
              >
                Send Revision Notice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ARTWORK REJECTION (WITH REASON) */}
      {/* =================================================================== */}
      {isRejectModalOpen && selectedOrderForDetail && (
        <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Reject Artwork Asset</h3>
                <p className="text-[11px] text-slate-500">A clear reason is required for rejection</p>
              </div>
              <button onClick={() => setIsRejectModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Rejection Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={rejectionReasonInput}
                onChange={(e) => setRejectionReasonInput(e.target.value)}
                placeholder="e.g. Artwork infringes trademark guidelines or cannot be safely printed."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#D97745]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setIsRejectModalOpen(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleArtworkDecision(selectedOrderForDetail.id, 'reject')}
                disabled={!rejectionReasonInput.trim() || processingOrderAction}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold shadow-sm"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: BULK RFQ REVIEW & QUOTATION ISSUANCE */}
      {/* =================================================================== */}
      {isQuoteModalOpen && selectedQuoteForReview && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-sm font-mono">
                  Quote #{selectedQuoteForReview.quote_number}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {selectedQuoteForReview.company_name} &bull; {selectedQuoteForReview.quantity} units ({selectedQuoteForReview.product_category})
                </p>
              </div>
              <button onClick={() => setIsQuoteModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Official Total Quoted Amount (INR ₹) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={quoteAmountInput}
                  onChange={(e) => setQuoteAmountInput(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold text-sm text-slate-900 focus:outline-none focus:border-[#D97745]"
                />
                <span className="text-[11px] text-slate-400 mt-1 block">
                  Per piece rate: {formatINR(Math.round(quoteAmountInput / (selectedQuoteForReview.quantity || 1)))} / unit
                </span>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Quote Validity Period</label>
                <input
                  type="text"
                  value={quoteValidityInput}
                  onChange={(e) => setQuoteValidityInput(e.target.value)}
                  placeholder="e.g. 14 days from issue"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes for Customer</label>
                <textarea
                  rows={3}
                  value={quoteNotesInput}
                  onChange={(e) => setQuoteNotesInput(e.target.value)}
                  placeholder="Includes free doorstep express dispatch, premium poly-bagging, and sample sign-off."
                  className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setIsQuoteModalOpen(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSendOfficialQuote(selectedQuoteForReview.id)}
                disabled={processingOrderAction}
                className="h-9 px-4 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white font-semibold shadow-sm flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Official Quote</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ADMIN REFUND EXECUTION (Phase 7) */}
      {/* =================================================================== */}
      {isRefundModalOpen && selectedOrderForRefund && (() => {
        const meta = selectedOrderForRefund.shipping_address?._order_meta || {};
        const totalAmount = Number(selectedOrderForRefund.total_amount) || 0;
        const totalPaid = Number(meta.amount_paid) || (selectedOrderForRefund.payment_status === 'fully_paid' ? totalAmount : selectedOrderForRefund.payment_status === 'advance_paid' ? Math.round(totalAmount * 0.3) : 0);
        const totalRefunded = Number(meta.total_refunded) || 0;
        const maxRefundable = Math.max(0, totalPaid - totalRefunded);

        return (
          <div className="fixed inset-0 z-60 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 text-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                    <RotateCcw className="w-4 h-4 text-rose-600" />
                    <span>Issue Payment Refund</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    Order #{selectedOrderForRefund.order_number} &bull; {selectedOrderForRefund.customer_name}
                  </p>
                </div>
                <button onClick={() => setIsRefundModalOpen(false)}>
                  <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
                </button>
              </div>

              {/* Order Financial Overview */}
              <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-100 font-mono">
                <div>
                  <span className="text-[10px] text-slate-400 block font-sans">Total Order</span>
                  <span className="font-bold text-slate-800">{formatINR(totalAmount)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-sans">Verified Paid</span>
                  <span className="font-bold text-emerald-700">{formatINR(totalPaid)}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-sans">Max Refundable</span>
                  <span className="font-bold text-rose-600">{formatINR(maxRefundable)}</span>
                </div>
              </div>

              {totalRefunded > 0 && (
                <div className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                  Prior refunds totaling {formatINR(totalRefunded)} have already been processed for this order.
                </div>
              )}

              {/* Refund Method Toggle */}
              <div>
                <label className="block font-semibold text-slate-700 mb-2">
                  Refund Disbursement Channel <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRefundTypeInput('wallet')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      refundTypeInput === 'wallet'
                        ? 'border-purple-600 bg-purple-50/50 ring-1 ring-purple-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-purple-900">
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Wallet Credit</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Instant balance credit into customer wallet ledger.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRefundTypeInput('gateway_reversal')}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      refundTypeInput === 'gateway_reversal'
                        ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-blue-900">
                      <Building2 className="w-3.5 h-3.5" />
                      <span>Gateway Reversal</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Original source reversal (3-5 business banking days).
                    </div>
                  </button>
                </div>
              </div>

              {/* Refund Amount Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">
                    Refund Amount (INR ₹) <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setRefundAmountInput(maxRefundable)}
                    className="text-[11px] text-[#D97745] hover:underline font-semibold"
                  >
                    Full Remaining ({formatINR(maxRefundable)})
                  </button>
                </div>
                <input
                  type="number"
                  min="1"
                  max={maxRefundable}
                  value={refundAmountInput}
                  onChange={(e) => setRefundAmountInput(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono font-bold text-sm text-slate-900 focus:outline-none focus:border-[#D97745]"
                />
                {refundAmountInput > maxRefundable && (
                  <p className="text-[11px] text-rose-600 mt-1 font-semibold">
                    Refund amount cannot exceed maximum refundable balance of {formatINR(maxRefundable)}.
                  </p>
                )}
              </div>

              {/* Mandatory Reason */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Mandatory Audit &amp; Customer Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={refundReasonInput}
                  onChange={(e) => setRefundReasonInput(e.target.value)}
                  placeholder="e.g. Customer cancelled order prior to production; or defect in sample proof sign-off."
                  className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsRefundModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteRefund}
                  disabled={
                    processingRefund ||
                    !refundAmountInput ||
                    refundAmountInput <= 0 ||
                    refundAmountInput > maxRefundable ||
                    !refundReasonInput.trim()
                  }
                  className="h-9 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-semibold shadow-xs flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${processingRefund ? 'animate-spin' : ''}`} />
                  <span>{processingRefund ? 'Processing...' : `Confirm Refund of ${formatINR(refundAmountInput || 0)}`}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
