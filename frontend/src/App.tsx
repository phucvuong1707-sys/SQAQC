import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, ServerCrash } from 'lucide-react';
import { api, getStoredToken, getStoredUser, setStoredToken, setStoredUser } from './api/client';
import { ConfirmModal } from './components/ConfirmModal';
import { Navbar } from './components/Navbar';
import { ToastContainer } from './components/ToastContainer';
import { AdminView } from './components/admin/AdminView';
import { AmbassadorPortalView } from './components/ambassador/AmbassadorPortalView';
import { LoginScreen } from './components/auth/LoginScreen';
import { RoleGuard } from './components/auth/RoleGuard';
import { CartDrawer } from './components/customer/CartDrawer';
import { CustomerView } from './components/customer/CustomerView';
import { useCart } from './hooks/useCart';
import {
  AdminAmbassador,
  AdminTab,
  AdminUser,
  Ambassador,
  AmbassadorTab,
  AuthTokenResponse,
  AuthUser,
  CustomerTab,
  DashboardSummary,
  GiftSetRequest,
  Order,
  Product,
  SortOption,
  ToastMessage,
  Voucher,
} from './types';
import {
  buildAdminPath,
  buildAmbassadorPath,
  buildCustomerPath,
  getDefaultPathForRole,
  getZoneLabel,
  parseCurrentLocation,
  ResolvedRoute,
} from './utils/rbacRouter';

export function App() {
  const [route, setRoute] = useState<ResolvedRoute>(() => parseCurrentLocation());
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() =>
    getStoredToken() ? getStoredUser() : null
  );
  const [authInitializing, setAuthInitializing] = useState<boolean>(() =>
    Boolean(getStoredToken())
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [ambassadors, setAmbassadors] = useState<Ambassador[]>([]);
  const [selectedAmbassador, setSelectedAmbassador] = useState<Ambassador | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [giftRequests, setGiftRequests] = useState<GiftSetRequest[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [adminAmbassadors, setAdminAmbassadors] = useState<AdminAmbassador[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tất cả');
  const [sort, setSort] = useState<SortOption>('default');

  const [cartOpen, setCartOpen] = useState(false);
  const [lookupInitialPhone, setLookupInitialPhone] = useState<string | undefined>(undefined);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigateTo = useCallback(
    (path: string, options?: { replace?: boolean; scrollTop?: boolean }) => {
      if (typeof window === 'undefined') return;
      const currentFull = `${window.location.pathname}${window.location.hash}`;
      if (currentFull !== path) {
        if (options?.replace) {
          window.history.replaceState(null, '', path);
        } else {
          window.history.pushState(null, '', path);
        }
      }
      setRoute(parseCurrentLocation());
      if (options?.scrollTop !== false) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  // Sync browser back/forward buttons & manual hash edits
  useEffect(() => {
    const handleLocationChange = () => {
      setRoute(parseCurrentLocation());
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  // Restore & verify JWT session on mount against Backend /api/auth/me
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setStoredUser(null);
      setCurrentUser(null);
      setAuthInitializing(false);
      return;
    }
    api
      .getMe()
      .then((user) => {
        setStoredUser(user);
        setCurrentUser(user);
      })
      .catch(() => {
        setStoredToken(null);
        setStoredUser(null);
        setCurrentUser(null);
      })
      .finally(() => {
        setAuthInitializing(false);
      });
  }, []);

  // Handle default redirects & unauthenticated /admin/* -> /login redirect
  useEffect(() => {
    if (authInitializing) return;
    if (route.zone === 'root') {
      if (currentUser) {
        navigateTo(getDefaultPathForRole(currentUser.role), { replace: true });
      } else {
        navigateTo('/store', { replace: true });
      }
    } else if (route.zone === 'login' && currentUser) {
      navigateTo(getDefaultPathForRole(currentUser.role), { replace: true });
    } else if (route.zone === 'admin' && !currentUser) {
      navigateTo('/login', { replace: true });
    }
  }, [authInitializing, route.zone, currentUser, navigateTo]);

  const loadAllData = useCallback(
    async (userOverride?: AuthUser | null) => {
      const activeUser = userOverride !== undefined ? userOverride : currentUser;
      try {
        setBackendError(null);
        const [productsData, vouchersData, ambassadorsData] = await Promise.all([
          api.getProducts(),
          api.getVouchers(),
          api.getAmbassadors(),
        ]);
        setProducts(productsData);
        setVouchers(vouchersData);
        setAmbassadors(ambassadorsData);
        setSelectedAmbassador((prev) =>
          prev ? ambassadorsData.find((a) => a.code === prev.code) ?? null : null
        );

        if (activeUser?.role === 'ADMIN') {
          const [ordersData, giftData, summaryData, adminAmbData, adminUsersData] =
            await Promise.all([
              api.getOrders(),
              api.getGiftRequests(),
              api.getDashboardSummary(),
              api.getAdminAmbassadors(),
              api.getAdminUsers(),
            ]);
          setOrders(ordersData);
          setGiftRequests(giftData);
          setSummary(summaryData);
          setAdminAmbassadors(adminAmbData);
          setAdminUsers(adminUsersData);
        } else {
          setOrders([]);
          setGiftRequests([]);
          setSummary(null);
          setAdminAmbassadors([]);
          setAdminUsers([]);
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Không thể kết nối máy chủ Spring Boot (http://localhost:8080)';
        setBackendError(msg);
      } finally {
        setLoading(false);
      }
    },
    [currentUser]
  );

  useEffect(() => {
    if (!authInitializing) {
      void loadAllData(currentUser);
    }
  }, [authInitializing, currentUser, loadAllData]);

  // Auto-reconnect smoothly once Spring Boot finishes starting on port 8080
  useEffect(() => {
    if (!backendError) return;
    const timer = window.setTimeout(() => {
      void loadAllData(currentUser);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [backendError, currentUser, loadAllData]);

  const handleAuthenticated = (auth: AuthTokenResponse) => {
    setStoredToken(auth.token);
    setStoredUser(auth.user);
    setCurrentUser(auth.user);
    setLoading(true);
    const defaultPath = getDefaultPathForRole(auth.user.role);
    navigateTo(defaultPath, { replace: true });
    void loadAllData(auth.user);
  };

  const handleLogout = useCallback(() => {
    setStoredToken(null);
    setStoredUser(null);
    setCurrentUser(null);
    setOrders([]);
    setGiftRequests([]);
    setSummary(null);
    setAdminAmbassadors([]);
    setAdminUsers([]);
    setCartOpen(false);
    navigateTo('/login', { replace: true });
    notify('info', 'Đã đăng xuất', 'Phiên đăng nhập đã kết thúc an toàn.');
  }, [navigateTo, notify]);

  const handleCustomerTabChange = useCallback(
    (nextTab: CustomerTab) => {
      navigateTo(buildCustomerPath(nextTab));
    },
    [navigateTo]
  );

  const handleAmbassadorTabChange = useCallback(
    (nextTab: AmbassadorTab) => {
      navigateTo(buildAmbassadorPath(nextTab));
    },
    [navigateTo]
  );

  const handleAdminTabChange = useCallback(
    (nextTab: AdminTab) => {
      navigateTo(buildAdminPath(nextTab));
    },
    [navigateTo]
  );

  const handleGoValidHome = useCallback(() => {
    if (currentUser) {
      navigateTo(getDefaultPathForRole(currentUser.role));
    } else {
      navigateTo('/store');
    }
  }, [currentUser, navigateTo]);

  const cart = useCart(products);

  const handleAddToCart = (product: Product, quantity = 1) => {
    const result = cart.addItem(product, quantity);
    if (result.ok) {
      const desc = quantity > 1 ? `${product.name} (×${quantity})` : product.name;
      notify('success', 'Đã thêm vào giỏ hàng Sen', desc);
    } else if (result.reason) {
      notify('warning', 'Không thể thêm sản phẩm', result.reason);
    }
  };

  const handleConfirmResetSeed = async () => {
    setResetting(true);
    try {
      const res = await api.resetSeedData();
      cart.clearCart();
      setSearch('');
      setCategory('Tất cả');
      setSort('default');
      setSelectedAmbassador(null);
      setLookupInitialPhone(undefined);
      await loadAllData();
      setResetModalOpen(false);
      notify('success', 'Reset dữ liệu mẫu thành công', res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể khôi phục dữ liệu mẫu';
      notify('error', 'Reset thất bại', msg);
    } finally {
      setResetting(false);
    }
  };

  const handleGoToLookupWithPhone = (phone: string) => {
    setLookupInitialPhone(phone);
    navigateTo(buildCustomerPath('lookup'));
  };

  const handleCopyReferralCode = useCallback(
    (code: string) => {
      void navigator.clipboard?.writeText(code);
      notify(
        'success',
        `Đã sao chép mã ${code}`,
        'Chia sẻ mã này để khách hàng nhận ưu đãi đối tác và ghi nhận hoa hồng.'
      );
    },
    [notify]
  );

  // 1. Brief splash loader while verifying existing JWT token on page reload / direct URL entry
  if (authInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f9]">
        <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-6 py-4 text-sm font-medium text-[#14121a] shadow-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#5e27f7]" />
          <span>Đang xác thực phiên làm việc LotusShop...</span>
        </div>
      </div>
    );
  }

  // 2. Full Split-Screen Login View (also handles unauthenticated /admin/*)
  if (route.zone === 'login' || (route.zone === 'admin' && !currentUser)) {
    return (
      <>
        <LoginScreen
          onAuthenticated={handleAuthenticated}
          onBackToStore={() => navigateTo('/store')}
          notify={notify}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // 3. Full-Width Horizontal Top Navbar Admin Console strictly for ADMIN on /admin/*
  if (route.zone === 'admin' && currentUser?.role === 'ADMIN') {
    return (
      <>
        <AdminView
          activeTab={route.adminTab}
          onTabChange={handleAdminTabChange}
          currentUser={currentUser}
          onLogout={handleLogout}
          onRequestReset={() => setResetModalOpen(true)}
          isResetting={resetting}
          backendError={backendError}
          summary={summary}
          products={products}
          orders={orders}
          ambassadors={adminAmbassadors}
          users={adminUsers}
          giftRequests={giftRequests}
          loading={loading}
          onDataChanged={() => loadAllData()}
          notify={notify}
        />

        <ConfirmModal
          open={resetModalOpen}
          title="Khôi phục Dữ liệu Mẫu LotusShop?"
          description="Thao tác dành riêng cho Admin: khôi phục 8 sản phẩm Sen, 2 voucher, 3 Đại sứ, 4 đơn hàng, 2 dự án Set Quà và 6 tài khoản mẫu ban đầu."
          confirmText="Reset Dữ liệu Mẫu"
          cancelText="Hủy bỏ"
          variant="primary"
          isLoading={resetting}
          onConfirm={handleConfirmResetSeed}
          onCancel={() => setResetModalOpen(false)}
        />

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // 4. Customer / Ambassador Stage & Strict RBAC Route Guard for Cross-Role Access Attempts
  return (
    <div className="lotus-outer-shell">
      <div className="stage-card" id="top">
        <Navbar
          currentUser={currentUser}
          customerTab={route.customerTab}
          onCustomerTabChange={handleCustomerTabChange}
          ambassadorTab={route.ambassadorTab}
          onAmbassadorTabChange={handleAmbassadorTabChange}
          adminTab={route.adminTab}
          onAdminTabChange={handleAdminTabChange}
          onGoHome={handleGoValidHome}
          onOpenAuth={() => navigateTo('/login')}
          onLogout={handleLogout}
          cartCount={cart.totalQuantity}
          onOpenCart={() => setCartOpen(true)}
          onRequestReset={() => setResetModalOpen(true)}
          isResetting={resetting}
          selectedAmbassador={selectedAmbassador}
          onCopyReferralCode={handleCopyReferralCode}
        />

        <main className="px-[clamp(16px,3.2vw,44px)] pt-2">
          {backendError && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[#fbc7de] bg-[#ffeef5] p-4 text-[#14121a]">
              <div className="flex items-start gap-3">
                <ServerCrash className="mt-0.5 h-5 w-5 shrink-0 text-[#ff559d]" />
                <div className="text-sm">
                  <p className="font-semibold text-[#14121a]">
                    Chưa kết nối được với API Backend &amp; Cơ sở dữ liệu LotusShop
                  </p>
                  <p className="mt-0.5 text-xs text-[#6f6d78]">
                    {backendError}. Hãy đảm bảo Spring Boot đang chạy tại cổng 8080 (MariaDB hoặc
                    H2).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadAllData();
                }}
                className="btn-dark-pill !px-4 !py-2 !text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Thử kết nối lại</span>
              </button>
            </div>
          )}

          {/* Zone 1: Customer Storefront (Guest & CUSTOMER only; blocks AMBASSADOR and ADMIN) */}
          {(route.zone === 'customer' || route.zone === 'root') &&
            (!currentUser || currentUser.role === 'CUSTOMER' ? (
              <CustomerView
                activeTab={route.customerTab}
                onTabChange={handleCustomerTabChange}
                products={products}
                vouchers={vouchers}
                ambassadors={ambassadors}
                selectedAmbassador={selectedAmbassador}
                onSelectAmbassador={setSelectedAmbassador}
                loadingProducts={loading}
                search={search}
                onSearchChange={setSearch}
                category={category}
                onCategoryChange={setCategory}
                sort={sort}
                onSortChange={setSort}
                cartItems={cart.items}
                onAddToCart={handleAddToCart}
                onOpenCart={() => setCartOpen(true)}
                lookupInitialPhone={lookupInitialPhone}
                currentUser={currentUser}
                onRequestLogin={() => navigateTo('/login')}
                onOpenAmbassadorPortal={() => navigateTo('/ambassador')}
                onOrderCancelled={() => loadAllData()}
                onGiftRequestCreated={() => loadAllData()}
                notify={notify}
              />
            ) : (
              <div className="py-4">
                <RoleGuard
                  allowedRoles={['CUSTOMER']}
                  currentUser={currentUser}
                  targetAreaLabel={getZoneLabel('customer')}
                  attemptedPath={route.rawPath}
                  onGoToValidHome={handleGoValidHome}
                  onRequestLogin={() => navigateTo('/login')}
                  onLogoutAndSwitch={handleLogout}
                >
                  {null}
                </RoleGuard>
              </div>
            ))}

          {/* Zone 2: Ambassador B2A Portal (Strictly AMBASSADOR only) */}
          {route.zone === 'ambassador' && (
            <div className="py-4">
              <RoleGuard
                allowedRoles={['AMBASSADOR']}
                currentUser={currentUser}
                targetAreaLabel={getZoneLabel('ambassador')}
                attemptedPath={route.rawPath}
                onGoToValidHome={handleGoValidHome}
                onRequestLogin={() => navigateTo('/login')}
                onLogoutAndSwitch={handleLogout}
              >
                {currentUser && (
                  <AmbassadorPortalView
                    activeTab={route.ambassadorTab}
                    onTabChange={handleAmbassadorTabChange}
                    ambassadors={ambassadors}
                    products={products}
                    vouchers={vouchers}
                    currentUser={currentUser}
                    onProfileUpdated={async (updated) => {
                      await loadAllData();
                      setCurrentUser((prev) =>
                        prev &&
                        prev.ambassadorCode &&
                        prev.ambassadorCode.toLowerCase() === updated.code.toLowerCase()
                          ? { ...prev, fullName: updated.name, phone: updated.phone }
                          : prev
                      );
                    }}
                    notify={notify}
                  />
                )}
              </RoleGuard>
            </div>
          )}

          {/* Zone 3: Admin Route Guard when CUSTOMER or AMBASSADOR attempts to enter /admin/* */}
          {route.zone === 'admin' && (
            <div className="py-4">
              <RoleGuard
                allowedRoles={['ADMIN']}
                currentUser={currentUser}
                targetAreaLabel={getZoneLabel('admin')}
                attemptedPath={route.rawPath}
                onGoToValidHome={handleGoValidHome}
                onRequestLogin={() => navigateTo('/login')}
                onLogoutAndSwitch={handleLogout}
              >
                {null}
              </RoleGuard>
            </div>
          )}

          {/* Unknown / Invalid Route Guard */}
          {route.zone === 'unknown' && (
            <div className="py-4">
              <RoleGuard
                allowedRoles={[]}
                currentUser={currentUser}
                targetAreaLabel="Đường dẫn không hợp lệ hoặc bị hạn chế"
                attemptedPath={route.rawPath}
                onGoToValidHome={handleGoValidHome}
                onRequestLogin={() => navigateTo('/login')}
                onLogoutAndSwitch={handleLogout}
              >
                {null}
              </RoleGuard>
            </div>
          )}
        </main>

        {/* Role-Aware Minimal Footer */}
        <footer className="mt-16 border-t border-[#ecebf0] px-[clamp(16px,3.2vw,44px)] pt-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            {(!currentUser || currentUser.role === 'CUSTOMER') && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#111827]">
                <button
                  type="button"
                  onClick={() => handleCustomerTabChange('store')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Khám phá
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomerTabChange('products')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Cửa hàng Sen
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomerTabChange('gift-service')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Set Quà
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomerTabChange('lookup')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Tra cứu đơn
                </button>
                <button
                  type="button"
                  onClick={() => handleCustomerTabChange('profile')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Hồ sơ khách hàng
                </button>
              </div>
            )}

            {currentUser?.role === 'AMBASSADOR' && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#14121a]">
                <button
                  type="button"
                  onClick={() => handleAmbassadorTabChange('overview')}
                  className="transition hover:text-[#c81e68]"
                >
                  Hoa hồng &amp; Giới thiệu
                </button>
                <button
                  type="button"
                  onClick={() => handleAmbassadorTabChange('orders')}
                  className="transition hover:text-[#c81e68]"
                >
                  Đơn giới thiệu
                </button>
                <button
                  type="button"
                  onClick={() => handleAmbassadorTabChange('ecosystem')}
                  className="transition hover:text-[#c81e68]"
                >
                  Hệ sinh thái B2A2C
                </button>
                <button
                  type="button"
                  onClick={() => handleAmbassadorTabChange('b2a-impact')}
                  className="transition hover:text-[#c81e68]"
                >
                  Hiệu quả B2A
                </button>
                <button
                  type="button"
                  onClick={() => handleAmbassadorTabChange('curated')}
                  className="transition hover:text-[#c81e68]"
                >
                  Góc Tuyển Chọn
                </button>
                <button
                  type="button"
                  onClick={() => handleAmbassadorTabChange('profile')}
                  className="transition hover:text-[#c81e68]"
                >
                  Hồ sơ Đại sứ
                </button>
              </div>
            )}

            {currentUser?.role === 'ADMIN' && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#111827]">
                <button
                  type="button"
                  onClick={() => handleAdminTabChange('dashboard')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Tổng quan
                </button>
                <button
                  type="button"
                  onClick={() => handleAdminTabChange('products')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Sản phẩm
                </button>
                <button
                  type="button"
                  onClick={() => handleAdminTabChange('orders')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Đơn hàng
                </button>
                <button
                  type="button"
                  onClick={() => handleAdminTabChange('ambassadors')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Đại sứ &amp; Hoa hồng
                </button>
                <button
                  type="button"
                  onClick={() => handleAdminTabChange('users')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Người dùng &amp; Quyền
                </button>
                <button
                  type="button"
                  onClick={() => handleAdminTabChange('profile')}
                  className="transition hover:text-[#7C3AED]"
                >
                  Hồ sơ Quản trị
                </button>
              </div>
            )}

            <div className="text-[12px] text-[#6f6d78]">
              Phân quyền bảo mật JWT RBAC • 3 Vai trò độc lập
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#6f6d78]">
            <span>
              <strong className="font-medium text-[#14121a]">LotusShop</strong> — Hệ sinh thái
              Thương mại Sản phẩm Sen &amp; Thiên nhiên (B2A2C)
            </span>
            <span>Tinh hoa Sen Việt • Sản phẩm thuần thiên nhiên &amp; Quà tặng thiết kế riêng</span>
          </div>
        </footer>
      </div>

      {(!currentUser || currentUser.role === 'CUSTOMER') && (
        <CartDrawer
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          items={cart.items}
          products={products}
          vouchers={vouchers}
          ambassadors={ambassadors}
          selectedAmbassador={selectedAmbassador}
          onSelectAmbassador={setSelectedAmbassador}
          subtotal={cart.subtotal}
          onUpdateQty={cart.updateQuantity}
          onRemoveItem={cart.removeItem}
          onClearCart={cart.clearCart}
          onOrderCreated={() => loadAllData()}
          onGoToLookupWithPhone={handleGoToLookupWithPhone}
          notify={notify}
        />
      )}

      <ConfirmModal
        open={resetModalOpen}
        title="Khôi phục Dữ liệu Mẫu LotusShop?"
        description="Thao tác dành riêng cho Admin: khôi phục 8 sản phẩm Sen, 2 voucher, 3 Đại sứ, 4 đơn hàng, 2 dự án Set Quà và 6 tài khoản mẫu ban đầu."
        confirmText="Reset Dữ liệu Mẫu"
        cancelText="Hủy bỏ"
        variant="primary"
        isLoading={resetting}
        onConfirm={handleConfirmResetSeed}
        onCancel={() => setResetModalOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
