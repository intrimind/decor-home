import React, { useState, useRef, useEffect } from 'react';
import { 
  Lock, 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  RotateCcw, 
  AlertTriangle, 
  Image as ImageIcon,
  Upload,
  Check,
  Star,
  Loader2,
  Link as LinkIcon,
  ArrowLeft,
  LogOut,
  ExternalLink,
  Search,
  Package,
  Layers,
  Phone,
  Eye,
  Sparkles,
  MapPin,
  Tag,
  KeyRound,
  EyeOff,
  ArrowUp
} from 'lucide-react';
import { Product, StoreSettings, Category, BadgeType, LookbookScene, LookbookHotspot } from '../types';
import { CATEGORIES } from './Catalog';
import { 
  saveProductToSupabase, 
  deleteProductFromSupabase, 
  saveStoreSettingsToSupabase, 
  resetCatalogToDefault,
  saveLookbookToSupabase,
  deleteLookbookFromSupabase,
  uploadImageToStorage,
  signInAdmin,
  signOutAdmin,
  getAdminSession,
  onAdminAuthChange,
  ensureInitialSeedOnAdminLogin,
  updateAdminPassword,
  sendAdminPasswordReset,
  resolveAdminLoginEmail
} from '../supabase';
import { processImageFile } from '../utils/imageUtils';

interface AdminPageProps {
  products: Product[];
  settings: StoreSettings;
  lookbooks: LookbookScene[];
  onRefreshData: () => void;
  onNavigatePublic: () => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({
  products,
  settings,
  lookbooks,
  onRefreshData,
  onNavigatePublic,
}) => {
  // Authentication State (Supabase Auth)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [currentUserEmail, setCurrentUserEmail] = useState<string>('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [resetEmailSent, setResetEmailSent] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);

  // Change Password State (Inside Admin)
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Active Tab: 'products' | 'lookbooks' | 'settings' | 'reset'
  const [activeTab, setActiveTab] = useState<'products' | 'lookbooks' | 'settings' | 'reset'>('products');

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Lookbook Editing / Adding State
  const [editingLookbook, setEditingLookbook] = useState<LookbookScene | null>(null);
  const [isAddingLookbook, setIsAddingLookbook] = useState(false);
  const [lookbookForm, setLookbookForm] = useState<Partial<LookbookScene>>({
    title: '',
    subtitle: '',
    description: '',
    image: '',
    productIds: [],
    hotspots: []
  });

  const lookbookFileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessingLookbookImage, setIsProcessingLookbookImage] = useState(false);
  const [showLookbookUrlInput, setShowLookbookUrlInput] = useState(false);
  const [lookbookUrlInput, setLookbookUrlInput] = useState('');
  
  // Hotspot addition state
  const [pendingHotspotPos, setPendingHotspotPos] = useState<{ x: number; y: number } | null>(null);
  const [selectedHotspotProductId, setSelectedHotspotProductId] = useState<string>('');
  const [hotspotCustomLabel, setHotspotCustomLabel] = useState<string>('');

  // Search filter inside admin products table
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('tous');
  const [statusFilter, setStatusFilter] = useState<'tous' | 'in-stock' | 'on-order' | 'hidden'>('tous');

  // Product Editing / Adding State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [targetScrollProductId, setTargetScrollProductId] = useState<string | null>(null);
  const [highlightedProductId, setHighlightedProductId] = useState<string | null>(null);
  const savedProductListScrollRef = useRef<number | null>(null);
  const [productForm, setProductForm] = useState<Partial<Product>>({
    title: '',
    category: 'luminaires',
    price: undefined,
    currency: 'DZD',
    dimensions: '',
    material: '',
    description: '',
    badge: 'aucun',
    inStock: true,
    hidden: false,
    reference: '',
    images: [],
    instagramReelUrl: '',
    tiktokVideoUrl: '',
    featured: false,
  });

  // Local file upload states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Store Settings Form State
  const [settingsForm, setSettingsForm] = useState<StoreSettings>({ ...settings });
  const showroomFileInputRef = useRef<HTMLInputElement>(null);
  const heroFileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessingSiteImage, setIsProcessingSiteImage] = useState<'hero' | 'showroom' | null>(null);

  const scrollToAdminSection = (
    elementId: string,
    gap = 20,
    behavior: ScrollBehavior = 'auto'
  ) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    const headerEl = document.getElementById('admin-sticky-header');
    const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 72;
    const targetY = el.getBoundingClientRect().top + window.scrollY - headerHeight - gap;
    window.scrollTo({ top: Math.max(0, targetY), behavior });
  };

  useEffect(() => {
    setSettingsForm({ ...settings });
  }, [settings]);

  // Open dashboard directly at the navigation/catalog section (skip KPI cards above)
  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = window.setTimeout(() => {
      if (!isAddingNew && !editingProduct && !isAddingLookbook && !editingLookbook) {
        scrollToAdminSection('admin-tabs-bar', 20, 'auto');
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated]);

  // Open product form directly at the top of the form below sticky header
  useEffect(() => {
    if (!isAuthenticated || activeTab !== 'products' || (!isAddingNew && !editingProduct)) {
      return;
    }
    const timer = window.setTimeout(() => {
      scrollToAdminSection('admin-product-form', 20, 'auto');
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, activeTab, isAddingNew, editingProduct]);

  // Open lookbook form directly at the top of the form below sticky header
  useEffect(() => {
    if (!isAuthenticated || activeTab !== 'lookbooks' || (!isAddingLookbook && !editingLookbook)) {
      return;
    }
    const timer = window.setTimeout(() => {
      scrollToAdminSection('admin-lookbook-form', 20, 'auto');
    }, 40);
    return () => window.clearTimeout(timer);
  }, [isAuthenticated, activeTab, isAddingLookbook, editingLookbook]);

  // After saving or cancelling an article, return cleanly to the catalog/article level
  useEffect(() => {
    if (activeTab !== 'products' || isAddingNew || editingProduct || !targetScrollProductId) {
      return;
    }

    const timer = window.setTimeout(() => {
      const rowIndex = filteredProducts.findIndex((p) => p.id === targetScrollProductId);
      if (rowIndex >= 0 && rowIndex <= 2) {
        scrollToAdminSection('admin-tabs-bar', 20, 'auto');
      } else {
        const rowEl = document.getElementById(`admin-product-row-${targetScrollProductId}`);
        if (rowEl) {
          rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          scrollToAdminSection('admin-tabs-bar', 20, 'auto');
        }
      }
      setTargetScrollProductId(null);
    }, 80);

    return () => window.clearTimeout(timer);
  }, [activeTab, isAddingNew, editingProduct, targetScrollProductId, products]);

  useEffect(() => {
    if (!highlightedProductId) return;
    const timer = window.setTimeout(() => {
      setHighlightedProductId(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [highlightedProductId]);

  useEffect(() => {
    getAdminSession().then(async (session) => {
      if (session) {
        setIsAuthenticated(true);
        setCurrentUserEmail(session.user?.email || '');
        try {
          const seeded = await ensureInitialSeedOnAdminLogin();
          if (seeded) onRefreshData();
        } catch (err) {
          console.warn('Initial seed check:', err);
        }
      }
    });

    const unsub = onAdminAuthChange((session, event) => {
      setIsAuthenticated(Boolean(session));
      setCurrentUserEmail(session?.user?.email || '');
      if (event === 'PASSWORD_RECOVERY') {
        setActiveTab('reset');
        setPasswordFeedback({
          message: 'Lien de récupération validé : choisissez votre nouveau mot de passe ci-dessous.',
          type: 'success',
        });
      }
    });

    return () => unsub();
  }, []);

  // Handle Login via Supabase Auth
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setAuthError(null);
    setResetEmailSent(null);
    try {
      await signInAdmin(adminEmail, adminPassword);
      setIsAuthenticated(true);
      try {
        const seeded = await ensureInitialSeedOnAdminLogin();
        if (seeded) onRefreshData();
      } catch (seedErr) {
        console.warn('Seed error:', seedErr);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('SUPABASE_NOT_CONFIGURED')) {
        setAuthError('Supabase non configuré : vérifiez les variables d’environnement.');
      } else {
        setAuthError('Nom d’utilisateur ou mot de passe incorrect.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handle Forgot Password (send Supabase reset email)
  const handleForgotPassword = async () => {
    if (!adminEmail.trim()) {
      setAuthError("Saisissez d'abord votre nom d'utilisateur ou email ci-dessus.");
      return;
    }
    setIsSendingReset(true);
    setAuthError(null);
    setResetEmailSent(null);
    try {
      const targetEmail = resolveAdminLoginEmail(adminEmail);
      await sendAdminPasswordReset(adminEmail);
      setResetEmailSent(`Un lien de réinitialisation vient d'être envoyé à ${targetEmail}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('rate limit')) {
        setAuthError('Veuillez patienter quelques instants avant de renvoyer un e-mail.');
      } else {
        setAuthError("Impossible d'envoyer l'e-mail de réinitialisation. Vérifiez l'identifiant.");
      }
    } finally {
      setIsSendingReset(false);
    }
  };

  // Handle Change Password while logged in
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword.length < 6) {
      setPasswordFeedback({
        message: 'Le mot de passe doit contenir au moins 6 caractères.',
        type: 'error',
      });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordFeedback({
        message: 'Les deux mots de passe ne correspondent pas.',
        type: 'error',
      });
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updateAdminPassword(newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordFeedback({
        message: 'Mot de passe administrateur mis à jour avec succès !',
        type: 'success',
      });
      showNotification('Mot de passe mis à jour avec succès !');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setPasswordFeedback({
        message: msg.includes('same_password')
          ? 'Le nouveau mot de passe doit être différent de l’ancien.'
          : 'Erreur lors de la mise à jour du mot de passe. Reconnectez-vous puis réessayez.',
        type: 'error',
      });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogout = async () => {
    await signOutAdmin();
    setIsAuthenticated(false);
    setCurrentUserEmail('');
    setAdminEmail('');
    setAdminPassword('');
    setAuthError(null);
    setResetEmailSent(null);
    setIsAddingNew(false);
    setEditingProduct(null);
    setIsAddingLookbook(false);
    setEditingLookbook(null);
    setActiveTab('products');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), type === 'error' ? 6500 : 3500);
  };

  const getSaveErrorMessage = (err: unknown, fallback: string) => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('STORAGE_ERROR') || msg.toLowerCase().includes('bucket')) {
      return "Stockage photo 'decor-images' non configuré ou accès refusé dans Supabase.";
    }
    if (msg.includes('permission denied') || msg.includes('42501') || msg.toLowerCase().includes('row-level security')) {
      return 'Accès refusé par Supabase : vérifiez votre connexion admin et les règles SQL.';
    }
    if (msg.includes('offline') || msg.includes('network') || msg.includes('Failed to fetch')) {
      return 'Connexion au serveur impossible. Vérifiez votre réseau ou désactivez votre bloqueur.';
    }
    return fallback;
  };

  // Start adding a new product
  const startAddNew = () => {
    savedProductListScrollRef.current = window.scrollY;
    setIsAddingNew(true);
    setEditingProduct(null);
    setProductForm({
      title: '',
      category: 'luminaires',
      price: undefined,
      currency: 'DZD',
      dimensions: '',
      material: '',
      description: '',
      badge: 'nouveaute',
      inStock: true,
      hidden: false,
      reference: '',
      images: [],
      instagramReelUrl: '',
      tiktokVideoUrl: '',
      featured: false,
    });
  };

  // Start editing existing product
  const startEditProduct = (prod: Product) => {
    savedProductListScrollRef.current = window.scrollY;
    setEditingProduct(prod);
    setIsAddingNew(false);
    setProductForm({
      ...prod,
      hidden: Boolean(prod.hidden),
      price: prod.price > 0 ? prod.price : undefined,
      images: prod.images ? [...prod.images] : []
    });
  };

  // Cancel adding/editing and return to the originating position
  const cancelProductForm = () => {
    const editedId = editingProduct?.id || null;
    const prevScroll = savedProductListScrollRef.current;
    setIsAddingNew(false);
    setEditingProduct(null);
    if (editedId) {
      setTargetScrollProductId(editedId);
      setHighlightedProductId(editedId);
    } else {
      window.setTimeout(() => {
        if (prevScroll !== null && prevScroll > 0) {
          window.scrollTo({ top: prevScroll, behavior: 'auto' });
        } else {
          scrollToAdminSection('admin-tabs-bar', 20, 'auto');
        }
      }, 60);
    }
    savedProductListScrollRef.current = null;
  };

  // Handle file uploads from PC or Mobile
  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setIsProcessingImages(true);
    try {
      const processedUrls: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.type.startsWith('image/')) {
          const dataUrl = await processImageFile(file, 1200, 1200, 0.8, 280_000);
          const publicUrl = await uploadImageToStorage(dataUrl, 'products');
          processedUrls.push(publicUrl);
        }
      }

      if (processedUrls.length > 0) {
        const currentImages = productForm.images || [];
        setProductForm(prev => ({
          ...prev,
          images: [...currentImages, ...processedUrls]
        }));
        showNotification(`${processedUrls.length} photo(s) téléversée(s) avec succès !`);
      }
    } catch (err) {
      console.error(err);
      showNotification(getSaveErrorMessage(err, "Erreur lors de l'envoi des photos"), 'error');
    } finally {
      setIsProcessingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  // Add image via URL (optional fallback)
  const handleAddImageUrl = () => {
    if (newImageUrl.trim()) {
      const currentImages = productForm.images || [];
      setProductForm(prev => ({
        ...prev,
        images: [...currentImages, newImageUrl.trim()]
      }));
      setNewImageUrl('');
      showNotification("Lien d'image ajouté");
    }
  };

  // Set an image as primary (move to index 0)
  const handleSetPrimary = (index: number) => {
    const current = [...(productForm.images || [])];
    if (index > 0 && index < current.length) {
      const [selected] = current.splice(index, 1);
      current.unshift(selected);
      setProductForm(prev => ({ ...prev, images: current }));
      showNotification('Photo principale mise à jour');
    }
  };

  // Remove an image from product form
  const handleRemoveImage = (indexToRemove: number) => {
    const current = productForm.images || [];
    setProductForm(prev => ({
      ...prev,
      images: current.filter((_, idx) => idx !== indexToRemove)
    }));
  };

  // Save product (create or update)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.title || !productForm.category) {
      showNotification('Veuillez remplir le titre et la catégorie', 'error');
      return;
    }

    try {
      const parsedPrice =
        productForm.price !== undefined &&
        productForm.price !== null &&
        String(productForm.price).trim() !== ''
          ? Number(productForm.price) || 0
          : 0;

      const finalProduct: Product = {
        id: editingProduct ? editingProduct.id : `dh-${Date.now()}`,
        title: productForm.title || 'Nouvelle Pièce',
        category: (productForm.category as Category) || 'luminaires',
        price: parsedPrice,
        currency: 'DZD',
        dimensions: (productForm.dimensions || '').trim(),
        material: (productForm.material || '').trim(),
        description: (productForm.description || '').trim(),
        badge: (productForm.badge as BadgeType) || 'aucun',
        inStock: productForm.inStock ?? true,
        hidden: Boolean(productForm.hidden),
        reference: (productForm.reference || '').trim(),
        images: productForm.images && productForm.images.length > 0 
          ? productForm.images 
          : ['/assets/images/hero_decor_home_salon_1793732697943.jpg'],
        instagramReelUrl: productForm.instagramReelUrl || '',
        tiktokVideoUrl: productForm.tiktokVideoUrl || '',
        featured: productForm.featured || false,
        createdAt: editingProduct?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await saveProductToSupabase(finalProduct);
      showNotification(
        editingProduct 
          ? 'Pièce mise à jour avec succès dans le catalogue !' 
          : 'Nouvelle pièce ajoutée avec succès au catalogue !'
      );
      if (!editingProduct) {
        setSearchQuery('');
        setCategoryFilter('tous');
        setStatusFilter('tous');
      } else {
        if (categoryFilter !== 'tous' && categoryFilter !== finalProduct.category) {
          setCategoryFilter('tous');
        }
        setStatusFilter('tous');
      }
      savedProductListScrollRef.current = null;
      setTargetScrollProductId(finalProduct.id);
      setHighlightedProductId(finalProduct.id);
      setIsAddingNew(false);
      setEditingProduct(null);
      onRefreshData();
    } catch (err) {
      console.error(err);
      showNotification(getSaveErrorMessage(err, "Erreur de synchronisation avec le serveur lors de l'enregistrement."), 'error');
    }
  };

  // Delete product
  const handleDeleteProduct = async (productId: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer définitivement cette pièce du catalogue showroom ?')) {
      try {
        await deleteProductFromSupabase(productId);
        showNotification('Produit supprimé du catalogue');
        onRefreshData();
      } catch (err) {
        console.error(err);
        showNotification(getSaveErrorMessage(err, 'Erreur lors de la suppression'), 'error');
      }
    }
  };

  // Change visibility / stock status directly in table
  const handleChangeProductStatus = async (
    prod: Product,
    nextStatus: 'in-stock' | 'on-order' | 'hidden'
  ) => {
    try {
      const updated: Product = {
        ...prod,
        inStock: nextStatus === 'in-stock',
        hidden: nextStatus === 'hidden',
        updatedAt: new Date().toISOString(),
      };
      await saveProductToSupabase(updated);
      const label =
        nextStatus === 'in-stock'
          ? 'Pièce marquée En Stock (visible sur le site)'
          : nextStatus === 'on-order'
          ? 'Pièce marquée Sur Commande (visible sur le site)'
          : 'Pièce masquée aux visiteurs (conservée dans l’admin)';
      showNotification(label);
      onRefreshData();
    } catch (err) {
      console.error(err);
      showNotification(getSaveErrorMessage(err, 'Erreur mise à jour statut'), 'error');
    }
  };

  // Upload site image (Hero or Showroom) from PC or Mobile
  const handleSiteImageFile = async (target: 'hero' | 'showroom', files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessingSiteImage(target);
    try {
      const processed = await processImageFile(files[0], 1440, 960, 0.82, 350_000);
      const publicUrl = await uploadImageToStorage(processed, 'site');
      setSettingsForm(prev => ({
        ...prev,
        [target === 'hero' ? 'heroImage' : 'showroomImage']: publicUrl
      }));
      showNotification(
        target === 'showroom'
          ? 'Photo du Showroom importée ! Cliquez sur Enregistrer pour publier.'
          : 'Photo d\'accueil importée ! Cliquez sur Enregistrer pour publier.'
      );
    } catch (err) {
      console.error(err);
      showNotification(getSaveErrorMessage(err, "Impossible d'envoyer l'image sélectionnée"), 'error');
    } finally {
      setIsProcessingSiteImage(null);
      if (showroomFileInputRef.current) showroomFileInputRef.current.value = '';
      if (heroFileInputRef.current) heroFileInputRef.current.value = '';
    }
  };

  // Save store settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveStoreSettingsToSupabase(settingsForm);
      showNotification('Coordonnées et images enregistrées avec succès !');
      onRefreshData();
    } catch (err) {
      console.error(err);
      showNotification(getSaveErrorMessage(err, 'Erreur lors de la synchronisation des paramètres avec le serveur.'), 'error');
    }
  };

  // Reset database with default 20 items
  const handleResetCatalog = async () => {
    if (window.confirm('Voulez-vous réinitialiser le catalogue avec les 20 articles de référence officiels de Décor Home ?')) {
      try {
        await resetCatalogToDefault();
        showNotification('Catalogue réinitialisé avec succès avec les 20 pièces de référence !');
        onRefreshData();
      } catch (err) {
        console.error(err);
        showNotification('Erreur lors de la réinitialisation', 'error');
      }
    }
  };

  // Start adding new lookbook
  const startAddNewLookbook = () => {
    setIsAddingLookbook(true);
    setEditingLookbook(null);
    setLookbookForm({
      title: '',
      subtitle: '',
      description: '',
      image: '',
      productIds: [],
      hotspots: []
    });
    setPendingHotspotPos(null);
    setSelectedHotspotProductId('');
    setHotspotCustomLabel('');
  };

  // Start editing existing lookbook
  const startEditLookbook = (scene: LookbookScene) => {
    setEditingLookbook(scene);
    setIsAddingLookbook(false);
    setLookbookForm({
      ...scene,
      productIds: scene.productIds ? [...scene.productIds] : [],
      hotspots: scene.hotspots ? [...scene.hotspots] : []
    });
    setPendingHotspotPos(null);
    setSelectedHotspotProductId('');
    setHotspotCustomLabel('');
  };

  // Handle Lookbook Image upload from PC / Mobile
  const handleLookbookImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessingLookbookImage(true);
    try {
      const file = files[0];
      const processed = await processImageFile(file, 1600, 1200, 0.82, 400_000);
      const publicUrl = await uploadImageToStorage(processed, 'lookbooks');
      setLookbookForm(prev => ({
        ...prev,
        image: publicUrl
      }));
      showNotification('Photo d\'ambiance téléversée avec succès !');
    } catch (err) {
      console.error(err);
      showNotification(getSaveErrorMessage(err, 'Impossible de charger cette image'), 'error');
    } finally {
      setIsProcessingLookbookImage(false);
      if (lookbookFileInputRef.current) {
        lookbookFileInputRef.current.value = '';
      }
    }
  };

  // Add Lookbook Image URL fallback
  const handleAddLookbookImageUrl = () => {
    if (lookbookUrlInput.trim()) {
      setLookbookForm(prev => ({
        ...prev,
        image: lookbookUrlInput.trim()
      }));
      setLookbookUrlInput('');
      setShowLookbookUrlInput(false);
      showNotification('Image d\'ambiance enregistrée !');
    }
  };

  // Toggle tagged product in Lookbook
  const handleToggleLookbookProduct = (prodId: string) => {
    const current = lookbookForm.productIds || [];
    if (current.includes(prodId)) {
      setLookbookForm(prev => ({
        ...prev,
        productIds: current.filter(id => id !== prodId),
        hotspots: (prev.hotspots || []).filter(h => h.productId !== prodId)
      }));
    } else {
      setLookbookForm(prev => ({
        ...prev,
        productIds: [...current, prodId]
      }));
    }
  };

  // Click on image to position a hotspot
  const handleLookbookImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setPendingHotspotPos({ x: Math.max(2, Math.min(98, x)), y: Math.max(2, Math.min(98, y)) });
  };

  // Add Hotspot
  const handleAddHotspot = () => {
    if (!pendingHotspotPos) {
      showNotification('Cliquez sur la photo pour positionner la pastille', 'error');
      return;
    }
    if (!selectedHotspotProductId) {
      showNotification('Veuillez sélectionner le produit à associer à cette pastille', 'error');
      return;
    }

    const linkedProduct = products.find(p => p.id === selectedHotspotProductId);
    const label = hotspotCustomLabel.trim() || linkedProduct?.title || 'Pièce du Showroom';

    const newHs: LookbookHotspot = {
      id: `hs-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      x: pendingHotspotPos.x,
      y: pendingHotspotPos.y,
      productId: selectedHotspotProductId,
      label
    };

    // Ensure the product is in productIds
    const currentProductIds = lookbookForm.productIds || [];
    const updatedProductIds = currentProductIds.includes(selectedHotspotProductId)
      ? currentProductIds
      : [...currentProductIds, selectedHotspotProductId];

    setLookbookForm(prev => ({
      ...prev,
      productIds: updatedProductIds,
      hotspots: [...(prev.hotspots || []), newHs]
    }));

    setPendingHotspotPos(null);
    setSelectedHotspotProductId('');
    setHotspotCustomLabel('');
    showNotification('Pastille interactive "Shop the Look" ajoutée !');
  };

  // Remove Hotspot
  const handleRemoveHotspot = (hsId: string) => {
    setLookbookForm(prev => ({
      ...prev,
      hotspots: (prev.hotspots || []).filter(h => h.id !== hsId)
    }));
    showNotification('Pastille supprimée');
  };

  // Save Lookbook
  const handleSaveLookbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookbookForm.title || !lookbookForm.title.trim()) {
      showNotification('Veuillez donner un titre à votre Lookbook', 'error');
      return;
    }
    if (!lookbookForm.image) {
      showNotification('Veuillez ajouter une photo pour cette ambiance', 'error');
      return;
    }

    try {
      const mergedProductIds = Array.from(
        new Set([
          ...(lookbookForm.productIds || []),
          ...(lookbookForm.hotspots || []).map((h) => h.productId).filter(Boolean),
        ])
      );

      const finalScene: LookbookScene = {
        id: editingLookbook ? editingLookbook.id : `scene-${Date.now()}`,
        title: lookbookForm.title.trim(),
        subtitle: lookbookForm.subtitle?.trim() || 'Ambiance Décor Home',
        description: lookbookForm.description?.trim() || 'Mise en scène exclusive au showroom Décor Home.',
        image: lookbookForm.image,
        productIds: mergedProductIds,
        hotspots: lookbookForm.hotspots || []
      };

      await saveLookbookToSupabase(finalScene);
      showNotification('Ambiance Lookbook enregistrée avec succès !');
      setIsAddingLookbook(false);
      setEditingLookbook(null);
      onRefreshData();
      window.setTimeout(() => {
        scrollToAdminSection('admin-tabs-bar', 20, 'auto');
      }, 60);
    } catch (err) {
      console.error(err);
      showNotification(getSaveErrorMessage(err, "Erreur de synchronisation lors de l'enregistrement du Lookbook."), 'error');
    }
  };

  // Delete Lookbook
  const handleDeleteLookbook = async (sceneId: string, sceneTitle: string) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le Lookbook "${sceneTitle}" ?`)) {
      try {
        await deleteLookbookFromSupabase(sceneId);
        showNotification('Lookbook supprimé');
        onRefreshData();
      } catch (err) {
        console.error(err);
        showNotification(getSaveErrorMessage(err, 'Erreur lors de la suppression'), 'error');
      }
    }
  };

  // Filtered products list in table (newest added/modified first)
  const filteredProducts = products
    .filter(item => {
      const matchesCat = categoryFilter === 'tous' || item.category === categoryFilter;
      const matchesStatus =
        statusFilter === 'tous' ||
        (statusFilter === 'hidden' && Boolean(item.hidden)) ||
        (statusFilter === 'in-stock' && !item.hidden && item.inStock) ||
        (statusFilter === 'on-order' && !item.hidden && !item.inStock);
      const q = searchQuery.toLowerCase().trim();
      const matchesQuery = !q || 
        item.title.toLowerCase().includes(q) || 
        (item.reference || '').toLowerCase().includes(q) ||
        (item.material || '').toLowerCase().includes(q);
      return matchesCat && matchesStatus && matchesQuery;
    })
    .sort((a, b) => {
      const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
      const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
      return timeB - timeA;
    });

  const inStockCount = products.filter(p => !p.hidden && p.inStock).length;
  const hiddenCount = products.filter(p => p.hidden).length;
  const outOfStockCount = products.filter(p => !p.hidden && !p.inStock).length;

  return (
    <div className="min-h-screen bg-[#E5E2DC] text-[#1C1917] flex flex-col font-sans">
      
      {/* Top Admin Navigation Header */}
      <header id="admin-sticky-header" className="sticky top-0 z-40 bg-[#1C1917] text-[#FAF8F5] border-b border-[#292524] shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          <div className="flex items-center gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-serif text-xl sm:text-2xl font-bold tracking-widest uppercase text-white">
                  DÉCOR HOME
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-[#9C5432] text-white rounded">
                  Back-Office Privé
                </span>
              </div>
              <p className="text-[11px] text-[#A8A29E] hidden sm:block">
                Espace dédié d'administration du catalogue & showroom de Béjaïa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Direct Link to Visitor Public Showcase */}
            <button
              onClick={onNavigatePublic}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#FAF8F5] bg-[#292524] hover:bg-[#3E3835] rounded-md transition-colors cursor-pointer border border-[#44403C]"
              title="Retourner sur la vitrine vue par les visiteurs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#C87D55]" />
              <span className="hidden sm:inline">Voir la Vitrine Visiteurs</span>
              <span className="sm:hidden">Vitrine</span>
            </button>

            {isAuthenticated && (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#FAF8F5] bg-[#292524]/80 hover:bg-[#9C5432] border border-[#44403C] rounded-md transition-colors cursor-pointer"
                title="Se déconnecter et changer d'utilisateur"
              >
                <LogOut className="w-3.5 h-3.5 text-[#C87D55]" />
                <span>Déconnexion</span>
              </button>
            )}
          </div>

        </div>
      </header>

      {/* Notification Toast */}
      {notification && (
        <div className={`fixed top-20 right-6 z-50 px-5 py-3 text-xs font-semibold rounded-lg shadow-xl transition-all border ${
          notification.type === 'success' 
            ? 'bg-emerald-700 text-white border-emerald-600' 
            : 'bg-rose-700 text-white border-rose-600'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* UNAUTHENTICATED: Private Access Gate */}
        {!isAuthenticated ? (
          <div className="min-h-[70vh] flex items-center justify-center">
            <div className="bg-[#EFECE6] max-w-md w-full p-8 sm:p-10 rounded-2xl shadow-xl border border-[#CFCAC0] text-center space-y-6">
              
              <div className="w-14 h-14 rounded-2xl bg-[#E5E2DC] text-[#9C5432] mx-auto flex items-center justify-center border border-[#CFCAC0] shadow-inner">
                <Lock className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#9C5432]">
                  Accès Restreint Gérant
                </span>
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917]">
                  Administration Décor Home
                </h1>
                <p className="text-xs text-[#5E5953] leading-relaxed">
                  Cette page est strictement réservée à l'équipe Décor Home pour gérer les pièces du showroom, les photos et les coordonnées.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4 pt-2">
                <div className="text-left space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                    Nom d'utilisateur ou Email
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="decor_home_terki"
                    className="w-full text-sm py-3 px-4 bg-[#E5E2DC] border border-[#BDB7AC] rounded-lg focus:outline-none focus:border-[#9C5432] focus:ring-1 focus:ring-[#9C5432]"
                    autoFocus
                  />
                </div>

                <div className="text-left space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-[#44403C]">
                      Mot de passe
                    </label>
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={isSendingReset}
                      className="text-[11px] font-medium text-[#9C5432] hover:underline cursor-pointer disabled:opacity-60"
                    >
                      {isSendingReset ? 'Envoi...' : 'Mot de passe oublié ?'}
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Entrez votre mot de passe"
                    className="w-full text-sm py-3 px-4 bg-[#E5E2DC] border border-[#BDB7AC] rounded-lg focus:outline-none focus:border-[#9C5432] focus:ring-1 focus:ring-[#9C5432]"
                  />
                  {authError && (
                    <p className="text-xs text-rose-600 font-medium text-center pt-1">
                      {authError}
                    </p>
                  )}
                  {resetEmailSent && (
                    <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2 font-medium text-center mt-2">
                      {resetEmailSent}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full py-3.5 bg-[#1C1917] hover:bg-[#9C5432] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-md flex items-center justify-center gap-2"
                >
                  {isLoggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isLoggingIn ? 'Connexion en cours...' : 'Accéder au Tableau de Bord'}</span>
                </button>
              </form>

              <div className="pt-4 border-t border-[#CFCAC0]">
                <button
                  onClick={onNavigatePublic}
                  className="text-xs text-[#5E5953] hover:text-[#1C1917] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Retourner à la vitrine visiteurs</span>
                </button>
              </div>

            </div>
          </div>
        ) : (
          /* AUTHENTICATED: Full Dedicated Back-Office Dashboard */
          <div className="space-y-8">
            
            {/* KPI Overview Summary Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#EFECE6] p-5 rounded-xl border border-[#CFCAC0] shadow-xs">
                <div className="flex items-center justify-between text-[#5E5953] mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Catalogue Actif</span>
                  <Package className="w-4 h-4 text-[#9C5432]" />
                </div>
                <div className="font-serif text-3xl font-bold text-[#1C1917]">
                  {products.length}
                </div>
                <span className="text-[11px] text-[#5E5953]">Pièces de décoration</span>
              </div>

              <div className="bg-[#EFECE6] p-5 rounded-xl border border-[#CFCAC0] shadow-xs">
                <div className="flex items-center justify-between text-[#5E5953] mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Disponibilité</span>
                  <Check className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="font-serif text-3xl font-bold text-emerald-700">
                  {inStockCount}
                </div>
                <span className="text-[11px] text-[#5E5953]">
                  En stock ({outOfStockCount} sur commande · {hiddenCount} masqué{hiddenCount > 1 ? 's' : ''})
                </span>
              </div>

              <div className="bg-[#EFECE6] p-5 rounded-xl border border-[#CFCAC0] shadow-xs">
                <div className="flex items-center justify-between text-[#5E5953] mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Showroom</span>
                  <Layers className="w-4 h-4 text-[#9C5432]" />
                </div>
                <div className="font-semibold text-sm text-[#1C1917] truncate">
                  Béjaïa (Cité Djama BT D)
                </div>
                <span className="text-[11px] text-[#5E5953]">Plus Code: P2XX+CJ9</span>
              </div>

              <div className="bg-[#EFECE6] p-5 rounded-xl border border-[#CFCAC0] shadow-xs">
                <div className="flex items-center justify-between text-[#5E5953] mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">WhatsApp Showroom</span>
                  <Phone className="w-4 h-4 text-[#25D366]" />
                </div>
                <div className="font-mono text-sm font-semibold text-[#1C1917] truncate">
                  {settings.phone}
                </div>
                <span className="text-[11px] text-[#5E5953]">Contact direct actif</span>
              </div>
            </div>

            {/* Navigation Tabs Bar */}
            <div id="admin-tabs-bar" className="bg-[#EFECE6] rounded-xl border border-[#CFCAC0] shadow-xs p-1.5 flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setActiveTab('products');
                    setIsAddingNew(false);
                    setEditingProduct(null);
                  }}
                  className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                    activeTab === 'products'
                      ? 'bg-[#1C1917] text-white shadow-sm'
                      : 'text-[#5E5953] hover:text-[#1C1917] hover:bg-[#E5E2DC]'
                  }`}
                >
                  Articles & Photos ({products.length})
                </button>

                <button
                  onClick={() => {
                    setActiveTab('lookbooks');
                    setIsAddingLookbook(false);
                    setEditingLookbook(null);
                  }}
                  className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'lookbooks'
                      ? 'bg-[#1C1917] text-white shadow-sm'
                      : 'text-[#5E5953] hover:text-[#1C1917] hover:bg-[#E5E2DC]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>Lookbooks & Mises en Scène ({lookbooks.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('settings')}
                  className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-[#1C1917] text-white shadow-sm'
                      : 'text-[#5E5953] hover:text-[#1C1917] hover:bg-[#E5E2DC]'
                  }`}
                >
                  Coordonnées & Réseaux Sociaux
                </button>

                <button
                  onClick={() => setActiveTab('reset')}
                  className={`px-4 py-2.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'reset'
                      ? 'bg-[#1C1917] text-white shadow-sm'
                      : 'text-[#5E5953] hover:text-[#1C1917] hover:bg-[#E5E2DC]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Sécurité & Maintenance</span>
                </button>
              </div>

              {activeTab === 'products' && !isAddingNew && !editingProduct && (
                <button
                  onClick={startAddNew}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#9C5432] hover:bg-[#854527] text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter une Nouvelle Pièce</span>
                </button>
              )}

              {activeTab === 'lookbooks' && !isAddingLookbook && !editingLookbook && (
                <button
                  onClick={startAddNewLookbook}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#9C5432] hover:bg-[#854527] text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Créer un Nouveau Lookbook</span>
                </button>
              )}
            </div>

            {/* TAB 1: PRODUCTS MANAGEMENT */}
            {activeTab === 'products' && (
              <div>
                {!isAddingNew && !editingProduct ? (
                  <div className="space-y-6">
                    
                    {/* Filters & Search Row */}
                    <div className="bg-[#EFECE6] p-4 rounded-xl border border-[#CFCAC0] flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="relative w-full sm:w-80">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5E5953]" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Rechercher par titre, réf, matière..."
                          className="w-full pl-9 pr-3 py-2 text-xs bg-[#E5E2DC] border border-[#CFCAC0] rounded-md focus:border-[#9C5432] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#5E5953] whitespace-nowrap">Statut :</span>
                          <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value as 'tous' | 'in-stock' | 'on-order' | 'hidden')}
                            className="text-xs bg-[#E5E2DC] border border-[#CFCAC0] rounded-md px-3 py-2 focus:border-[#9C5432] focus:outline-none cursor-pointer"
                          >
                            <option value="tous">Tous les statuts</option>
                            <option value="in-stock">✓ En stock</option>
                            <option value="on-order">⏳ Sur commande</option>
                            <option value="hidden">Masqués ({hiddenCount})</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#5E5953] whitespace-nowrap">Catégorie :</span>
                          <select
                            value={categoryFilter}
                            onChange={(e) => setCategoryFilter(e.target.value)}
                            className="text-xs bg-[#E5E2DC] border border-[#CFCAC0] rounded-md px-3 py-2 focus:border-[#9C5432] focus:outline-none cursor-pointer"
                          >
                            <option value="tous">Toutes les catégories</option>
                            {CATEGORIES.filter(c => c.id !== 'tous').map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Products Table */}
                    <div className="bg-[#EFECE6] rounded-xl border border-[#CFCAC0] overflow-hidden shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#E5E2DC] border-b border-[#CFCAC0] text-[#5E5953] uppercase font-semibold">
                            <tr>
                              <th className="py-3.5 px-4">Photo</th>
                              <th className="py-3.5 px-4">Titre & Référence</th>
                              <th className="py-3.5 px-4">Catégorie</th>
                              <th className="py-3.5 px-4">Tarif Showroom</th>
                              <th className="py-3.5 px-4">Stock</th>
                              <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#CFCAC0]">
                            {filteredProducts.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-10 text-center text-[#5E5953]">
                                  Aucun article trouvé correspondant à vos critères de recherche.
                                </td>
                              </tr>
                            ) : (
                              filteredProducts.map((item) => {
                                const currentStatus: 'in-stock' | 'on-order' | 'hidden' = item.hidden
                                  ? 'hidden'
                                  : item.inStock
                                  ? 'in-stock'
                                  : 'on-order';

                                return (
                                <tr
                                  key={item.id}
                                  id={`admin-product-row-${item.id}`}
                                  className={`scroll-mt-24 transition-colors duration-500 ${
                                    highlightedProductId === item.id
                                      ? 'bg-[#E9DFD4] ring-2 ring-inset ring-[#9C5432]/40'
                                      : item.hidden
                                      ? 'bg-[#E5E2DC]/60 opacity-75 hover:opacity-100'
                                      : 'hover:bg-[#E5E2DC]/80'
                                  }`}
                                >
                                  <td className="py-3 px-4">
                                    <div className="relative w-14 h-12 rounded-lg overflow-hidden border border-[#CFCAC0] bg-[#E5E2DC]">
                                      <img
                                        src={item.images?.[0] || '/assets/images/hero_decor_home_salon_1793732697943.jpg'}
                                        alt={item.title}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                      {item.images && item.images.length > 1 && (
                                        <span className="absolute bottom-0 right-0 bg-black/75 text-white text-[9px] px-1 font-mono">
                                          +{item.images.length - 1}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="font-semibold text-[#1C1917] max-w-xs truncate">
                                      {item.title}
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                      {item.reference ? (
                                        <span className="text-[11px] font-mono text-[#5E5953]">
                                          {item.reference}
                                        </span>
                                      ) : (
                                        <span className="text-[11px] text-[#6E6963] italic">
                                          Sans réf.
                                        </span>
                                      )}
                                      {item.badge && item.badge !== 'aucun' && (
                                        <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.2 bg-[#E5E2DC] border border-[#BDB7AC] text-[#9C5432] rounded font-semibold">
                                          {item.badge}
                                        </span>
                                      )}
                                      {item.hidden && (
                                        <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.2 bg-stone-200 text-stone-700 rounded font-semibold">
                                          Caché sur le site
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-3 px-4 text-[#44403C] capitalize">
                                    {item.category.replace('-', ' ')}
                                  </td>
                                  <td className="py-3 px-4 font-mono font-medium text-[#1C1917]">
                                    {item.price > 0 ? (
                                      `${new Intl.NumberFormat('fr-FR').format(item.price)} DZD`
                                    ) : (
                                      <span className="text-[#5E5953] italic font-sans font-normal">Sur demande</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4">
                                    <select
                                      value={currentStatus}
                                      onChange={(e) =>
                                        handleChangeProductStatus(
                                          item,
                                          e.target.value as 'in-stock' | 'on-order' | 'hidden'
                                        )
                                      }
                                      className={`px-2.5 py-1.5 text-[11px] rounded-md font-semibold border transition-colors cursor-pointer focus:outline-none ${
                                        currentStatus === 'in-stock'
                                          ? 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                                          : currentStatus === 'on-order'
                                          ? 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
                                          : 'text-stone-700 bg-stone-100 border-stone-300 hover:bg-stone-200'
                                      }`}
                                      title="Changer la disponibilité ou masquer l'article"
                                    >
                                      <option value="in-stock">✓ En Stock</option>
                                      <option value="on-order">⏳ Sur Commande</option>
                                      <option value="hidden">Masqué</option>
                                    </select>
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <div className="inline-flex items-center gap-2">
                                      <button
                                        onClick={() => startEditProduct(item)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#EFECE6] hover:bg-[#E5E2DC] border border-[#BDB7AC] rounded-md transition-colors cursor-pointer shadow-2xs"
                                        title="Modifier cette pièce et ses photos"
                                      >
                                        <Edit3 className="w-3.5 h-3.5 text-[#9C5432]" />
                                        <span>Modifier</span>
                                      </button>
                                      <button
                                        onClick={() => handleDeleteProduct(item.id)}
                                        className="p-1.5 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                        title="Supprimer définitivement"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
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
                ) : (
                  /* PRODUCT EDIT / ADD FORM */
                  <div id="admin-product-form" className="bg-[#EFECE6] p-6 sm:p-8 rounded-2xl border border-[#CFCAC0] shadow-sm max-w-4xl mx-auto space-y-8">
                    
                    <div className="flex items-center justify-between pb-6 border-b border-[#CFCAC0]">
                      <div>
                        <span className="text-xs uppercase tracking-wider font-semibold text-[#9C5432]">
                          {isAddingNew ? 'Nouvelle Fiche Article' : 'Édition de Pièce'}
                        </span>
                        <h2 className="font-serif text-2xl font-bold text-[#1C1917] mt-0.5">
                          {isAddingNew ? 'Ajouter une Pièce au Showroom' : `Modifier : ${productForm.title || editingProduct?.title}`}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={cancelProductForm}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5E5953] hover:text-[#1C1917] bg-[#E5E2DC] hover:bg-[#D8D4CC] border border-[#CFCAC0] rounded-md transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Retour au catalogue</span>
                      </button>
                    </div>

                    <form onSubmit={handleSaveProduct} className="space-y-8">
                      
                      {/* Hidden Native File Input */}
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleFiles(e.target.files)}
                      />

                      {/* PHOTO UPLOADER BOX (Native PC / Mobile File Upload) */}
                      <div className="p-6 bg-[#E5E2DC] rounded-xl border border-[#CFCAC0] space-y-4">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <label className="text-xs font-bold text-[#1C1917] uppercase tracking-wider flex items-center gap-2">
                            <ImageIcon className="w-4 h-4 text-[#9C5432]" />
                            <span>Photos de la Pièce ({productForm.images?.length || 0} photo(s))</span>
                          </label>
                          <span className="text-[11px] text-[#5E5953]">
                            La 1ère photo avec l'étoile est la photo principale du catalogue
                          </span>
                        </div>

                        {/* Interactive Drag & Drop / Mobile & PC Selector */}
                        <div
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          className={`p-8 border-2 border-dashed rounded-xl text-center transition-all cursor-pointer ${
                            isDragging
                              ? 'border-[#9C5432] bg-[#9C5432]/5'
                              : 'border-[#BDB7AC] hover:border-[#9C5432] bg-[#EFECE6]'
                          }`}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {isProcessingImages ? (
                            <div className="flex flex-col items-center justify-center space-y-2 py-4">
                              <Loader2 className="w-8 h-8 text-[#9C5432] animate-spin" />
                              <p className="text-xs font-semibold text-[#1C1917]">
                                Traitement et optimisation des photos en cours...
                              </p>
                            </div>
                          ) : (
                            <div className="space-y-3">
                              <div className="w-12 h-12 rounded-full bg-[#E5E2DC] text-[#9C5432] mx-auto flex items-center justify-center shadow-sm border border-[#CFCAC0]">
                                <Upload className="w-6 h-6" />
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-[#1C1917]">
                                  Cliquez pour sélectionner des photos depuis votre ordinateur ou smartphone
                                </p>
                                <p className="text-xs text-[#5E5953] mt-1">
                                  Ou glissez vos images directement ici (JPG, PNG, WebP)
                                </p>
                              </div>
                              <button
                                type="button"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#1C1917] hover:bg-[#9C5432] text-white text-xs font-semibold rounded-md transition-colors"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  fileInputRef.current?.click();
                                }}
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>Parcourir mes photos</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Optional URL addition */}
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setShowUrlInput(!showUrlInput)}
                            className="text-xs text-[#5E5953] hover:text-[#1C1917] underline flex items-center gap-1 cursor-pointer"
                          >
                            <LinkIcon className="w-3 h-3" />
                            <span>{showUrlInput ? "Masquer l'ajout par URL" : "Ou ajouter une photo par lien web (optionnel)"}</span>
                          </button>

                          {showUrlInput && (
                            <div className="flex gap-2 mt-2">
                              <input
                                type="text"
                                value={newImageUrl}
                                onChange={(e) => setNewImageUrl(e.target.value)}
                                placeholder="Collez l'adresse URL de l'image (https://...)"
                                className="flex-1 px-3 py-2 text-xs bg-[#EFECE6] border border-[#CFCAC0] rounded-md focus:border-[#9C5432] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={handleAddImageUrl}
                                className="px-4 py-2 bg-[#E5E2DC] hover:bg-[#D8D4CC] border border-[#CFCAC0] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                              >
                                Ajouter
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Thumbnails Gallery */}
                        {productForm.images && productForm.images.length > 0 ? (
                          <div className="space-y-2 pt-2">
                            <span className="text-[11px] font-semibold text-[#44403C] uppercase tracking-wider block">
                              Photos enregistrées pour cet article ({productForm.images.length}) :
                            </span>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                              {productForm.images.map((url, idx) => (
                                <div 
                                  key={idx} 
                                  className={`relative group rounded-xl overflow-hidden border-2 aspect-[4/3] bg-[#EFECE6] transition-all shadow-sm ${
                                    idx === 0 ? 'border-[#9C5432] ring-2 ring-[#9C5432]/20' : 'border-[#CFCAC0]'
                                  }`}
                                >
                                  <img
                                    src={url}
                                    alt={`Photo ${idx + 1}`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />

                                  {/* Primary Badge */}
                                  {idx === 0 ? (
                                    <span className="absolute top-1.5 left-1.5 text-[9px] uppercase tracking-wider font-bold bg-[#9C5432] text-white px-2 py-0.5 rounded shadow">
                                      ★ Principale
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleSetPrimary(idx)}
                                      className="absolute top-1.5 left-1.5 opacity-0 group-hover:opacity-100 text-[9px] uppercase tracking-wider font-semibold bg-black/80 hover:bg-[#9C5432] text-white px-2 py-0.5 rounded transition-all shadow cursor-pointer"
                                      title="Définir comme photo principale"
                                    >
                                      Définir principale
                                    </button>
                                  )}

                                  {/* Delete Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveImage(idx)}
                                    className="absolute top-1.5 right-1.5 p-1 bg-black/75 hover:bg-rose-600 text-white rounded transition-colors shadow cursor-pointer"
                                    title="Supprimer cette photo"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 bg-[#EFECE6] rounded-lg border border-dashed border-[#BDB7AC] text-center text-xs text-[#5E5953]">
                            Aucune photo pour l'instant. Ajoutez au moins une photo pour présenter cette pièce.
                          </div>
                        )}
                      </div>

                      {/* PRODUCT FIELDS */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        
                        <div className="sm:col-span-2 space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Titre de la Pièce Décorative *
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={150}
                            value={productForm.title || ''}
                            onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            placeholder="ex: Lampadaire Sculptural en Plâtre 'Lumen Arch'"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Catégorie Showroom *
                          </label>
                          <select
                            value={productForm.category || 'luminaires'}
                            onChange={(e) => setProductForm({ ...productForm, category: e.target.value as Category })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none cursor-pointer"
                          >
                            {CATEGORIES.filter(c => c.id !== 'tous').map(cat => (
                              <option key={cat.id} value={cat.id}>{cat.label}</option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Tarif Showroom (en DZD)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={productForm.price ?? ''}
                            onChange={(e) =>
                              setProductForm({
                                ...productForm,
                                price: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none font-mono"
                            placeholder="ex: 25000 (laisser vide si sur demande)"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Référence Unique
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            value={productForm.reference || ''}
                            onChange={(e) => setProductForm({ ...productForm, reference: e.target.value })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none font-mono"
                            placeholder="ex: DH-LUM-01"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Badge Mis en Avant
                          </label>
                          <select
                            value={productForm.badge || 'aucun'}
                            onChange={(e) => setProductForm({ ...productForm, badge: e.target.value as BadgeType })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none cursor-pointer"
                          >
                            <option value="aucun">Aucun badge</option>
                            <option value="nouveaute">Nouveauté</option>
                            <option value="coup-de-coeur">Coup de Cœur</option>
                            <option value="exclusivite">Exclusivité</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Dimensions (HxLxP)
                          </label>
                          <input
                            type="text"
                            value={productForm.dimensions || ''}
                            onChange={(e) => setProductForm({ ...productForm, dimensions: e.target.value })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            placeholder="ex: H 175 cm × L 52 cm × P 40 cm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Matières Nobles & Finitions
                          </label>
                          <input
                            type="text"
                            value={productForm.material || ''}
                            onChange={(e) => setProductForm({ ...productForm, material: e.target.value })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            placeholder="ex: Travertin romain beige adouci & laiton brossé"
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Description & Conseils de Mise en Scène
                          </label>
                          <textarea
                            rows={4}
                            value={productForm.description || ''}
                            onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            placeholder="Décrivez l'esprit de l'objet, le toucher de la matière et les accords recommandés..."
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Lien Vidéo Instagram Reel (optionnel)
                          </label>
                          <input
                            type="url"
                            value={productForm.instagramReelUrl || ''}
                            onChange={(e) => setProductForm({ ...productForm, instagramReelUrl: e.target.value })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            placeholder="https://instagram.com/reel/..."
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Lien Vidéo TikTok (optionnel)
                          </label>
                          <input
                            type="url"
                            value={productForm.tiktokVideoUrl || ''}
                            onChange={(e) => setProductForm({ ...productForm, tiktokVideoUrl: e.target.value })}
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            placeholder="https://tiktok.com/@.../video/..."
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-2.5 p-4 bg-[#E5E2DC] rounded-xl border border-[#CFCAC0]">
                          <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider block">
                            Disponibilité & Visibilité au Showroom
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <button
                              type="button"
                              onClick={() => setProductForm({ ...productForm, inStock: true, hidden: false })}
                              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                                !productForm.hidden && (productForm.inStock ?? true)
                                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-500'
                                  : 'bg-[#EFECE6] border-[#CFCAC0] text-[#44403C] hover:border-[#BDB7AC]'
                              }`}
                            >
                              <div className="text-xs font-bold">✓ En Stock</div>
                              <div className="text-[11px] opacity-80 mt-0.5">
                                Visible sur le site · Disponible en boutique
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => setProductForm({ ...productForm, inStock: false, hidden: false })}
                              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                                !productForm.hidden && productForm.inStock === false
                                  ? 'bg-amber-50 border-amber-500 text-amber-900 ring-1 ring-amber-500'
                                  : 'bg-[#EFECE6] border-[#CFCAC0] text-[#44403C] hover:border-[#BDB7AC]'
                              }`}
                            >
                              <div className="text-xs font-bold">⏳ Sur Commande</div>
                              <div className="text-[11px] opacity-80 mt-0.5">
                                Visible sur le site · Commandable sur demande
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => setProductForm({ ...productForm, inStock: false, hidden: true })}
                              className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                                productForm.hidden
                                  ? 'bg-stone-200/80 border-stone-600 text-stone-900 ring-1 ring-stone-600'
                                  : 'bg-[#EFECE6] border-[#CFCAC0] text-[#44403C] hover:border-[#BDB7AC]'
                              }`}
                            >
                              <div className="text-xs font-bold">Masqué aux Visiteurs</div>
                              <div className="text-[11px] opacity-80 mt-0.5">
                                Caché du site · Fiche conservée ici
                              </div>
                            </button>
                          </div>
                        </div>

                      </div>

                      <div className="flex items-center justify-end gap-3 pt-6 border-t border-[#CFCAC0]">
                        <button
                          type="button"
                          onClick={cancelProductForm}
                          className="px-5 py-2.5 text-xs font-medium text-[#5E5953] hover:text-[#1C1917] transition-colors cursor-pointer"
                        >
                          Annuler
                        </button>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-2 px-7 py-3 bg-[#1C1917] hover:bg-[#9C5432] text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-md"
                        >
                          <Save className="w-4 h-4" />
                          <span>Enregistrer les Modifications</span>
                        </button>
                      </div>

                    </form>
                  </div>
                )}
              </div>
            )}

            {/* TAB LOOKBOOKS: LOOKBOOKS & AMBIANCES */}
            {activeTab === 'lookbooks' && (
              <div className="space-y-6">
                {!isAddingLookbook && !editingLookbook ? (
                  <div className="space-y-6">
                    {/* Header banner */}
                    <div className="bg-[#EFECE6] p-6 rounded-2xl border border-[#CFCAC0] flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-[#9C5432] font-semibold">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Mises en Scène & Ambiance</span>
                        </div>
                        <h2 className="font-serif text-2xl font-bold text-[#1C1917] mt-1">
                          Gestion des Lookbooks Décor Home
                        </h2>
                        <p className="text-xs text-[#5E5953] mt-1 max-w-2xl leading-relaxed">
                          Chaque Lookbook présente une mise en scène photographique de votre showroom ou de vos réalisations. Vous pouvez y épingler des pastilles interactives « Shop the Look » directement sur les objets visibles dans la photo pour renvoyer vos clients vers la fiche du produit correspondant !
                        </p>
                      </div>

                      <button
                        onClick={startAddNewLookbook}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#9C5432] hover:bg-[#854527] text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shrink-0 shadow-sm"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Créer une Nouvelle Ambiance</span>
                      </button>
                    </div>

                    {/* Lookbooks Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {lookbooks.map((scene) => {
                        const sceneProducts = (scene.productIds || [])
                          .map((id) => products.find((p) => p.id === id))
                          .filter((p): p is Product => Boolean(p));

                        return (
                          <div
                            key={scene.id}
                            className="bg-[#EFECE6] rounded-2xl border border-[#CFCAC0] overflow-hidden shadow-xs flex flex-col group hover:border-[#9C5432] transition-colors"
                          >
                            {/* Visual Preview */}
                            <div className="relative aspect-[16/10] bg-[#1C1917] overflow-hidden">
                              <img
                                src={scene.image}
                                alt={scene.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                              <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-md text-white text-[11px] font-medium px-2.5 py-1 rounded-full flex items-center gap-1.5">
                                <Tag className="w-3 h-3 text-[#C87D55]" />
                                <span>{(scene.hotspots || []).length} pastilles</span>
                              </div>
                              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4 text-white">
                                <span className="text-[10px] uppercase tracking-wider text-[#EAD8C3] font-semibold block">
                                  {scene.subtitle}
                                </span>
                                <h3 className="font-serif text-lg font-medium leading-snug">
                                  {scene.title}
                                </h3>
                              </div>
                            </div>

                            {/* Details & Tagged Items */}
                            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                              <div>
                                <p className="text-xs text-[#5E5953] line-clamp-2 leading-relaxed">
                                  {scene.description}
                                </p>

                                {/* Tagged Products */}
                                <div className="mt-3">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#44403C] block mb-1.5">
                                    Articles du Catalogue Associés ({sceneProducts.length}) :
                                  </span>
                                  <div className="flex flex-wrap gap-1.5">
                                    {sceneProducts.length > 0 ? (
                                      sceneProducts.map((p) => (
                                        <span
                                          key={p.id}
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#E5E2DC] border border-[#CFCAC0] rounded-md text-[11px] text-[#1C1917]"
                                        >
                                          {p.images?.[0] && (
                                            <img
                                              src={p.images[0]}
                                              alt=""
                                              className="w-4 h-4 rounded object-cover"
                                            />
                                          )}
                                          <span className="truncate max-w-[120px]">{p.title}</span>
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-[11px] text-[#6E6963] italic">
                                        Aucun produit lié pour le moment
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="pt-4 border-t border-[#CFCAC0] flex items-center justify-between gap-3">
                                <button
                                  onClick={() => startEditLookbook(scene)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#1C1917] bg-[#E5E2DC] hover:bg-[#D8D4CC] border border-[#BDB7AC] rounded-lg transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-[#9C5432]" />
                                  <span>Modifier l'Ambiance</span>
                                </button>

                                <button
                                  onClick={() => handleDeleteLookbook(scene.id, scene.title)}
                                  className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-800 p-1.5 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Supprimer cette ambiance"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Supprimer</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* LOOKBOOK CREATE / EDIT FORM */
                  <div id="admin-lookbook-form" className="bg-[#EFECE6] p-6 sm:p-8 rounded-2xl border border-[#CFCAC0] shadow-sm max-w-4xl mx-auto space-y-8">
                    <div className="flex items-center justify-between pb-4 border-b border-[#CFCAC0]">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#9C5432]">
                          Mise en Scène Showroom
                        </span>
                        <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
                          {editingLookbook ? `Modifier : ${editingLookbook.title}` : 'Créer une Nouvelle Ambiance Lookbook'}
                        </h2>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingLookbook(false);
                          setEditingLookbook(null);
                        }}
                        className="text-xs text-[#5E5953] hover:text-[#1C1917] px-3 py-1.5 border border-[#CFCAC0] rounded-md transition-colors cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>

                    <form onSubmit={handleSaveLookbook} className="space-y-8">
                      {/* Section 1: Informations Générales */}
                      <div className="space-y-4">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#9C5432]">
                          1. Titre & Thème de l'Ambiance
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-[#1C1917]">
                              Titre de la Scène *
                            </label>
                            <input
                              type="text"
                              value={lookbookForm.title || ''}
                              onChange={(e) => setLookbookForm({ ...lookbookForm, title: e.target.value })}
                              placeholder="ex: Salon Contemporain & Chêne Massif"
                              required
                              className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-[#1C1917]">
                              Sous-titre / Thème Décoratif
                            </label>
                            <input
                              type="text"
                              value={lookbookForm.subtitle || ''}
                              onChange={(e) => setLookbookForm({ ...lookbookForm, subtitle: e.target.value })}
                              placeholder="ex: Équilibre entre minimalisme et sérénité méditerranéenne"
                              className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-[#1C1917]">
                            Description de l'Ambiance
                          </label>
                          <textarea
                            rows={3}
                            value={lookbookForm.description || ''}
                            onChange={(e) => setLookbookForm({ ...lookbookForm, description: e.target.value })}
                            placeholder="Décrivez l'esprit de cette pièce, les jeux de lumière, les associations de matières..."
                            className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none resize-none"
                          />
                        </div>
                      </div>

                      {/* Section 2: Photo de la Scène */}
                      <div className="space-y-4 pt-4 border-t border-[#CFCAC0]">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#9C5432]">
                            2. Photo Haute Définition de la Pièce *
                          </h3>
                          <button
                            type="button"
                            onClick={() => setShowLookbookUrlInput(!showLookbookUrlInput)}
                            className="text-[11px] text-[#5E5953] hover:text-[#1C1917] underline cursor-pointer"
                          >
                            {showLookbookUrlInput ? 'Masquer lien web' : 'Ou coller une URL d\'image'}
                          </button>
                        </div>

                        {showLookbookUrlInput && (
                          <div className="p-3 bg-[#E5E2DC] rounded-xl border border-[#CFCAC0] flex gap-2">
                            <input
                              type="url"
                              value={lookbookUrlInput}
                              onChange={(e) => setLookbookUrlInput(e.target.value)}
                              placeholder="https://images.unsplash.com/photo-..."
                              className="flex-1 px-3 py-2 text-xs bg-[#EFECE6] border border-[#BDB7AC] rounded-lg focus:outline-none focus:border-[#9C5432]"
                            />
                            <button
                              type="button"
                              onClick={handleAddLookbookImageUrl}
                              className="px-4 py-2 bg-[#1C1917] text-white text-xs font-medium rounded-lg hover:bg-[#9C5432] transition-colors"
                            >
                              Appliquer
                            </button>
                          </div>
                        )}

                        {/* Hidden file input */}
                        <input
                          ref={lookbookFileInputRef}
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleLookbookImageFiles(e.target.files)}
                        />

                        {/* Drag and Drop / Upload Button */}
                        <div
                          onClick={() => lookbookFileInputRef.current?.click()}
                          className="border-2 border-dashed border-[#BDB7AC] hover:border-[#9C5432] bg-[#E5E2DC] hover:bg-[#E5E2DC]/80 rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-colors"
                        >
                          <div className="flex flex-col items-center justify-center space-y-3">
                            <div className="w-12 h-12 rounded-full bg-[#EFECE6] shadow-sm border border-[#CFCAC0] flex items-center justify-center text-[#9C5432]">
                              {isProcessingLookbookImage ? (
                                <Loader2 className="w-6 h-6 animate-spin" />
                              ) : (
                                <Upload className="w-6 h-6" />
                              )}
                            </div>
                            <div>
                              <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">
                                Importer la photo de la scène depuis votre PC ou Mobile
                              </p>
                              <p className="text-[11px] text-[#5E5953] mt-1">
                                JPG, PNG ou WEBP · Compression automatique haute fidélité
                              </p>
                            </div>
                            <span className="px-4 py-1.5 bg-[#1C1917] text-white text-xs font-medium rounded-lg">
                              Parcourir les fichiers
                            </span>
                          </div>
                        </div>

                        {/* Image Preview with Interactive Hotspot Placement */}
                        {lookbookForm.image && (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-[#1C1917]">
                                Aperçu de la scène & Positionnement des pastilles
                              </span>
                              <span className="text-[#9C5432] font-medium">
                                💡 Astuce : Cliquez sur la photo pour positionner une pastille !
                              </span>
                            </div>

                            <div
                              onClick={handleLookbookImageClick}
                              className="relative aspect-[16/10] rounded-xl overflow-hidden bg-[#1C1917] border border-[#CFCAC0] cursor-crosshair group shadow-inner"
                              title="Cliquez n'importe où sur l'image pour placer une pastille"
                            >
                              <img
                                src={lookbookForm.image}
                                alt="Aperçu ambiance"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />

                              {/* Render Existing Hotspots */}
                              {(lookbookForm.hotspots || []).map((hs) => {
                                const prod = products.find((p) => p.id === hs.productId);
                                return (
                                  <div
                                    key={hs.id}
                                    style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
                                    className="absolute -translate-x-1/2 -translate-y-1/2 z-20 group/pin"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="w-7 h-7 rounded-full bg-[#EFECE6] text-[#9C5432] shadow-lg flex items-center justify-center border-2 border-[#9C5432] font-bold text-xs">
                                      <Tag className="w-3.5 h-3.5" />
                                    </div>
                                    <div
                                      className={`hidden group-hover/pin:block absolute bg-[#1C1917] text-white text-[11px] py-1 px-2.5 rounded shadow-lg whitespace-nowrap max-w-[200px] truncate z-30 ${
                                        hs.y < 25 ? 'top-full mt-2' : 'bottom-full mb-2'
                                      } ${
                                        hs.x < 25
                                          ? 'left-0'
                                          : hs.x > 75
                                          ? 'right-0'
                                          : 'left-1/2 -translate-x-1/2'
                                      }`}
                                    >
                                      {hs.label || prod?.title}
                                    </div>
                                  </div>
                                );
                              })}

                              {/* Pending Hotspot Indicator */}
                              {pendingHotspotPos && (
                                <div
                                  style={{ left: `${pendingHotspotPos.x}%`, top: `${pendingHotspotPos.y}%` }}
                                  className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
                                >
                                  <div className="w-8 h-8 rounded-full bg-[#9C5432] text-white flex items-center justify-center animate-bounce shadow-xl">
                                    <Tag className="w-4 h-4" />
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Hotspot Creator Sub-Panel */}
                            {pendingHotspotPos && (
                              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 space-y-3 animate-in fade-in">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Tag className="w-4 h-4 text-[#9C5432]" />
                                    <span className="text-xs font-bold text-[#1C1917]">
                                      Nouvelle Pastille positionnée à ({pendingHotspotPos.x}%, {pendingHotspotPos.y}%)
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setPendingHotspotPos(null)}
                                    className="text-xs text-[#5E5953] hover:text-rose-600"
                                  >
                                    Annuler ce point
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <label className="text-[11px] font-semibold text-[#44403C]">
                                      Associer à une pièce du catalogue *
                                    </label>
                                    <select
                                      value={selectedHotspotProductId}
                                      onChange={(e) => {
                                        setSelectedHotspotProductId(e.target.value);
                                        const p = products.find(prod => prod.id === e.target.value);
                                        if (p && !hotspotCustomLabel) {
                                          setHotspotCustomLabel(p.title);
                                        }
                                      }}
                                      className="w-full px-3 py-2 text-xs bg-[#EFECE6] border border-[#BDB7AC] rounded-lg focus:outline-none focus:border-[#9C5432]"
                                    >
                                      <option value="">Sélectionner un produit...</option>
                                      {products.map((p) => (
                                        <option key={p.id} value={p.id}>
                                          {p.title}
                                          {p.reference ? ` (${p.reference})` : ''}
                                          {p.price > 0 ? ` - ${new Intl.NumberFormat('fr-FR').format(p.price)} DZD` : ''}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="space-y-1">
                                    <label className="text-[11px] font-semibold text-[#44403C]">
                                      Libellé affiché sur la pastille
                                    </label>
                                    <input
                                      type="text"
                                      value={hotspotCustomLabel}
                                      onChange={(e) => setHotspotCustomLabel(e.target.value)}
                                      placeholder="ex: Vase Galet Zen en Grès"
                                      className="w-full px-3 py-2 text-xs bg-[#EFECE6] border border-[#BDB7AC] rounded-lg focus:outline-none focus:border-[#9C5432]"
                                    />
                                  </div>
                                </div>

                                <div className="flex justify-end pt-1">
                                  <button
                                    type="button"
                                    onClick={handleAddHotspot}
                                    className="px-4 py-2 bg-[#9C5432] text-white text-xs font-semibold rounded-lg hover:bg-[#854527] transition-colors cursor-pointer"
                                  >
                                    + Épingler cette Pastille sur l'Image
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* List of Current Hotspots */}
                            {(lookbookForm.hotspots || []).length > 0 && (
                              <div className="space-y-2 pt-2">
                                <span className="text-xs font-semibold text-[#44403C] block">
                                  Pastilles actives sur cette scène ({(lookbookForm.hotspots || []).length}) :
                                </span>
                                <div className="space-y-1.5">
                                  {(lookbookForm.hotspots || []).map((hs) => {
                                    const linkedProd = products.find(p => p.id === hs.productId);
                                    return (
                                      <div
                                        key={hs.id}
                                        className="flex items-center justify-between p-2.5 bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg text-xs"
                                      >
                                        <div className="flex items-center gap-2.5 overflow-hidden">
                                          <Tag className="w-3.5 h-3.5 text-[#9C5432] shrink-0" />
                                          <span className="font-medium text-[#1C1917] truncate">{hs.label}</span>
                                          {linkedProd && linkedProd.price > 0 && (
                                            <span className="text-[11px] text-[#5E5953] font-mono shrink-0">
                                              ({new Intl.NumberFormat('fr-FR').format(linkedProd.price)} DZD)
                                            </span>
                                          )}
                                          <span className="text-[10px] text-[#6E6963] shrink-0">
                                            [Pos: {hs.x}%, {hs.y}%]
                                          </span>
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() => handleRemoveHotspot(hs.id)}
                                          className="text-rose-600 hover:text-rose-800 p-1 transition-colors cursor-pointer"
                                          title="Supprimer cette pastille"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Section 3: Produits Associés */}
                      <div className="space-y-3 pt-4 border-t border-[#CFCAC0]">
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-[#9C5432]">
                            3. Pièces du Showroom Associées à cette Ambiance
                          </h3>
                          <p className="text-[11px] text-[#5E5953] mt-0.5">
                            Cochez les produits qui composent cette mise en scène. Ils apparaîtront dans la colonne « Objets de la Scène » sur le site.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto p-2 bg-[#E5E2DC] rounded-xl border border-[#CFCAC0]">
                          {products.map((p) => {
                            const isSelected = (lookbookForm.productIds || []).includes(p.id);
                            return (
                              <div
                                key={p.id}
                                onClick={() => handleToggleLookbookProduct(p.id)}
                                className={`p-2.5 rounded-lg border text-xs flex items-center gap-2.5 cursor-pointer transition-all ${
                                  isSelected
                                    ? 'bg-[#EFECE6] border-[#9C5432] shadow-xs'
                                    : 'bg-[#EFECE6]/60 border-transparent hover:border-[#BDB7AC]'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}} // handled by parent div
                                  className="w-4 h-4 rounded text-[#9C5432] focus:ring-[#9C5432]"
                                />
                                {p.images?.[0] && (
                                  <img
                                    src={p.images[0]}
                                    alt=""
                                    className="w-8 h-8 rounded object-cover bg-[#E5E2DC] shrink-0"
                                  />
                                )}
                                <div className="overflow-hidden">
                                  <p className="font-medium text-[#1C1917] truncate">{p.title}</p>
                                  <p className="text-[10px] text-[#5E5953] font-mono">
                                    {p.price > 0 ? `${new Intl.NumberFormat('fr-FR').format(p.price)} DZD` : 'Sur demande'}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Form Submit & Cancel */}
                      <div className="pt-6 border-t border-[#CFCAC0] flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddingLookbook(false);
                            setEditingLookbook(null);
                          }}
                          className="px-5 py-2.5 text-xs font-semibold text-[#44403C] hover:text-[#1C1917] border border-[#BDB7AC] rounded-lg transition-colors cursor-pointer"
                        >
                          Annuler
                        </button>

                        <button
                          type="submit"
                          className="inline-flex items-center gap-2 px-7 py-3 bg-[#1C1917] hover:bg-[#9C5432] text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-md"
                        >
                          <Save className="w-4 h-4" />
                          <span>Enregistrer le Lookbook</span>
                        </button>
                      </div>

                    </form>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: STORE SETTINGS & SOCIAL LINKS */}
            {activeTab === 'settings' && (
              <div className="bg-[#EFECE6] p-6 sm:p-8 rounded-2xl border border-[#CFCAC0] shadow-sm max-w-4xl mx-auto space-y-6">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
                    Coordonnées du Showroom & Réseaux Sociaux
                  </h2>
                  <p className="text-xs text-[#5E5953] mt-1">
                    Ces données personnalisent les coordonnées visibles par vos clients sur les boutons WhatsApp, Instagram, TikTok et Google Maps.
                  </p>
                </div>

                <form onSubmit={handleSaveSettings} className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Nom de l'Enseigne
                      </label>
                      <input
                        type="text"
                        value={settingsForm.storeName}
                        onChange={(e) => setSettingsForm({ ...settingsForm, storeName: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Numéro WhatsApp Direct (sans espace ni +)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.whatsappNumber}
                        onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none font-mono"
                        placeholder="213550123456"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Téléphone Showroom (format affiché)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.phone}
                        onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Lien Compte Instagram
                      </label>
                      <input
                        type="url"
                        value={settingsForm.instagramUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, instagramUrl: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Lien Compte TikTok
                      </label>
                      <input
                        type="url"
                        value={settingsForm.tiktokUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, tiktokUrl: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Lien Google Maps Showroom
                      </label>
                      <input
                        type="url"
                        value={settingsForm.googleMapsUrl}
                        onChange={(e) => setSettingsForm({ ...settingsForm, googleMapsUrl: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Adresse Physique Showroom
                      </label>
                      <input
                        type="text"
                        value={settingsForm.address}
                        onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Horaires d'Ouverture (Semaine)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.hoursWeekday}
                        onChange={(e) => setSettingsForm({ ...settingsForm, hoursWeekday: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                        Horaires Fermeture / Weekend
                      </label>
                      <input
                        type="text"
                        value={settingsForm.hoursWeekend}
                        onChange={(e) => setSettingsForm({ ...settingsForm, hoursWeekend: e.target.value })}
                        className="w-full px-4 py-2.5 text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-lg focus:border-[#9C5432] focus:outline-none"
                      />
                    </div>

                  </div>

                  {/* Site Visuals: Showroom & Hero Background Images */}
                  <div className="pt-6 border-t border-[#CFCAC0] space-y-5">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-[#1C1917]">
                        Images d'Arrière-Plan du Site
                      </h3>
                      <p className="text-xs text-[#5E5953] mt-0.5">
                        Personnalisez la photo affichée dans « Showroom Décor Home Béjaïa » et la bannière principale d'accueil depuis votre ordinateur ou téléphone.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {/* Showroom Section Image */}
                      <div className="p-4 rounded-xl border border-[#CFCAC0] bg-[#E5E2DC] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Photo Showroom Béjaïa
                          </span>
                          <button
                            type="button"
                            onClick={() => setSettingsForm({ ...settingsForm, showroomImage: '/assets/images/hero_decor_home_salon_1793732697943.jpg' })}
                            className="text-[11px] text-[#5E5953] hover:text-[#1C1917] underline cursor-pointer"
                          >
                            Image par défaut
                          </button>
                        </div>

                        <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#CFCAC0] bg-[#1C1917]">
                          <img
                            src={(settingsForm.showroomImage || '/assets/images/hero_decor_home_salon_1793732697943.jpg').replace('/src/assets/images/', '/assets/images/')}
                            alt="Aperçu Showroom Béjaïa"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <input
                          ref={showroomFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSiteImageFile('showroom', e.target.files)}
                          className="hidden"
                        />

                        <button
                          type="button"
                          onClick={() => showroomFileInputRef.current?.click()}
                          disabled={isProcessingSiteImage === 'showroom'}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#EFECE6] hover:bg-[#D8D4CC] border border-[#CFCAC0] text-xs font-semibold text-[#1C1917] rounded-lg transition-colors cursor-pointer"
                        >
                          {isProcessingSiteImage === 'showroom' ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Traitement en cours...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5 text-[#9C5432]" />
                              <span>Choisir une image (PC / Mobile)</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Hero Banner Image */}
                      <div className="p-4 rounded-xl border border-[#CFCAC0] bg-[#E5E2DC] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#1C1917] uppercase tracking-wider">
                            Photo Bannière d'Accueil
                          </span>
                          <button
                            type="button"
                            onClick={() => setSettingsForm({ ...settingsForm, heroImage: '/assets/images/hero_decor_home_salon_1793732697943.jpg' })}
                            className="text-[11px] text-[#5E5953] hover:text-[#1C1917] underline cursor-pointer"
                          >
                            Image par défaut
                          </button>
                        </div>

                        <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#CFCAC0] bg-[#1C1917]">
                          <img
                            src={(settingsForm.heroImage || '/assets/images/hero_decor_home_salon_1793732697943.jpg').replace('/src/assets/images/', '/assets/images/')}
                            alt="Aperçu Bannière d'Accueil"
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <input
                          ref={heroFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSiteImageFile('hero', e.target.files)}
                          className="hidden"
                        />

                        <button
                          type="button"
                          onClick={() => heroFileInputRef.current?.click()}
                          disabled={isProcessingSiteImage === 'hero'}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#EFECE6] hover:bg-[#D8D4CC] border border-[#CFCAC0] text-xs font-semibold text-[#1C1917] rounded-lg transition-colors cursor-pointer"
                        >
                          {isProcessingSiteImage === 'hero' ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Traitement en cours...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5 text-[#9C5432]" />
                              <span>Choisir une image (PC / Mobile)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#CFCAC0] flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-7 py-3 bg-[#1C1917] hover:bg-[#9C5432] text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-md"
                    >
                      <Save className="w-4 h-4" />
                      <span>Enregistrer les Coordonnées</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 3: SECURITY & MAINTENANCE */}
            {activeTab === 'reset' && (
              <div className="bg-[#EFECE6] p-6 sm:p-8 rounded-2xl border border-[#CFCAC0] shadow-sm max-w-3xl mx-auto space-y-6">
                <div>
                  <h2 className="font-serif text-2xl font-bold text-[#1C1917]">
                    Sécurité & Maintenance du Catalogue
                  </h2>
                  <p className="text-xs text-[#5E5953] mt-1">
                    Gérez votre session active, modifiez votre mot de passe ou restaurez les données.
                  </p>
                </div>

                {/* Active Session / Switch User Card */}
                <div className="p-5 rounded-xl border border-[#CFCAC0] bg-[#EFECE6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#9C5432]">
                      Compte actuellement connecté
                    </span>
                    <p className="text-sm font-semibold text-[#1C1917] font-mono">
                      {currentUserEmail || 'Administrateur connecté'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#E5E2DC] hover:bg-[#1C1917] hover:text-white text-[#1C1917] border border-[#BDB7AC] text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Se déconnecter / Changer d'utilisateur</span>
                  </button>
                </div>

                {/* Change Admin Password Card */}
                <form
                  onSubmit={handleUpdatePassword}
                  className="p-6 rounded-xl border border-[#CFCAC0] bg-[#E5E2DC] space-y-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#EFECE6] border border-[#CFCAC0] flex items-center justify-center shrink-0">
                      <KeyRound className="w-4 h-4 text-[#9C5432]" />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-[#1C1917] uppercase tracking-wide">
                        Changer mon Mot de Passe Administrateur
                      </h3>
                      <p className="text-xs text-[#5E5953] mt-0.5">
                        Le changement prend effet immédiatement sur tous vos appareils.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#44403C]">
                        Nouveau mot de passe (min. 6 caractères)
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Nouveau mot de passe"
                          className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#EFECE6] border border-[#BDB7AC] rounded-lg focus:outline-none focus:border-[#9C5432]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5E5953] hover:text-[#1C1917] p-1 cursor-pointer"
                          title={showNewPassword ? 'Masquer' : 'Afficher'}
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-[#44403C]">
                        Confirmer le mot de passe
                      </label>
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        placeholder="Confirmez le mot de passe"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#EFECE6] border border-[#BDB7AC] rounded-lg focus:outline-none focus:border-[#9C5432]"
                      />
                    </div>
                  </div>

                  {passwordFeedback && (
                    <p
                      className={`text-xs font-medium px-3 py-2 rounded-lg border ${
                        passwordFeedback.type === 'success'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {passwordFeedback.message}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isUpdatingPassword}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C1917] hover:bg-[#9C5432] disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-sm"
                    >
                      {isUpdatingPassword ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <KeyRound className="w-3.5 h-3.5" />
                      )}
                      <span>{isUpdatingPassword ? 'Mise à jour...' : 'Mettre à jour le mot de passe'}</span>
                    </button>
                  </div>
                </form>

                <div className="p-6 rounded-xl border border-amber-200 bg-amber-50/70 space-y-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                        Restaurer le Catalogue Officiel de Démonstration (20 Pièces)
                      </h3>
                      <p className="text-xs text-amber-800 mt-1">
                        Si vous avez supprimé des éléments par inadvertance, vous pouvez réinitialiser la base de données avec les 20 articles de référence de Décor Home.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleResetCatalog}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold uppercase tracking-wider rounded-lg transition-colors cursor-pointer shadow-sm"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Recharger le Catalogue d'Origine</span>
                  </button>
                </div>

                <div className="p-6 rounded-xl border border-[#CFCAC0] bg-[#E5E2DC] space-y-2">
                  <h3 className="text-xs font-bold text-[#1C1917] uppercase tracking-wide">
                    Stockage & Optimisation des Photos
                  </h3>
                  <p className="text-xs text-[#5E5953] leading-relaxed">
                    Les images importées depuis votre téléphone ou PC sont automatiquement compressées et redimensionnées pour garantir des temps de chargement ultra-rapides sur mobile pour vos clients.
                  </p>
                </div>
              </div>
            )}

          </div>
        )}

      </main>

      {/* Admin Page Footer */}
      <footer className="mt-auto border-t border-[#CFCAC0] bg-[#EFECE6] py-4 px-6 text-center text-xs text-[#5E5953]">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
          <span>Décor Home · Module d'Administration Dédié (Accès restreint)</span>
          <button
            onClick={onNavigatePublic}
            className="text-[#9C5432] hover:underline font-medium cursor-pointer"
          >
            ← Revenir à la vitrine visiteurs
          </button>
        </div>
      </footer>

      {/* Floating Scroll to Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-30 p-3.5 bg-[#4A3C31] hover:bg-[#9C5432] text-white rounded-full shadow-2xl transition-all duration-300 hover:scale-110 flex items-center justify-center group cursor-pointer"
          aria-label="Retour en haut de page"
          title="Retour en haut de page"
        >
          <ArrowUp className="w-5 h-5 transition-transform group-hover:-translate-y-0.5" />
        </button>
      )}

    </div>
  );
};
