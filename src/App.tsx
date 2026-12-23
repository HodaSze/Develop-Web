import { APIProvider } from '@vis.gl/react-google-maps';
import { ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import ErrorBoundary from './components/ErrorBoundary';
import {
  CateringDataProvider,
  useCateringData,
} from './context/CateringDataContext';
import AdminDashboardModal from './components/AdminDashboardModal';
import CreativeStudioPage from './components/CreativeStudioPage';
import OpenerOverlay from './components/OpenerOverlay';
import Navbar from './components/Navbar';
import ComparisonHeroSection from './components/ComparisonHeroSection';
import ParallaxRevealSection from './components/ParallaxRevealSection';
import HeroSection from './components/HeroSection';
import HowToOrderSection from './components/HowToOrderSection';
import WeeklyMenuSection from './components/WeeklyMenuSection';
import PackagePricelistSection from './components/PackagePricelistSection';
import GallerySection from './components/GallerySection';
import TestimonialsSection from './components/TestimonialsSection';
import OrderFormSection, {
  OrderDraftPrefill,
} from './components/OrderFormSection';
import FaqSection from './components/FaqSection';
import Footer from './components/Footer';
import { MenuPackageId } from './data/weeklyMenuData';

const GOOGLE_MAPS_API_KEY = (
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''
).trim();
const HAS_MAPS_API_KEY = GOOGLE_MAPS_API_KEY.length > 0;
const THEME_STORAGE_KEY = 'dcj-theme';

function AdminFloatingTrigger({ onClick }: { onClick: () => void }) {
  const { user, isAdmin } = useCateringData();
  if (!user || !isAdmin) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="fixed bottom-3.5 right-3.5 sm:bottom-5 sm:right-5 z-40 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-[#06140A] hover:bg-[#144D29] text-[#D8FF9E] border border-[#D8FF9E]/30 text-[11px] sm:text-xs font-semibold shadow-[0_12px_28px_rgba(6,20,10,0.28)] transition-colors cursor-pointer"
    >
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Mode Admin</span>
    </button>
  );
}

export default function App() {
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [adminOpen, setAdminOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#admin';
  });
  const [studioOpen, setStudioOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.location.hash === '#studio';
  });
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
  });
  const [pricelistRequest, setPricelistRequest] = useState<{
    id: MenuPackageId;
    seq: number;
  } | null>(null);
  const [orderPrefill, setOrderPrefill] = useState<OrderDraftPrefill | null>(
    null
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#admin') {
        setStudioOpen(false);
        setAdminOpen(true);
      } else if (window.location.hash === '#studio') {
        setAdminOpen(false);
        setStudioOpen(true);
      } else if (studioOpen) {
        setStudioOpen(false);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [studioOpen]);

  const handleCloseAdmin = () => {
    setAdminOpen(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
  };

  const handleExitStudio = () => {
    setStudioOpen(false);
    if (window.location.hash === '#studio') {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const pageContent = (
    <CateringDataProvider>
      {studioOpen ? (
        <CreativeStudioPage onExitStudio={handleExitStudio} />
      ) : (
      <div className="min-h-screen bg-white text-[#06140A] overflow-x-clip transition-colors duration-300">
        {quotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner,
              visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <OpenerOverlay />
        <Navbar
          onOrderClick={() => scrollToSection('order')}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
        />

        <main>
          {/* Section 1: Landing Page Pembanding Bergaya Fluted Glass (Tone Warna Existing) */}
          <ComparisonHeroSection
            isDark={isDark}
            onPrimaryAction={() => scrollToSection('cek-area')}
            onBadgeClick={() => scrollToSection('tentang')}
          />

          {/* Section 2: Kisah Perjalanan Parallax */}
          <ParallaxRevealSection />

          {/* Section 3: Landing Page Sebelumnya + Cek Jangkauan Area */}
          <HeroSection
            onExploreAbout={() => scrollToSection('cara-order')}
            onOrderClick={() => scrollToSection('order')}
            selectedArea={selectedArea}
            onSelectArea={setSelectedArea}
            hasMapsApiKey={HAS_MAPS_API_KEY}
          />

          {/* Section 4: Cara Pemesanan / How to Order */}
          <HowToOrderSection
            selectedArea={selectedArea}
            onNavigateSection={scrollToSection}
          />

          {/* Section 5: Menu Minggu Ini (Sinkron dengan Firestore) */}
          <WeeklyMenuSection
            onViewPricelist={(packageId) => {
              scrollToSection('paket');
              setPricelistRequest((prev) => ({
                id: packageId,
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />

          {/* Section 6: Informasi Paket & Pricelist */}
          <PackagePricelistSection
            selectedArea={selectedArea}
            externalOpenRequest={pricelistRequest}
            onProceedToOrderForm={(selection) => {
              setOrderPrefill((prev) => ({
                ...selection,
                seq: (prev?.seq ?? 0) + 1,
              }));
              window.requestAnimationFrame(() => {
                scrollToSection('order');
              });
            }}
          />

          {/* Section 7: Galeri Makanan */}
          <GallerySection
            onViewPackagePricelist={(packageId) => {
              scrollToSection('paket');
              setPricelistRequest((prev) => ({
                id: packageId,
                seq: (prev?.seq ?? 0) + 1,
              }));
            }}
          />

          {/* Section 8: Testimoni Dailycious */}
          <TestimonialsSection />

          {/* Section 9: Pertanyaan Umum (FAQ) */}
          <FaqSection />

          {/* Section 10: Form Order */}
          <OrderFormSection
            selectedArea={selectedArea}
            onSelectArea={setSelectedArea}
            hasMapsApiKey={HAS_MAPS_API_KEY}
            prefill={orderPrefill}
            onGoToAreaChecker={() => scrollToSection('cek-area')}
          />
        </main>

        <Footer onOpenAdmin={() => setAdminOpen(true)} />
        <AdminFloatingTrigger onClick={() => setAdminOpen(true)} />
        <AdminDashboardModal
          open={adminOpen}
          onClose={handleCloseAdmin}
          hasMapsApiKey={HAS_MAPS_API_KEY}
        />
      </div>
      )}
    </CateringDataProvider>
  );

  if (!HAS_MAPS_API_KEY) {
    return <ErrorBoundary>{pageContent}</ErrorBoundary>;
  }

  return (
    <ErrorBoundary>
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        language="id"
        region="ID"
        libraries={['places', 'geometry', 'marker']}
      >
        {pageContent}
      </APIProvider>
    </ErrorBoundary>
  );
}
