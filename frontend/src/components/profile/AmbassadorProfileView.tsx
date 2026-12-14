import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Coins,
  Copy,
  Gift,
  Leaf,
  Package,
  ShoppingBag,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  Ambassador,
  AmbassadorDashboard,
  AmbassadorTab,
  AuthUser,
  Product,
} from '../../types';
import {
  FALLBACK_PRODUCT_IMAGE,
  formatDateTime,
  formatVND,
  GIFT_STATUS_META,
  ORDER_STATUS_META,
} from '../../utils/format';
import {
  DualSegmentBarCard,
  DualSegmentRow,
  EmeraldProgressCard,
  EmeraldProgressRow,
  HighlightCarouselCard,
  HighlightSlideItem,
  SnappyBadgeItem,
  SnappyBoardFilterBar,
  SnappyInsightsHeader,
  SnappyProfileHeader,
  SnappyPromoBanner,
} from './SnappyProfilePrimitives';

interface AmbassadorProfileViewProps {
  currentUser: AuthUser;
  ambassador: Ambassador | null;
  dashboard: AmbassadorDashboard | null;
  curatedProducts: Product[];
  loading: boolean;
  onCopyCode: (code?: string) => void;
  onNavigateTab: (tab: AmbassadorTab) => void;
}

type AmbassadorBoardTab = 'ALL_ORDERS' | 'COMPLETED' | 'PENDING' | 'GIFTS' | 'CURATED';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatCompactVND(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return `${amount}đ`;
}

export const AmbassadorProfileView: React.FC<AmbassadorProfileViewProps> = ({
  currentUser,
  ambassador,
  dashboard,
  curatedProducts,
  loading,
  onCopyCode,
  onNavigateTab,
}) => {
  const [boardTab, setBoardTab] = useState<AmbassadorBoardTab>('ALL_ORDERS');

  const amb = dashboard?.ambassador ?? ambassador;
  const displayName = amb?.name || currentUser.fullName;
  const ambCode = amb?.code || currentUser.ambassadorCode || 'AMB-LOTUS';
  const commissionRate = amb?.commissionRate ?? 10;
  const partnerDiscountRate = amb?.partnerDiscountRate ?? 5;

  const referredOrders = dashboard?.referredOrders ?? [];
  const referredGiftRequests = dashboard?.referredGiftRequests ?? [];

  const totalReferred = dashboard?.totalReferredOrders ?? referredOrders.length;
  const completedCount = dashboard?.completedOrdersCount ?? 0;
  const pendingCount = dashboard?.pendingOrdersCount ?? 0;
  const totalPayout = dashboard?.totalPayoutEligible ?? 0;
  const earnedCommission = dashboard?.earnedCommission ?? 0;
  const pendingCommission = dashboard?.pendingCommission ?? 0;
  const giftCommission = dashboard?.giftServiceCommission ?? 0;
  const completedNetRevenue = dashboard?.completedNetRevenue ?? 0;
  const tier = dashboard?.tier ?? 'Đại sứ Xanh';

  const conversionRate =
    totalReferred > 0 ? Math.round((completedCount / totalReferred) * 100) : 0;

  const dualSegmentRows: DualSegmentRow[] = useMemo(() => {
    const giftCompleted = referredGiftRequests.filter((g) => g.status === 'COMPLETED').length;
    const giftActive = referredGiftRequests.filter(
      (g) => g.status === 'NEW' || g.status === 'QUOTED'
    ).length;
    const giftTotal = Math.max(1, referredGiftRequests.length);
    const orderTotal = Math.max(1, totalReferred);
    const totalAll = Math.max(1, totalReferred + referredGiftRequests.length);

    return [
      {
        id: 'retail-orders',
        label: 'Đơn giới thiệu B2A2C',
        primaryPercent: totalReferred > 0 ? Math.round((completedCount / orderTotal) * 100) : 0,
        secondaryPercent: totalReferred > 0 ? Math.round((pendingCount / orderTotal) * 100) : 0,
        primaryText: `${completedCount}`,
        secondaryText: pendingCount > 0 ? `${pendingCount}` : undefined,
        rightText: `${totalReferred} đơn`,
      },
      {
        id: 'gift-projects',
        label: 'Dự án Set Quà B2A',
        primaryPercent:
          referredGiftRequests.length > 0 ? Math.round((giftCompleted / giftTotal) * 100) : 0,
        secondaryPercent:
          referredGiftRequests.length > 0 ? Math.round((giftActive / giftTotal) * 100) : 0,
        primaryText: giftCompleted > 0 ? `${giftCompleted}` : undefined,
        secondaryText: giftActive > 0 ? `${giftActive}` : undefined,
        rightText: `${referredGiftRequests.length} dự án`,
      },
      {
        id: 'overall-conversion',
        label: 'Tổng hiệu suất chốt',
        primaryPercent: Math.round(((completedCount + giftCompleted) / totalAll) * 100),
        secondaryPercent: Math.round(((pendingCount + giftActive) / totalAll) * 100),
        rightText: `${Math.round(((completedCount + giftCompleted) / totalAll) * 100)}%`,
      },
    ];
  }, [completedCount, pendingCount, referredGiftRequests, totalReferred]);

  const progressRows: EmeraldProgressRow[] = useMemo(() => {
    const totalPool = Math.max(1, earnedCommission + giftCommission + pendingCommission);
    return [
      {
        id: 'earned-order',
        label: 'Hoa hồng đơn hoàn thành',
        percent: earnedCommission > 0 ? Math.round((earnedCommission / totalPool) * 100) : 0,
        rightText: formatCompactVND(earnedCommission),
      },
      {
        id: 'gift-comm',
        label: 'Hoa hồng Set Quà B2A',
        percent: giftCommission > 0 ? Math.round((giftCommission / totalPool) * 100) : 0,
        rightText: formatCompactVND(giftCommission),
      },
      {
        id: 'pending-comm',
        label: 'Hoa hồng đang chờ duyệt',
        percent: pendingCommission > 0 ? Math.round((pendingCommission / totalPool) * 100) : 0,
        rightText: formatCompactVND(pendingCommission),
      },
    ];
  }, [earnedCommission, giftCommission, pendingCommission]);

  const highlightSlides: HighlightSlideItem[] = useMemo(
    () => [
      {
        id: 'conversion',
        eyebrow: 'Tỷ lệ chốt đơn B2A2C',
        label: 'Đơn hoàn thành',
        value: `${conversionRate}%`,
        subtext: `${completedCount}/${totalReferred} đơn giới thiệu`,
      },
      {
        id: 'tier',
        eyebrow: 'Chính sách hoa hồng hiện tại',
        label: tier,
        value: `${commissionRate}%`,
        subtext: `Ưu đãi khách hàng -${partnerDiscountRate}%`,
      },
      {
        id: 'net-rev',
        eyebrow: 'Doanh thu ròng mang về',
        label: 'Kênh Đại sứ',
        value: formatCompactVND(completedNetRevenue),
        subtext: `Tổng chi trả: ${formatCompactVND(totalPayout)}`,
      },
    ],
    [
      commissionRate,
      completedCount,
      completedNetRevenue,
      conversionRate,
      partnerDiscountRate,
      tier,
      totalPayout,
      totalReferred,
    ]
  );

  const filteredOrders = useMemo(() => {
    if (boardTab === 'COMPLETED') {
      return referredOrders.filter((o) => o.status === 'COMPLETED');
    }
    if (boardTab === 'PENDING') {
      return referredOrders.filter((o) => o.status === 'PENDING' || o.status === 'SHIPPING');
    }
    return referredOrders;
  }, [boardTab, referredOrders]);

  const badges: SnappyBadgeItem[] = [
    {
      id: 'tier',
      icon: <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" />,
      label: tier,
    },
    {
      id: 'commission',
      icon: <Coins className="h-3.5 w-3.5 text-[#10B981]" />,
      label: `Hoa hồng ${commissionRate}%`,
    },
    {
      id: 'discount',
      icon: <Gift className="h-3.5 w-3.5 text-[#EC4899]" />,
      label: `Ưu đãi khách -${partnerDiscountRate}%`,
    },
    ...(amb?.segment
      ? [
          {
            id: 'segment',
            icon: <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />,
            label: amb.segment,
          },
        ]
      : []),
    {
      id: 'b2a',
      icon: <Leaf className="h-3.5 w-3.5 text-[#10B981]" />,
      label: 'Đối tác B2A2C chính thức',
    },
  ];

  return (
    <div className="space-y-6 py-2">
      {/* 1. Top Lavender Banner */}
      <SnappyPromoBanner
        badgeLabel="B2A PARTNER"
        message={`Mã giới thiệu ${ambCode} đang hoạt động — Khách hàng được giảm ${partnerDiscountRate}%, bạn nhận ${commissionRate}% hoa hồng`}
        actionLabel={`Sao chép mã ${ambCode}`}
        onAction={() => onCopyCode(ambCode)}
      />

      {/* 2. Profile Hero + 3 Stepped Vertical KPI Bars */}
      <SnappyProfileHeader
        name={displayName}
        avatarUrl={amb?.avatarUrl}
        initials={getInitials(displayName)}
        avatarGradientClass="from-[#FBCFE8] via-[#DDD6FE] to-[#BFDBFE]"
        verifiedColorClass="bg-[#3B82F6]"
        onEditOrQuickAction={() => onCopyCode(ambCode)}
        quickActionTitle={`Sao chép mã giới thiệu ${ambCode}`}
        quickActionIcon={<Copy className="h-4 w-4" />}
        inlineStats={[
          { value: totalReferred, label: 'Đơn giới thiệu' },
          { value: referredGiftRequests.length, label: 'Dự án Set Quà' },
          { label: ambCode },
          { label: `@${currentUser.username}` },
        ]}
        badges={badges}
        kpiBars={[
          {
            id: 'referred',
            label: 'Đơn giới thiệu',
            value: totalReferred,
            sublabel: `${completedCount} hoàn thành`,
            trendText: `${conversionRate}% chốt`,
            trendDirection: completedCount > 0 ? 'up' : 'neutral',
            tone: 'blue',
            heightClass: 'min-h-[152px] sm:min-h-[164px]',
            onClick: () => setBoardTab('ALL_ORDERS'),
          },
          {
            id: 'gifts',
            label: 'Set Quà B2A',
            value: referredGiftRequests.length,
            sublabel: formatCompactVND(giftCommission),
            trendText: `${curatedProducts.length} SP chọn`,
            trendDirection: referredGiftRequests.length > 0 ? 'up' : 'neutral',
            tone: 'purple',
            heightClass: 'min-h-[128px] sm:min-h-[138px]',
            showArrow: true,
            onClick: () => setBoardTab('GIFTS'),
          },
          {
            id: 'payout',
            label: 'Hoa hồng nhận',
            value: formatCompactVND(totalPayout),
            sublabel: `Chờ: ${formatCompactVND(pendingCommission)}`,
            trendText: `+${commissionRate}%`,
            trendDirection: 'up',
            tone: 'emerald',
            heightClass: 'min-h-[186px] sm:min-h-[204px]',
            onClick: () => onNavigateTab('overview'),
          },
        ]}
      />

      {/* 3. Main 2-Column Snappy Split */}
      <div className="grid grid-cols-1 gap-7 pt-1 lg:grid-cols-12">
        {/* Left Insights Column */}
        <aside className="space-y-4 lg:col-span-4">
          <SnappyInsightsHeader
            title="Phân tích Hiệu suất B2A"
            subtitle="Số liệu đơn giới thiệu & hoa hồng • Thời gian thực"
          />

          <DualSegmentBarCard
            title="Hiệu suất đơn & Set Quà"
            primaryLegend="Hoàn thành"
            secondaryLegend="Đang xử lý"
            rows={dualSegmentRows}
          />

          <EmeraldProgressCard title="Cơ cấu nguồn hoa hồng" rows={progressRows} />

          <HighlightCarouselCard slides={highlightSlides} />
        </aside>

        {/* Right Board Column */}
        <section className="lg:col-span-8">
          <SnappyBoardFilterBar
            title="Bảng hoạt động Đại sứ"
            activeTabId={boardTab}
            onTabChange={(id) => setBoardTab(id as AmbassadorBoardTab)}
            tabs={[
              { id: 'ALL_ORDERS', label: 'Tất cả đơn', count: referredOrders.length },
              { id: 'COMPLETED', label: 'Hoàn thành', count: completedCount },
              { id: 'PENDING', label: 'Đang xử lý', count: pendingCount },
              { id: 'GIFTS', label: 'Set Quà B2A', count: referredGiftRequests.length },
              { id: 'CURATED', label: 'Góc Tuyển Chọn', count: curatedProducts.length },
            ]}
          />

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 animate-pulse rounded-2xl border border-[#ECEBF0] bg-[#F7F7F9]"
                />
              ))}
            </div>
          ) : boardTab === 'CURATED' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {curatedProducts.map((product) => {
                const estCommission = Math.round((product.price * commissionRate) / 100);
                return (
                  <article
                    key={product.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFE4EF] text-[#DB2777]">
                            <ShoppingBag className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#14121a]">
                              #{product.category}
                            </p>
                            <p className="text-[11px] text-[#6f6d78]">Tồn kho: {product.stock}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCopyCode(ambCode)}
                          title="Sao chép mã giới thiệu"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F7F9] text-[#374151] transition hover:bg-[#14121a] hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="relative mt-3 h-36 overflow-hidden rounded-xl bg-[#F5F5F7]">
                        <img
                          src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={product.name}
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                              img.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          className="h-full w-full object-cover transition duration-500 hover:scale-105"
                        />
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-[#10B981] px-2.5 py-0.5 text-[10.5px] font-semibold text-white shadow-sm">
                          +{formatVND(estCommission)} hoa hồng
                        </span>
                      </div>

                      <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-[#14121a]">
                        {product.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-[#6f6d78]">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#F2F1F6] pt-3">
                      <span className="font-display text-base font-bold text-[#14121a]">
                        {formatVND(product.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCopyCode(ambCode)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#14121a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#DB2777]"
                      >
                        <span>Chia sẻ mã</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : boardTab === 'GIFTS' ? (
            referredGiftRequests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D6E2] bg-[#FAFAFC] px-6 py-12 text-center">
                <Gift className="mx-auto h-10 w-10 text-[#9e9ca8]" />
                <h3 className="mt-3 font-display text-base font-bold text-[#14121a]">
                  Chưa có dự án Set Quà B2A nào
                </h3>
                <p className="mt-1 text-xs text-[#6f6d78]">
                  Chia sẻ mã {ambCode} cho các CLB, doanh nghiệp khi đặt Set Quà để ghi nhận hoa hồng
                  tự động.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {referredGiftRequests.map((req) => {
                  const gMeta = GIFT_STATUS_META[req.status];
                  return (
                    <article
                      key={req.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
                              <Gift className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-mono text-xs font-bold text-[#14121a]">
                                #{req.requestCode}
                              </p>
                              <p className="truncate text-[11px] text-[#6f6d78]">
                                {formatDateTime(req.createdAt)}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${gMeta.badgeClass}`}
                          >
                            {gMeta.label}
                          </span>
                        </div>

                        <div className="mt-3 flex h-28 flex-col justify-between rounded-xl bg-gradient-to-br from-[#FFF1F7] via-[#F3ECFF] to-[#ECFDF5] p-3.5">
                          <span className="w-fit rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#6D28D9]">
                            {req.occasion}
                          </span>
                          <div>
                            <p className="font-display text-lg font-bold text-[#14121a]">
                              {req.quantity} hộp × {formatCompactVND(req.budgetPerSet)}
                            </p>
                            <p className="text-[11px] font-medium text-[#6f6d78]">
                              Ước tính: {formatVND(req.estimatedTotal)}
                            </p>
                          </div>
                        </div>

                        <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-[#14121a]">
                          {req.organizationName || req.requesterName}
                        </h3>
                        <p className="mt-1 line-clamp-1 text-xs text-[#6f6d78]">
                          Liên hệ: {req.requesterName} • {req.requesterPhone}
                        </p>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between border-t border-[#F2F1F6] pt-3">
                        <span className="text-[11px] font-medium text-[#6f6d78]">
                          Hoa hồng dự kiến
                        </span>
                        <span className="font-display text-base font-bold text-[#059669]">
                          +{formatVND(req.estimatedCommission)}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8D6E2] bg-[#FAFAFC] px-6 py-12 text-center">
              <Award className="mx-auto h-10 w-10 text-[#9e9ca8]" />
              <h3 className="mt-3 font-display text-base font-bold text-[#14121a]">
                Chưa có đơn giới thiệu ở mục này
              </h3>
              <p className="mt-1 text-xs text-[#6f6d78]">
                Chia sẻ mã {ambCode} để ghi nhận đơn hàng mới và hoa hồng B2A2C.
              </p>
              <button
                type="button"
                onClick={() => onCopyCode(ambCode)}
                className="btn-dark-pill mt-4 !px-4 !py-2 !text-xs"
              >
                Sao chép mã {ambCode}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredOrders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status];
                const leadItem = order.items[0];
                return (
                  <article
                    key={order.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF5FF] text-[#2563EB]">
                            <Package className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-bold text-[#14121a]">
                              #{order.orderCode}
                            </p>
                            <p className="truncate text-[11px] text-[#6f6d78]">
                              {formatDateTime(order.createdAt)}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${statusMeta.badgeClass}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="relative mt-3 h-32 overflow-hidden rounded-xl bg-[#F5F5F7]">
                        <img
                          src={leadItem?.productImageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={leadItem?.productName || order.orderCode}
                          onError={(e) => {
                            const img = e.currentTarget;
                            if (img.src !== FALLBACK_PRODUCT_IMAGE) {
                              img.src = FALLBACK_PRODUCT_IMAGE;
                            }
                          }}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-2 right-2 rounded-full bg-[#14121a]/80 px-2.5 py-0.5 text-[10.5px] font-semibold text-white">
                          {order.items.length} SP
                        </span>
                      </div>

                      <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-[#14121a]">
                        {order.customerName}
                      </h3>
                      <p className="mt-1 line-clamp-1 text-xs text-[#6f6d78]">
                        {leadItem?.productName || 'Đơn hàng giới thiệu'}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#F2F1F6] pt-3">
                      <div>
                        <p className="text-[10.5px] text-[#6f6d78]">Giá trị đơn</p>
                        <p className="font-display text-sm font-bold text-[#14121a]">
                          {formatVND(order.finalTotal)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10.5px] text-[#6f6d78]">Hoa hồng</p>
                        <p className="font-display text-sm font-bold text-[#059669]">
                          +{formatVND(order.commissionAmount)}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
