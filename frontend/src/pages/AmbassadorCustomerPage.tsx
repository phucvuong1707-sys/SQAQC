import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Copy,
  Gift,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  User,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { ProductDetailModal } from '../components/products/ProductDetailModal';
import { resolveAmbassadorAvatar } from '../data/b2aPagesContent';
import { Ambassador, B2AAnalytics, CartItem, CustomerTab, Product, Voucher } from '../types';
import { FALLBACK_PRODUCT_IMAGE, formatVND } from '../utils/format';

interface AmbassadorCustomerPageProps {
  ambassadors: Ambassador[];
  products: Product[];
  vouchers: Voucher[];
  cart: CartItem[];
  selectedAmbassador: Ambassador | null;
  onSelectAmbassador: (ambassador: Ambassador, openStore?: boolean) => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onNavigateTab: (tab: CustomerTab) => void;
  onOpenAmbassadorPortal: () => void;
  notify: (
    type: 'success' | 'error' | 'info' | 'warning',
    title: string,
    message: string
  ) => void;
}

const ACCENT_CARD_HEADERS = [
  {
    gradient: 'linear-gradient(135deg, #5e27f7 0%, #7d52ff 100%)',
    borderActive: 'border-[#5e27f7] ring-4 ring-[#5e27f7]/15',
  },
  {
    gradient: 'linear-gradient(135deg, #fa7921 0%, #ffce2b 100%)',
    borderActive: 'border-[#fa7921] ring-4 ring-[#fa7921]/15',
  },
  {
    gradient: 'linear-gradient(135deg, #ff559d 0%, #ff6bab 100%)',
    borderActive: 'border-[#ff559d] ring-4 ring-[#ff559d]/15',
  },
];

export const AmbassadorCustomerPage: React.FC<AmbassadorCustomerPageProps> = ({
  ambassadors,
  products,
  vouchers,
  cart,
  selectedAmbassador,
  onSelectAmbassador,
  onAddToCart,
  onNavigateTab,
  onOpenAmbassadorPortal,
  notify,
}) => {
  const [analytics, setAnalytics] = useState<B2AAnalytics | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [profileModalAmb, setProfileModalAmb] = useState<Ambassador | null>(null);

  useEffect(() => {
    void api
      .getB2AAnalytics()
      .then(setAnalytics)
      .catch(() => {
        // Non-blocking fallback when analytics request fails
      });
  }, []);

  const activeAmb = useMemo(
    () => selectedAmbassador ?? ambassadors[0] ?? null,
    [selectedAmbassador, ambassadors]
  );

  const perfByCode = useMemo(() => {
    const map = new Map<string, B2AAnalytics['ambassadorPerformances'][number]>();
    for (const item of analytics?.ambassadorPerformances ?? []) {
      map.set(item.code.toUpperCase(), item);
    }
    return map;
  }, [analytics]);

  const curatedProducts = useMemo(() => {
    if (!activeAmb) return products.slice(0, 4);
    const matched = products.filter((p) => activeAmb.curatedProductIds?.includes(p.id));
    return matched.length > 0 ? matched : products.slice(0, 4);
  }, [activeAmb, products]);

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      notify(
        'success',
        'Đã sao chép mã Đại sứ',
        `Mã đối tác ${code} đã được lưu vào bộ nhớ tạm.`
      );
      window.setTimeout(() => setCopiedCode(null), 2200);
    } catch {
      notify('info', 'Mã ưu đãi đối tác', `Hãy dùng mã ${code} tại giỏ hàng để nhận ưu đãi đối tác.`);
    }
  };

  const activeVouchers = useMemo(() => vouchers.filter((v) => v.active), [vouchers]);

  return (
    <div className="space-y-12 pb-6">
      {/* SECTION 1: HERO & AMBASSADOR SHOWCASE CARDS (100% DB DATA) */}
      <section className="space-y-6">
        <div className="rounded-[26px] border-2 border-slate-300 bg-[#f7f7f9] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border-2 border-slate-300 text-xs font-extrabold text-[#14121a] shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#5e27f7]" />
                <span>
                  Mạng lưới {ambassadors.length} Đại sứ &amp; Khách hàng Lotus Shop (Dữ liệu trực tiếp)
                </span>
              </div>
              <h1 className="mt-4 font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#14121a] leading-[1.12] tracking-tight">
                Kết Nối Đúng Góc Đại Sứ,{' '}
                <span className="text-[#5e27f7]">
                  Nhận Ưu Đãi -{activeAmb?.partnerDiscountRate ?? 5}%
                </span>{' '}
                &amp; Lan Tỏa Quỹ Xanh
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Chọn Đại sứ đang hoạt động trên hệ thống để xem hồ sơ chi tiết, mở Góc Tuyển Chọn
                sản phẩm Sen và tự động áp dụng chiết khấu đối tác tại giỏ hàng.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('gift-service')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#ffce2b] hover:bg-[#f5c218] text-[#14121a] text-sm font-extrabold border-2 border-[#14121a]/15 shadow-sm transition-colors"
              >
                <Gift className="w-4 h-4" />
                Đặt Set Quà Doanh Nghiệp
              </button>
              <button
                type="button"
                onClick={onOpenAmbassadorPortal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#14121a] hover:bg-[#2a2735] text-white text-sm font-bold shadow-sm transition-colors"
              >
                <Award className="w-4 h-4 text-[#ffce2b]" />
                Vào Portal Đại Sứ
              </button>
            </div>
          </div>
        </div>

        {/* Live DB Ambassador Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {ambassadors.map((amb, idx) => {
            const theme = ACCENT_CARD_HEADERS[idx % ACCENT_CARD_HEADERS.length];
            const isSelected = activeAmb?.code === amb.code;
            const curatedCount = amb.curatedProductIds?.length ?? 0;
            const livePerf = perfByCode.get(amb.code.toUpperCase());

            return (
              <div
                key={amb.id}
                className={`rounded-[26px] border-2 bg-white overflow-hidden transition-all shadow-sm hover:shadow-md flex flex-col ${
                  isSelected ? theme.borderActive : 'border-slate-300 hover:border-slate-400'
                }`}
              >
                <div
                  className="px-5 py-4 text-white flex items-center justify-between gap-2"
                  style={{ background: theme.gradient }}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider bg-black/20 backdrop-blur-sm px-2.5 py-1 rounded-full truncate">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{amb.segment}</span>
                  </span>
                  {livePerf && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#ffce2b] text-[#14121a] text-[10.5px] font-extrabold shrink-0">
                      {livePerf.tier.replace('Lotus ', '')}
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3.5">
                      <img
                        src={resolveAmbassadorAvatar(amb)}
                        alt={amb.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                        }}
                        className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-300 shadow-sm shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-bold text-[#14121a] leading-snug">
                          {amb.name}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                          {amb.email}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border-2 border-slate-300 bg-[#f7f7f9] px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                          Mã ưu đãi đối tác
                        </p>
                        <p className="font-mono text-sm font-extrabold text-[#5e27f7]">
                          {amb.code}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyCode(amb.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-slate-300 hover:border-[#5e27f7] text-xs font-bold text-[#14121a] transition-colors"
                      >
                        {copiedCode === amb.code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            Chép mã
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{amb.bio}</p>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl border border-[#ff559d]/30 bg-[#ff559d]/10 px-3 py-2 text-center">
                        <p className="font-display text-base font-extrabold text-[#d6337c]">
                          -{amb.partnerDiscountRate}%
                        </p>
                        <p className="text-[11px] font-semibold text-slate-700">Ưu đãi cho Khách</p>
                      </div>
                      <div className="rounded-xl border border-[#5e27f7]/30 bg-[#5e27f7]/10 px-3 py-2 text-center">
                        <p className="font-display text-base font-extrabold text-[#5e27f7]">
                          {curatedCount} tuyệt phẩm
                        </p>
                        <p className="text-[11px] font-semibold text-slate-700">
                          Hoa hồng {amb.commissionRate}%
                        </p>
                      </div>
                    </div>

                    {livePerf && (
                      <div className="rounded-xl border border-slate-200 bg-[#f7f7f9] px-3 py-2 flex items-center justify-between text-[11px] text-slate-600">
                        <span>
                          Đơn chốt: <strong className="text-[#14121a]">{livePerf.completedOrders}</strong>
                        </span>
                        <span>
                          Set Quà: <strong className="text-[#14121a]">{livePerf.giftRequestCount}</strong>
                        </span>
                        <span>
                          DT: <strong className="text-emerald-700">{formatVND(livePerf.completedRevenue)}</strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => onSelectAmbassador(amb, false)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                        isSelected
                          ? 'bg-[#5e27f7] text-white shadow-sm'
                          : 'bg-[#14121a] hover:bg-[#5e27f7] text-white'
                      }`}
                    >
                      <Store className="w-4 h-4" />
                      {isSelected
                        ? `Đang mở Góc ${amb.code}`
                        : `Kích hoạt Mã ${amb.code} (-${amb.partnerDiscountRate}%)`}
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setProfileModalAmb(amb)}
                        className="py-2 px-3 rounded-xl border-2 border-slate-300 hover:border-[#5e27f7] bg-white text-xs font-bold text-[#14121a] inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <User className="w-3.5 h-3.5 text-[#5e27f7]" />
                        Hồ sơ Đại sứ
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAmbassador(amb, false);
                          onNavigateTab('gift-service');
                        }}
                        className="py-2 px-3 rounded-xl border-2 border-slate-300 hover:border-[#fa7921] bg-white text-xs font-bold text-[#14121a] inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Gift className="w-3.5 h-3.5 text-[#fa7921]" />
                        Đặt Set Quà
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: LIVE CURATED STOREFRONT OF SELECTED AMBASSADOR */}
      {activeAmb && (
        <section className="rounded-[26px] border-2 border-slate-300 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-4">
              <img
                src={resolveAmbassadorAvatar(activeAmb)}
                alt={activeAmb.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-[#5e27f7] shadow-sm"
              />
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#5e27f7]/10 text-[#5e27f7] text-[11px] font-extrabold">
                  GÓC TUYỂN CHỌN ĐẠI SỨ • {activeAmb.code}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#14121a] mt-1">
                  Bộ Sưu Tập Sen Được {activeAmb.name} Đề Xuất
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectAmbassador(activeAmb, true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#5e27f7] hover:bg-[#4918d4] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors self-start md:self-auto"
            >
              Mở toàn bộ tại Cửa hàng Sen
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {curatedProducts.map((product) => {
              const discountedPrice = Math.round(
                product.price * (1 - activeAmb.partnerDiscountRate / 100)
              );
              return (
                <div
                  key={product.id}
                  className="group rounded-2xl border-2 border-slate-300 bg-[#f7f7f9] hover:bg-white hover:border-[#5e27f7] overflow-hidden transition-all flex flex-col"
                >
                  <div
                    onClick={() => setDetailProduct(product)}
                    className="relative aspect-[4/3] bg-white overflow-hidden cursor-pointer border-b border-slate-200"
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_PRODUCT_IMAGE;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#14121a]/85 text-white text-[10px] font-bold">
                      {product.category}
                    </span>
                    <span className="absolute top-2.5 right-2.5 px-2 py-1 rounded-full bg-[#ffce2b] text-[#14121a] text-[10px] font-extrabold">
                      -{activeAmb.partnerDiscountRate}%
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3
                        onClick={() => setDetailProduct(product)}
                        className="font-display text-sm font-bold text-[#14121a] line-clamp-2 cursor-pointer hover:text-[#5e27f7]"
                      >
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-200">
                      <div className="flex items-baseline justify-between gap-2">
                        <div>
                          <span className="font-display text-base font-extrabold text-[#5e27f7]">
                            {formatVND(discountedPrice)}
                          </span>
                          <span className="ml-1.5 text-[11px] text-slate-400 line-through">
                            {formatVND(product.price)}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">
                          Còn {product.stock}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={product.stock <= 0}
                          onClick={() => onAddToCart(product, 1)}
                          className="flex-1 py-2 px-3 rounded-xl bg-[#14121a] hover:bg-[#5e27f7] disabled:bg-slate-300 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          {product.stock > 0 ? 'Thêm giỏ hàng' : 'Hết hàng'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="py-2 px-3 rounded-xl border-2 border-slate-300 bg-white hover:border-[#14121a] text-xs font-bold text-[#14121a]"
                        >
                          Chi tiết
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION 3: LIVE POLICY & VOUCHERS SUMMARY FROM DB */}
      <section className="rounded-[26px] border-2 border-slate-300 bg-[#f7f7f9] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-300 text-xs font-extrabold text-[#14121a]">
              <Tag className="w-3.5 h-3.5 text-[#5e27f7]" />
              Chính sách B2A2C &amp; Voucher hiện hành trong DB
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#14121a]">
              Ưu Đãi Minh Bạch Cho Khách Hàng &amp; Đại Sứ
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('b2a-impact')}
            className="inline-flex items-center gap-2 rounded-full bg-[#14121a] px-4 py-2 text-xs font-bold text-white hover:bg-[#5e27f7] transition"
          >
            Xem báo cáo Hiệu quả B2A
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5e27f7]/10 px-2.5 py-1 text-xs font-extrabold text-[#5e27f7]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Ưu đãi Đại sứ
            </span>
            <h3 className="font-display text-lg font-bold text-[#14121a]">
              Giảm trực tiếp -{analytics?.partnerDiscountRate ?? activeAmb?.partnerDiscountRate ?? 5}%
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Áp dụng tự động tại giỏ hàng khi mua qua mã của một trong {ambassadors.length} Đại sứ
              đang hoạt động trên hệ thống.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff559d]/10 px-2.5 py-1 text-xs font-extrabold text-[#d6337c]">
              <Award className="h-3.5 w-3.5" />
              Hoa hồng đối soát DB
            </span>
            <h3 className="font-display text-lg font-bold text-[#14121a]">
              {analytics
                ? `${analytics.minCommissionRate}% – ${analytics.maxCommissionRate}% bán lẻ • 8% Set Quà`
                : 'Đối soát tự động theo tỷ lệ từng Đại sứ'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Hoa hồng bán lẻ tính trên giá trị thực thu của đơn hàng ở trạng thái Hoàn thành và hiển
              thị minh bạch trong Hồ sơ / Portal Đại sứ.
            </p>
          </div>

          <div className="rounded-2xl border-2 border-slate-300 bg-white p-5 space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fa7921]/10 px-2.5 py-1 text-xs font-extrabold text-[#d95b0a]">
              <Tag className="h-3.5 w-3.5" />
              Voucher sự kiện ({activeVouchers.length})
            </span>
            <div className="space-y-2 pt-1">
              {activeVouchers.map((v) => (
                <div
                  key={v.id}
                  className="rounded-xl border border-slate-200 bg-[#f7f7f9] px-3 py-2 text-xs"
                >
                  <span className="font-mono font-extrabold text-[#5e27f7]">{v.code}</span>
                  <p className="text-slate-600 mt-0.5">{v.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PUBLIC AMBASSADOR PROFILE DETAIL MODAL */}
      {profileModalAmb && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setProfileModalAmb(null)}
        >
          <div
            className="w-full max-w-2xl rounded-[28px] border-2 border-slate-300 bg-white overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-6 py-5 text-white flex items-center justify-between gap-4"
              style={{
                background: 'linear-gradient(125deg, #14121a 0%, #5e27f7 65%, #ff559d 100%)',
              }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={resolveAmbassadorAvatar(profileModalAmb)}
                  alt={profileModalAmb.name}
                  className="h-16 w-16 rounded-2xl object-cover border-2 border-[#ffce2b] shrink-0"
                />
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold">
                    {profileModalAmb.segment}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-bold truncate">
                    {profileModalAmb.name}
                  </h3>
                  <p className="font-mono text-xs text-[#ffce2b]">{profileModalAmb.code}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalAmb(null)}
                className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                aria-label="Đóng hồ sơ Đại sứ"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <p className="text-sm text-slate-700 leading-relaxed">{profileModalAmb.bio}</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-[#f7f7f9] p-3">
                  <p className="text-[11px] text-slate-500 font-semibold">Email liên hệ</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-[#14121a] break-all">
                    <Mail className="h-3.5 w-3.5 text-[#5e27f7] shrink-0" />
                    {profileModalAmb.email}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#f7f7f9] p-3">
                  <p className="text-[11px] text-slate-500 font-semibold">Ưu đãi khách hàng</p>
                  <p className="mt-1 font-display text-base font-extrabold text-[#d6337c]">
                    -{profileModalAmb.partnerDiscountRate}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-[#f7f7f9] p-3">
                  <p className="text-[11px] text-slate-500 font-semibold">Hoa hồng quỹ xanh</p>
                  <p className="mt-1 font-display text-base font-extrabold text-[#5e27f7]">
                    {profileModalAmb.commissionRate}%
                  </p>
                </div>
              </div>

              {(() => {
                const perf = perfByCode.get(profileModalAmb.code.toUpperCase());
                if (!perf) return null;
                return (
                  <div className="rounded-2xl border-2 border-slate-200 bg-[#f7f7f9] p-4 grid grid-cols-3 gap-3 text-center">
                    <div>
                      <p className="font-display text-lg font-extrabold text-[#14121a]">
                        {perf.completedOrders}
                      </p>
                      <p className="text-[11px] text-slate-500">Đơn hoàn thành</p>
                    </div>
                    <div>
                      <p className="font-display text-lg font-extrabold text-emerald-700">
                        {formatVND(perf.completedRevenue)}
                      </p>
                      <p className="text-[11px] text-slate-500">Doanh thu chốt</p>
                    </div>
                    <div>
                      <p className="font-display text-lg font-extrabold text-[#fa7921]">
                        {perf.giftRequestCount}
                      </p>
                      <p className="text-[11px] text-slate-500">Dự án Set Quà</p>
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => void handleCopyCode(profileModalAmb.code)}
                  className="rounded-full border-2 border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#14121a] hover:border-[#5e27f7]"
                >
                  Chép mã {profileModalAmb.code}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = profileModalAmb;
                    setProfileModalAmb(null);
                    onSelectAmbassador(target, true);
                  }}
                  className="rounded-full bg-[#5e27f7] px-5 py-2 text-xs font-bold text-white hover:bg-[#4918d4]"
                >
                  Mở Góc Tuyển Chọn (-{profileModalAmb.partnerDiscountRate}%)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProductDetailModal
        product={detailProduct}
        relatedProducts={products
          .filter((p) => p.id !== detailProduct?.id && p.category === detailProduct?.category)
          .slice(0, 3)}
        vouchers={vouchers}
        selectedAmbassador={activeAmb}
        cartQuantity={cart.find((item) => item.productId === detailProduct?.id)?.quantity ?? 0}
        onClose={() => setDetailProduct(null)}
        onSelectProduct={(product) => setDetailProduct(product)}
        onAddToCart={(product, qty = 1) => onAddToCart(product, qty)}
      />
    </div>
  );
};
