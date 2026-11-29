import React from 'react';
import { MessageCircle, Instagram, Phone, ArrowUp, Mail, ArrowUpRight } from 'lucide-react';
import { StoreSettings } from '../types';

interface FooterProps {
  settings: StoreSettings;
  onOpenAdmin?: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onOpenAdmin,
  onNavigateSection,
}) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cleanWhatsapp = settings.whatsappNumber.replace(/[^0-9]/g, '');

  return (
    <footer className="bg-[#1C1917] text-[#FAF8F5] border-t border-[#292524] pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
        {/* Top Footer 4-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          
          {/* Brand & Manifesto (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <h3 className="font-serif text-2xl sm:text-3xl tracking-widest uppercase font-semibold text-white">
              DÉCOR HOME
            </h3>
            <p className="text-xs uppercase tracking-widest text-[#C87D55] font-medium">
              L'Art de Vivre & Décoration d'Intérieur
            </p>
            <p className="text-xs sm:text-sm text-[#A8A29E] leading-relaxed max-w-sm">
              Showroom de mobilier d'exception, luminaires et céramiques d'art. Nous sélectionnons des pièces singulières conçues pour traverser les époques avec noblesse et authenticité.
            </p>

            <div className="pt-2 flex items-center gap-4 text-xs">
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D6CEBE] hover:text-white transition-colors"
              >
                Instagram
              </a>
              <span>·</span>
              <a
                href={settings.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D6CEBE] hover:text-white transition-colors"
              >
                TikTok
              </a>
              <span>·</span>
              <a
                href={`https://wa.me/${cleanWhatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D6CEBE] hover:text-[#25D366] transition-colors"
              >
                WhatsApp Direct
              </a>
            </div>
          </div>

          {/* Navigation Links (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-white">
              Navigation
            </h4>
            <ul className="space-y-2 text-xs text-[#A8A29E]">
              <li>
                <button
                  onClick={() => onNavigateSection('accueil')}
                  className="hover:text-white transition-colors"
                >
                  Accueil & Inspirations
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateSection('catalogue')}
                  className="hover:text-white transition-colors"
                >
                  Catalogue des Pièces
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateSection('lookbook')}
                  className="hover:text-white transition-colors"
                >
                  Le Lookbook Déco
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateSection('showroom')}
                  className="hover:text-white transition-colors"
                >
                  Le Showroom à Béjaïa
                </button>
              </li>
            </ul>
          </div>

          {/* Showroom Location & Contact (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-widest text-white">
              Le Showroom
            </h4>
            <p className="text-xs text-[#A8A29E] leading-relaxed">
              {settings.address}<br />
              {settings.city}
            </p>
            <div className="text-xs text-[#A8A29E] pt-1 space-y-0.5">
              <p>
                <span className="text-white font-medium">Horaires : </span>
                {settings.hoursWeekday}
              </p>
              {settings.hoursWeekend && (
                <p className="text-[#78716C]">{settings.hoursWeekend}</p>
              )}
            </div>

            <div className="pt-2">
              <a
                href={`tel:${settings.phone}`}
                className="inline-flex items-center gap-2 text-xs text-white hover:text-[#C87D55] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#C87D55]" />
                <span>{settings.phone}</span>
              </a>
            </div>
          </div>

        </div>

        {/* Bottom Bar: Exact Copyright */}
        <div className="pt-8 border-t border-[#292524] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78716C]">
          <p className="text-[#A8A29E] flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span>2026. Tous droits réservés :</span>
            <a
              href="mailto:intrimind@gmail.com?subject=Contact%20depuis%20D%C3%A9cor%20Home"
              title="Contacter Intrimind par e-mail : intrimind@gmail.com"
              aria-label="Envoyer un e-mail à Intrimind, Béjaïa (intrimind@gmail.com)"
              className="group relative inline-flex items-center gap-1.5 overflow-hidden rounded-md border border-[#C87D55]/45 bg-[#26211E] px-2.5 py-1 shadow-[0_0_16px_rgba(200,125,85,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#E2956A] hover:shadow-[0_0_24px_rgba(200,125,85,0.48)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C87D55]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#F5E6D3]/20 to-transparent animate-shimmer-sweep"
              />
              <Mail className="relative w-3.5 h-3.5 text-[#E2956A] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6" />
              <span className="relative font-semibold tracking-wide bg-gradient-to-r from-[#F5E6D3] via-[#E2956A] to-[#F5E6D3] bg-clip-text text-transparent">
                Intrimind, Béjaïa.
              </span>
              <ArrowUpRight className="relative w-3 h-3 text-[#C87D55] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F5E6D3]" />
            </a>
          </p>

          <button
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 text-[#78716C] hover:text-white transition-colors cursor-pointer"
            title="Remonter en haut de page"
          >
            <span>Haut de page</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
};

