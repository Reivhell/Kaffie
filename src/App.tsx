import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Check } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { CartDrawer } from './components/CartDrawer';
import { CashierDashboard } from './components/CashierDashboard';
import { CheckoutView } from './components/CheckoutView';
import { CtaBanner } from './components/CtaBanner';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { InfoModals } from './components/InfoModals';
import { MenuGrid } from './components/MenuGrid';
import { MobileCartBar } from './components/MobileCartBar';
import { Navbar } from './components/Navbar';
import { OrderStatusView } from './components/OrderStatusView';
import { ProductModal } from './components/ProductModal';
import { ScrollReveal } from './components/ScrollReveal';
import { StaffLoginView } from './components/StaffLoginView';
import { TestimonialsSection } from './components/TestimonialsSection';
import { INITIAL_CATEGORIES, INITIAL_MENU_ITEMS } from './data/menuData';
import { auth, testConnection } from './lib/firebase';
import {
  resolveStaffProfile,
  subscribeCategories,
  subscribeMenuItems,
} from './lib/kafieeService';
import type {
  AppView,
  CartItem,
  CategoryRecord,
  DrinkSize,
  InfoModalType,
  MenuItemRecord,
  MenuSortOption,
  OrderRecord,
  StaffRole,
} from './types/menu';
import {
  authEmailToUsername,
  calculateVariantPrices,
  computeCartSummary,
  filterMenuItems,
  getFriendlyErrorMessage,
  getMaxActiveDiscount,
  getPopularFlavorTags,
  makeCartKey,
  reconcileCartWithCatalog,
} from './utils/menuHelpers';

const CART_STORAGE_KEY = 'kafiee_cart_id_v2';
const LAST_ORDER_KEY = 'kafiee_last_order_code_v2';

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadLastOrderCode(): string | null {
  try {
    return window.localStorage.getItem(LAST_ORDER_KEY);
  } catch {
    return null;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('customer-home');
  const [categories, setCategories] = useState<CategoryRecord[]>(INITIAL_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItemRecord[]>(INITIAL_MENU_ITEMS);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catsFallback, setCatsFallback] = useState(false);
  const [itemsFallback, setItemsFallback] = useState(false);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeFlavorTag, setActiveFlavorTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<MenuSortOption>('default');
  const [discountOnly, setDiscountOnly] = useState(false);

  // Customer order state
  const [cart, setCart] = useState<CartItem[]>(() => loadSavedCart());
  const [lastOrderCode, setLastOrderCode] = useState<string | null>(() =>
    loadLastOrderCode()
  );
  const [selectedItem, setSelectedItem] = useState<MenuItemRecord | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<InfoModalType>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auth & RBAC state
  const [authReady, setAuthReady] = useState(false);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);
  const [staffName, setStaffName] = useState<string>('');
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffOffline, setStaffOffline] = useState(false);
  const isBootstrappingRef = useRef(false);

  // Startup connection validation
  useEffect(() => {
    void testConnection();
  }, []);

  // Subscribe to public Firestore catalog (fallback to initial data until seeded)
  useEffect(() => {
    const unsubCats = subscribeCategories(
      (cats) => {
        if (cats.length > 0) {
          setCategories(cats);
          setCatsFallback(false);
        } else {
          setCategories(INITIAL_CATEGORIES);
          setCatsFallback(true);
        }
      },
      () => {
        setCategories(INITIAL_CATEGORIES);
        setCatsFallback(true);
      }
    );

    const unsubMenu = subscribeMenuItems(
      (items) => {
        if (items.length > 0) {
          setMenuItems(items);
          setItemsFallback(false);
        } else {
          setMenuItems(INITIAL_MENU_ITEMS);
          setItemsFallback(true);
        }
        setCatalogLoading(false);
      },
      () => {
        setMenuItems(INITIAL_MENU_ITEMS);
        setItemsFallback(true);
        setCatalogLoading(false);
      }
    );

    return () => {
      unsubCats();
      unsubMenu();
    };
  }, []);

  // Reconcile persisted cart against live catalog updates (price/discount/availability)
  useEffect(() => {
    setCart((prev) => {
      const { cart: next, priceChanged } = reconcileCartWithCatalog(prev, menuItems);
      if (priceChanged) {
        setToastMessage('Harga atau promo di keranjang diperbarui mengikuti menu terbaru.');
      }
      return next;
    });
  }, [menuItems]);

  // Reset active category if Admin hid or deleted it
  useEffect(() => {
    if (activeCategory === 'all') return;
    const stillVisible = categories.some(
      (cat) => cat.id === activeCategory && cat.active
    );
    if (!stillVisible) {
      setActiveCategory('all');
    }
  }, [categories, activeCategory]);

  const syncCurrentUser = async (uid: string | null, fallbackEmail?: string | null) => {
    if (!uid) {
      setCurrentUsername(null);
      setStaffRole(null);
      setStaffName('');
      setStaffOffline(false);
      setStaffLoading(false);
      return null;
    }

    setStaffLoading(true);
    const resolved = await resolveStaffProfile(uid);
    const uname = resolved.username || authEmailToUsername(fallbackEmail) || uid;
    setCurrentUsername(uname);
    setStaffRole(resolved.role);
    setStaffName(resolved.displayName || uname);
    setStaffOffline(Boolean(resolved.offline));
    setStaffLoading(false);
    return resolved;
  };

  // Auth listener & RBAC resolution
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthReady(true);
      if (isBootstrappingRef.current) return;
      await syncCurrentUser(user?.uid ?? null, user?.email ?? null);
    });

    return () => unsub();
  }, []);

  // Persist cart & last order code
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    if (!lastOrderCode) return;
    try {
      window.localStorage.setItem(LAST_ORDER_KEY, lastOrderCode);
    } catch {
      // Ignore storage errors
    }
  }, [lastOrderCode]);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const scrollToMenuSection = () => {
    window.setTimeout(() => {
      const el = document.getElementById('menu');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const navigate = (view: AppView) => {
    setActiveView(view);
    if (view === 'customer-menu') {
      scrollToMenuSection();
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActiveSearchQuery(searchInput);
    setDiscountOnly(false);
    scrollToMenuSection();
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setActiveSearchQuery('');
    setActiveCategory('all');
    setActiveFlavorTag('all');
    setSortBy('default');
    setDiscountOnly(false);
  };

  const handleAddToCart = (
    item: MenuItemRecord,
    size: DrinkSize,
    milk: string,
    quantity: number,
    note: string
  ) => {
    if (!item.available) return;
    const { originalUnitPrice, unitPrice } = calculateVariantPrices(item, size);
    const key = makeCartKey(item.id, size, milk, note);

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.cartKey === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [
        ...prev,
        {
          cartKey: key,
          item,
          size,
          milk,
          quantity,
          note: note.trim(),
          unitPrice,
          originalUnitPrice,
        },
      ];
    });

    setToastMessage(`${item.name} ditambahkan ke keranjang`);
  };

  const handleQuickAdd = (item: MenuItemRecord) => {
    const milk = item.categoryId === 'dessert' ? 'Standar' : 'Susu Full Cream';
    handleAddToCart(item, 'Reguler', milk, 1, '');
  };

  const handleUpdateQuantity = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  };

  const handleClearCart = () => {
    setCart([]);
    setToastMessage('Keranjang dikosongkan.');
  };

  const handleOrderCreated = (order: OrderRecord) => {
    setCart([]);
    setLastOrderCode(order.orderCode);
    setActiveView('customer-order-status');
    setToastMessage(`Pesanan ${order.orderCode} berhasil dikirim!`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOut(auth);
    setActiveView('customer-home');
    setToastMessage('Anda telah keluar dari akun staf.');
  };

  const flavorTags = useMemo(
    () => getPopularFlavorTags(menuItems, 6),
    [menuItems]
  );

  const visibleItems = useMemo(
    () =>
      filterMenuItems(menuItems, {
        categoryId: activeCategory,
        searchQuery: activeSearchQuery,
        discountOnly,
        flavorTag: activeFlavorTag,
        sortBy,
      }),
    [menuItems, activeCategory, activeSearchQuery, discountOnly, activeFlavorTag, sortBy]
  );

  const maxDiscountPercent = useMemo(
    () => getMaxActiveDiscount(menuItems),
    [menuItems]
  );

  const { itemCount, subtotal, savings } = useMemo(
    () => computeCartSummary(cart),
    [cart]
  );

  const hasUnavailableCartItems = useMemo(
    () => cart.some((entry) => !entry.item.available),
    [cart]
  );

  const notify = (msg: string) => setToastMessage(getFriendlyErrorMessage(msg, msg));

  const showMobileCartBar =
    itemCount > 0 &&
    (activeView === 'customer-home' || activeView === 'customer-menu') &&
    !cartOpen &&
    !selectedItem &&
    !activeModal;

  // Role-gated Staff Views
  if (activeView === 'cashier-dashboard' && authReady && staffRole && currentUsername) {
    return (
      <>
        <CashierDashboard
          staffUsername={currentUsername}
          staffName={staffName}
          staffRole={staffRole}
          onLogout={handleLogout}
          onBackToStore={() => navigate('customer-home')}
          onSwitchToAdmin={
            staffRole === 'admin' ? () => navigate('admin-dashboard') : undefined
          }
          onNotify={notify}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-[#2A1F1B] px-5 py-2.5 text-xs font-semibold text-white shadow-lg"
          >
            <Check className="h-3.5 w-3.5 text-[#E8C5B0]" />
            <span>{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  if (
    activeView === 'admin-dashboard' &&
    authReady &&
    staffRole === 'admin' &&
    currentUsername
  ) {
    return (
      <>
        <AdminDashboard
          staffUsername={currentUsername}
          staffName={staffName}
          categories={categories}
          menuItems={menuItems}
          usingFallbackCatalog={catsFallback || itemsFallback}
          onLogout={handleLogout}
          onBackToStore={() => navigate('customer-home')}
          onSwitchToCashier={() => navigate('cashier-dashboard')}
          onNotify={notify}
        />
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-[#2A1F1B] px-5 py-2.5 text-xs font-semibold text-white shadow-lg"
          >
            <Check className="h-3.5 w-3.5 text-[#E8C5B0]" />
            <span>{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#2A1F1B] flex flex-col">
      <Navbar
        cartCount={itemCount}
        activeView={activeView}
        staffRole={staffRole}
        lastOrderCode={lastOrderCode}
        onOpenCart={() => setCartOpen(true)}
        onNavigate={navigate}
        onOpenModal={setActiveModal}
      />

      <main className={`flex-1 ${showMobileCartBar ? 'pb-20 md:pb-0' : ''}`}>
        {activeView === 'staff-login' ||
        activeView === 'cashier-dashboard' ||
        activeView === 'admin-dashboard' ? (
          <StaffLoginView
            currentUsername={currentUsername}
            staffRole={staffRole}
            staffLoading={staffLoading}
            staffOffline={staffOffline}
            onRetryConnection={async () => {
              const user = auth.currentUser;
              await syncCurrentUser(user?.uid ?? null, user?.email ?? null);
            }}
            onGoCustomer={() => navigate('customer-home')}
            onGoDashboard={(role) =>
              navigate(role === 'admin' ? 'admin-dashboard' : 'cashier-dashboard')
            }
            onBootstrapStateChange={(active) => {
              isBootstrappingRef.current = active;
            }}
            onAuthSuccess={async () => {
              const user = auth.currentUser;
              const resolved = await syncCurrentUser(user?.uid ?? null, user?.email ?? null);
              if (resolved?.role === 'admin') {
                navigate('admin-dashboard');
              } else if (resolved?.role === 'cashier') {
                navigate('cashier-dashboard');
              }
            }}
          />
        ) : activeView === 'customer-checkout' ? (
          <CheckoutView
            cart={cart}
            onBackToMenu={() => navigate('customer-menu')}
            onOrderCreated={handleOrderCreated}
          />
        ) : activeView === 'customer-order-status' ? (
          <OrderStatusView
            initialOrderCode={lastOrderCode}
            onSelectOrderCode={(code) => setLastOrderCode(code)}
            onBackToMenu={() => navigate('customer-menu')}
          />
        ) : (
          <>
            <HeroSection
              categories={categories}
              maxDiscountPercent={maxDiscountPercent}
              searchInput={searchInput}
              onSearchInputChange={(val) => {
                setSearchInput(val);
                if (val === '') setActiveSearchQuery('');
              }}
              onSearchSubmit={handleSearchSubmit}
              onClearSearch={() => {
                setSearchInput('');
                setActiveSearchQuery('');
              }}
              activeCategory={activeCategory}
              onSelectCategory={(cat) => {
                setActiveCategory(cat);
                setDiscountOnly(false);
              }}
              onShowDiscounted={() => {
                setActiveCategory('all');
                setSearchInput('');
                setActiveSearchQuery('');
                setDiscountOnly((prev) => !prev);
                scrollToMenuSection();
              }}
              onViewMenu={scrollToMenuSection}
            />

            <MenuGrid
              items={visibleItems}
              categories={categories}
              flavorTags={flavorTags}
              loading={catalogLoading}
              activeCategory={activeCategory}
              activeSearchQuery={activeSearchQuery}
              activeFlavorTag={activeFlavorTag}
              sortBy={sortBy}
              discountOnly={discountOnly}
              onSelectFlavorTag={setActiveFlavorTag}
              onSortChange={setSortBy}
              onResetFilters={handleResetFilters}
              onSelectItem={setSelectedItem}
              onQuickAdd={handleQuickAdd}
            />

            <ScrollReveal>
              <TestimonialsSection />
            </ScrollReveal>

            <ScrollReveal>
              <CtaBanner
                onOrderNow={() => setCartOpen(true)}
                onVisit={() => setActiveModal('locations')}
              />
            </ScrollReveal>
          </>
        )}
      </main>

      <Footer onOpenModal={setActiveModal} onNavigate={navigate} />

      <ProductModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        hasUnavailableItems={hasUnavailableCartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onProceedCheckout={() => {
          if (hasUnavailableCartItems) {
            setToastMessage('Hapus menu yang sedang habis sebelum lanjut ke checkout.');
            return;
          }
          setCartOpen(false);
          navigate('customer-checkout');
        }}
      />

      <MobileCartBar
        itemCount={itemCount}
        subtotal={subtotal}
        savings={savings}
        visible={showMobileCartBar}
        onOpenCart={() => setCartOpen(true)}
      />

      <InfoModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        onExploreMenu={() => navigate('customer-menu')}
      />

      {toastMessage && !cartOpen && !selectedItem && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 z-[35] -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-[#2A1F1B] px-5 py-2.5 text-xs font-semibold text-white shadow-lg transition-transform ${
            showMobileCartBar ? 'bottom-[88px] md:bottom-6' : 'bottom-6'
          }`}
        >
          <Check className="h-3.5 w-3.5 text-[#E8C5B0]" aria-hidden="true" />
          <span className="whitespace-nowrap">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
