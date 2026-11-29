import React, { useState, useMemo } from 'react';
import { Search, Sparkles, SlidersHorizontal, MessageCircle, Eye, CheckCircle2, AlertCircle } from 'lucide-react';
import { Product, Category, StoreSettings } from '../types';

interface CatalogProps {
  products: Product[];
  settings: StoreSettings;
  onSelectProduct: (product: Product) => void;
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'tous', label: 'Toutes les Pièces' },
  { id: 'luminaires', label: 'Luminaires' },
  { id: 'miroirs', label: 'Miroirs' },
  { id: 'vases-ceramiques', label: 'Vases & Céramiques' },
  { id: 'meubles-appoint', label: "Meubles d'Appoint" },
  { id: 'decoration-murale', label: 'Décoration Murale' },
  { id: 'arts-de-la-table', label: 'Arts de la Table' },
  { id: 'tapis-textiles', label: 'Tapis & Textiles' },
];

export type StatusFilter = 'all' | 'nouveautes' | 'coups-de-coeur' | 'in-stock';
export type SortOption = 'recommended' | 'price-asc' | 'price-desc' | 'newest';

export const Catalog: React.FC<CatalogProps> = ({
  products,
  settings,
  onSelectProduct,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<Category>('tous');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const cleanWhatsappNumber = settings.whatsappNumber.replace(/[^0-9]/g, '');

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Category filter
      if (selectedCategory !== 'tous' && p.category !== selectedCategory) {
        return false;
      }

      // Status filter
      if (statusFilter === 'nouveautes' && p.badge !== 'nouveaute') {
        return false;
      }
      if (statusFilter === 'coups-de-coeur' && p.badge !== 'coup-de-coeur') {
        return false;
      }
      if (statusFilter === 'in-stock' && !p.inStock) {
        return false;
      }

      // Search query (title, reference, material, description)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchTitle = p.title.toLowerCase().includes(query);
        const matchRef = (p.reference || '').toLowerCase().includes(query);
        const matchMaterial = (p.material || '').toLowerCase().includes(query);
        const matchDesc = (p.description || '').toLowerCase().includes(query);
        if (!matchTitle && !matchRef && !matchMaterial && !matchDesc) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'price-asc') {
        if ((!a.price || a.price <= 0) && (!b.price || b.price <= 0)) return 0;
        if (!a.price || a.price <= 0) return 1;
        if (!b.price || b.price <= 0) return -1;
        return a.price - b.price;
      }
      if (sortBy === 'price-desc') return (b.price || 0) - (a.price || 0);
      if (sortBy === 'newest') {
        const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
        const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
        if (timeA !== timeB) return timeB - timeA;
        if (a.badge === 'nouveaute' && b.badge !== 'nouveaute') return -1;
        if (b.badge === 'nouveaute' && a.badge !== 'nouveaute') return 1;
        return 0;
      }
      // default: recommended — newest owner-added/updated items first, then featured, then inStock
      const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
      const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
      if (timeA !== timeB) return timeB - timeA;
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      if (a.inStock && !b.inStock) return -1;
      if (!a.inStock && b.inStock) return 1;
      return 0;
    });
  }, [products, selectedCategory, statusFilter, searchQuery, sortBy]);

  const formatPrice = (price: number) => {
    if (!price || price <= 0) return 'Sur demande';
    return new Intl.NumberFormat('fr-FR').format(price) + ' DZD';
  };

  const getQuickWhatsappUrl = (product: Product) => {
    const refPart = product.reference ? ` (Réf: ${product.reference})` : '';
    const message = `Bonjour Décor Home, je souhaite des informations sur le produit "${product.title}"${refPart} vu sur votre catalogue showroom. Est-il disponible pour une visite ?`;
    return `https://wa.me/${cleanWhatsappNumber}?text=${encodeURIComponent(message)}`;
  };

  return (
    <section id="catalogue" className="py-16 bg-[#E5E2DC] scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-10">
          <p className="text-xs uppercase tracking-widest text-[#9C5432] font-semibold">
            Catalogue Showroom Interactif
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1C1917] font-normal tracking-tight">
            Les Pièces Singulières
          </h2>
          <p className="text-xs sm:text-sm text-[#5E5953] leading-relaxed">
            Parcourez nos collections actuelles exposées en boutique. Cliquez sur chaque pièce pour contempler ses détails, ses dimensions et nous contacter directement sur WhatsApp.
          </p>
        </div>

        {/* Dynamic Category Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 no-scrollbar border-b border-[#CFCAC0]">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium tracking-wide whitespace-nowrap rounded-md transition-colors cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-[#1C1917] text-white shadow-sm'
                    : 'text-[#44403C] hover:text-[#1C1917] hover:bg-[#D8D4CC]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Filters Bar: Search, Status tabs & Sorting */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8 bg-[#EFECE6] p-4 rounded-xl border border-[#CFCAC0] shadow-sm">
          
          {/* Instant Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6E6963]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom, matière (travertin, laiton...), réf..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-[#E5E2DC] border border-[#CFCAC0] rounded-md focus:outline-none focus:border-[#9C5432] text-[#1C1917] placeholder-[#6E6963] transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#5E5953] hover:text-[#1C1917]"
              >
                Effacer
              </button>
            )}
          </div>

          {/* Quick Status Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === 'all'
                  ? 'bg-[#D8D4CC] text-[#1C1917] font-semibold'
                  : 'text-[#5E5953] hover:text-[#1C1917]'
              }`}
            >
              Tous ({products.length})
            </button>
            <button
              onClick={() => setStatusFilter('nouveautes')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === 'nouveautes'
                  ? 'bg-[#D8D4CC] text-[#1C1917] font-semibold'
                  : 'text-[#5E5953] hover:text-[#1C1917]'
              }`}
            >
              Nouveautés
            </button>
            <button
              onClick={() => setStatusFilter('coups-de-coeur')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === 'coups-de-coeur'
                  ? 'bg-[#D8D4CC] text-[#1C1917] font-semibold'
                  : 'text-[#5E5953] hover:text-[#1C1917]'
              }`}
            >
              Coups de cœur
            </button>
            <button
              onClick={() => setStatusFilter('in-stock')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === 'in-stock'
                  ? 'bg-[#D8D4CC] text-[#1C1917] font-semibold'
                  : 'text-[#5E5953] hover:text-[#1C1917]'
              }`}
            >
              En stock
            </button>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#5E5953]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="text-xs bg-[#E5E2DC] border border-[#CFCAC0] rounded-md px-3 py-2 text-[#1C1917] focus:outline-none focus:border-[#9C5432] cursor-pointer"
            >
              <option value="recommended">Sélection Recommandée</option>
              <option value="price-asc">Prix : Croissant</option>
              <option value="price-desc">Prix : Décroissant</option>
              <option value="newest">Nouveautés en premier</option>
            </select>
          </div>

        </div>

        {/* Product Count Indicator */}
        <div className="flex items-center justify-between text-xs text-[#5E5953] mb-6 px-1">
          <span>{filteredProducts.length} pièces exposées</span>
          {(searchQuery || selectedCategory !== 'tous' || statusFilter !== 'all') && (
            <button
              onClick={() => {
                setSelectedCategory('tous');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="text-[#9C5432] hover:underline"
            >
              Réinitialiser tous les filtres
            </button>
          )}
        </div>

        {/* Empty State */}
        {filteredProducts.length === 0 && (
          <div className="text-center py-16 bg-[#EFECE6] rounded-2xl border border-[#CFCAC0] max-w-lg mx-auto p-8 space-y-4">
            <AlertCircle className="w-10 h-10 text-[#6E6963] mx-auto" />
            <h3 className="font-serif text-xl text-[#1C1917]">Aucune pièce trouvée</h3>
            <p className="text-xs sm:text-sm text-[#5E5953]">
              Aucun article ne correspond à votre recherche "{searchQuery}". Essayez d'autres mots-clés comme "laiton", "travertin", "chêne" ou réinitialisez les filtres.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('tous');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className="px-5 py-2.5 bg-[#1C1917] text-white text-xs uppercase tracking-wider rounded-md hover:bg-[#9C5432] transition-colors"
            >
              Voir Tout le Catalogue
            </button>
          </div>
        )}

        {/* Product Grid: 3-column desktop / 2-column mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {filteredProducts.map((product) => {
            const primaryImage = product.images?.[0] || '/assets/images/hero_decor_home_salon_1793732697943.jpg';
            const secondaryImage = product.images?.[1] || primaryImage;

            return (
              <div
                key={product.id}
                className="group bg-[#EFECE6] rounded-xl overflow-hidden border border-[#CFCAC0] hover:border-[#B5AFA4] hover:shadow-lg transition-all duration-300 flex flex-col"
              >
                {/* Image Container with Hover Swap / Zoom */}
                <div 
                  onClick={() => onSelectProduct(product)}
                  className="relative aspect-[4/3] bg-[#DDD9D2] overflow-hidden cursor-pointer"
                >
                  <img
                    src={primaryImage}
                    alt={product.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  />

                  {/* Badges: Clean unboxed metadata per Zero-Pill rules */}
                  <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                    {product.badge === 'coup-de-coeur' && (
                      <span className="text-[10px] tracking-widest uppercase font-semibold text-[#EFECE6] bg-[#9C5432] px-2 py-0.5 rounded shadow-sm">
                        Coup de cœur
                      </span>
                    )}
                    {product.badge === 'nouveaute' && (
                      <span className="text-[10px] tracking-widest uppercase font-semibold text-[#1C1917] bg-[#E5E2DC] px-2 py-0.5 rounded shadow-sm">
                        Nouveauté
                      </span>
                    )}
                    {product.badge === 'exclusivite' && (
                      <span className="text-[10px] tracking-widest uppercase font-semibold text-white bg-[#1C1917] px-2 py-0.5 rounded shadow-sm">
                        Exclusivité
                      </span>
                    )}
                  </div>

                  {/* Stock Status subtle tag */}
                  <div className="absolute top-3 right-3">
                    {product.inStock ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-800 bg-emerald-50/90 backdrop-blur-sm px-2 py-0.5 rounded border border-emerald-200">
                        <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                        <span>En stock</span>
                      </span>
                    ) : (
                      <span className="text-[10px] font-medium text-amber-800 bg-amber-50/90 backdrop-blur-sm px-2 py-0.5 rounded border border-amber-200">
                        Sur commande
                      </span>
                    )}
                  </div>

                  {/* Hover Quick Action Overlay */}
                  <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProduct(product);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#EFECE6] text-[#1C1917] text-xs font-medium rounded-md shadow hover:bg-[#E5E2DC] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Fiche Détaillée</span>
                    </button>
                  </div>
                </div>

                {/* Card Content & Metadata */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    {/* Unboxed Metadata with Typographic Separator */}
                    <div className="flex items-center gap-2 text-[11px] text-[#5E5953] uppercase tracking-wider">
                      <span>{product.category.replace('-', ' ')}</span>
                      {product.reference && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#6E6963]">{product.reference}</span>
                        </>
                      )}
                    </div>

                    {/* Title */}
                    <h3 
                      onClick={() => onSelectProduct(product)}
                      className="font-serif text-lg font-medium text-[#1C1917] group-hover:text-[#9C5432] transition-colors cursor-pointer line-clamp-1"
                    >
                      {product.title}
                    </h3>

                    {/* Material & Dimension preview */}
                    {product.material && (
                      <p className="text-xs text-[#5E5953] line-clamp-1">
                        {product.material}
                      </p>
                    )}
                  </div>

                  {/* Card Bottom: Price & Quick WhatsApp Button */}
                  <div className="pt-3 border-t border-[#DDD9D2] flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] text-[#6E6963] uppercase tracking-wider">Tarif Showroom</span>
                      <span className="text-base font-semibold text-[#1C1917] font-mono tabular-nums">
                        {formatPrice(product.price)}
                      </span>
                    </div>

                    <a
                      href={getQuickWhatsappUrl(product)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Demander des informations sur WhatsApp"
                      className="p-2 text-[#25D366] hover:bg-[#25D366]/10 rounded-md transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MessageCircle className="w-5 h-5" />
                    </a>
                  </div>
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
