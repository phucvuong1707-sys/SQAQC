import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  ClipboardList,
  Gift,
  Package,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  AdminAmbassador,
  AdminTab,
  AdminUser,
  AuthUser,
  DashboardSummary,
  GiftSetRequest,
  Order,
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

interface AdminProfileViewProps {
  currentUser: AuthUser;
  summary: DashboardSummary | null;
  products: Product[];
  orders: Order[];
  ambassadors: AdminAmbassador[];
  users: AdminUser[];
  giftRequests: GiftSetRequest[];
  onNavigateTab: (tab: AdminTab) => void;
}

type AdminBoardTab = 'RECENT_ORDERS' | 'LOW_STOCK' | 'GIFT_REQUESTS' | 'AMBASSADORS';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatCompactVND(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)}B`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return `${amount}đ`;
}

export const AdminProfileView: React.FC<AdminProfileViewProps> = ({
  currentUser,
  summary,
  products,
  orders,
  ambassadors,
  users,
  giftRequests,
  onNavigateTab,
}) => {
  const [boardTab, setBoardTab] = useState<AdminBoardTab>('RECENT_ORDERS');

  const totalRevenue = summary?.totalCompletedRevenue ?? 0;
  const totalOrders = summary?.totalOrders ?? orders.length;
  const lowStockProducts = useMemo(
    () => summary?.lowStockProducts ?? products.filter((p) => p.stock < 5),
    [products, summary]
  );
  const completedOrders =
    summary?.statusCounts?.COMPLETED ?? orders.filter((o) => o.status === 'COMPLETED').length;
  const shippingOrders =
    summary?.statusCounts?.SHIPPING ?? orders.filter((o) => o.status === 'SHIPPING').length;
  const confirmedOrders =
    summary?.statusCounts?.CONFIRMED ?? orders.filter((o) => o.status === 'CONFIRMED').length;
  const pendingOrders =
    summary?.statusCounts?.PENDING ?? orders.filter((o) => o.status === 'PENDING').length;
  const activeUsersCount = users.filter((u) => u.active).length;
  const aov = summary?.averageOrderValue ?? 0;

  const completionRate =
    totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;
  const healthyStockRate =
    products.length > 0
      ? Math.round(((products.length - lowStockProducts.length) / products.length) * 100)
      : 100;
  const activeUserRate =
    users.length > 0 ? Math.round((activeUsersCount / users.length) * 100) : 100;

  const dualSegmentRows: DualSegmentRow[] = useMemo(() => {
    const catRev = summary?.categoryRevenue ?? [];
    if (catRev.length > 0) {
      const maxRev = Math.max(1, ...catRev.map((c) => c.revenue));
      const maxUnits = Math.max(1, ...catRev.map((c) => c.unitsSold));
      return catRev.slice(0, 3).map((item) => {
        const revShare = Math.round((item.revenue / maxRev) * 65);
        const unitShare = Math.round((item.unitsSold / maxUnits) * 35);
        return {
          id: item.category,
          label: item.category,
          primaryPercent: Math.max(8, revShare),
          secondaryPercent: Math.max(6, unitShare),
          primaryText: formatCompactVND(item.revenue),
          secondaryText: `${item.unitsSold} SP`,
          rightText: formatCompactVND(item.revenue),
        };
      });
    }
    return [
      {
        id: 'empty-cat',
        label: 'Chưa có dữ liệu doanh thu danh mục',
        primaryPercent: 0,
        secondaryPercent: 0,
        rightText: '0đ',
      },
    ];
  }, [summary]);

  const progressRows: EmeraldProgressRow[] = useMemo(() => {
    const total = Math.max(1, totalOrders);
    return [
      {
        id: 'completed',
        label: 'Đơn hoàn thành',
        percent: totalOrders > 0 ? Math.round((completedOrders / total) * 100) : 0,
        rightText: `${completedOrders} đơn`,
      },
      {
        id: 'shipping',
        label: 'Đang vận chuyển',
        percent: totalOrders > 0 ? Math.round((shippingOrders / total) * 100) : 0,
        rightText: `${shippingOrders} đơn`,
      },
      {
        id: 'confirmed',
        label: 'Đã xác nhận',
        percent: totalOrders > 0 ? Math.round((confirmedOrders / total) * 100) : 0,
        rightText: `${confirmedOrders} đơn`,
      },
      {
        id: 'pending',
        label: 'Chờ xác nhận',
        percent: totalOrders > 0 ? Math.round((pendingOrders / total) * 100) : 0,
        rightText: `${pendingOrders} đơn`,
      },
    ];
  }, [completedOrders, confirmedOrders, pendingOrders, shippingOrders, totalOrders]);

  const highlightSlides: HighlightSlideItem[] = useMemo(
    () => [
      {
        id: 'completion',
        eyebrow: 'Tỷ lệ xử lý đơn toàn hệ thống',
        label: 'Đơn hoàn thành',
        value: `${completionRate}%`,
        subtext: `${completedOrders}/${totalOrders} đơn hàng`,
      },
      {
        id: 'stock-health',
        eyebrow: 'Sức khỏe kho hàng Sen',
        label: 'Tồn kho an toàn',
        value: `${healthyStockRate}%`,
        subtext: `${lowStockProducts.length} SP cần nhập thêm`,
      },
      {
        id: 'users-active',
        eyebrow: 'Phân quyền & Tài khoản',
        label: 'Đang hoạt động',
        value: `${activeUserRate}%`,
        subtext: `${activeUsersCount}/${users.length} tài khoản`,
      },
    ],
    [
      activeUserRate,
      activeUsersCount,
      completedOrders,
      completionRate,
      healthyStockRate,
      lowStockProducts.length,
      totalOrders,
      users.length,
    ]
  );

  const badges: SnappyBadgeItem[] = [
    {
      id: 'admin-core',
      icon: <ShieldCheck className="h-3.5 w-3.5 text-[#7C3AED]" />,
      label: 'Quản trị hệ thống (ADMIN)',
    },
    {
      id: 'products',
      icon: <Package className="h-3.5 w-3.5 text-[#3B82F6]" />,
      label: `${products.length} Sản phẩm Sen`,
    },
    {
      id: 'orders',
      icon: <ClipboardList className="h-3.5 w-3.5 text-[#10B981]" />,
      label: `${totalOrders} Đơn hàng`,
    },
    {
      id: 'ambassadors',
      icon: <Award className="h-3.5 w-3.5 text-[#EC4899]" />,
      label: `${ambassadors.length} Đại sứ B2A`,
    },
    {
      id: 'low-stock',
      icon: <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />,
      label: `${lowStockProducts.length} Cảnh báo tồn kho`,
    },
  ];

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);

  return (
    <div className="space-y-6 rounded-[28px] border border-[#ECEBF0] bg-white p-5 shadow-sm sm:p-7">
      {/* 1. Top Subtle Lavender Banner */}
      <SnappyPromoBanner
        badgeLabel="ADMIN CORE"
        message={`Hệ thống LotusShop đang vận hành ổn định: ${products.length} sản phẩm, ${totalOrders} đơn hàng và ${activeUsersCount} tài khoản hoạt động`}
        actionLabel="Mở Tổng quan"
        onAction={() => onNavigateTab('dashboard')}
      />

      {/* 2. Profile Hero + 3 Stepped Vertical KPI Bars */}
      <SnappyProfileHeader
        name={currentUser.fullName}
        initials={getInitials(currentUser.fullName || currentUser.username)}
        avatarGradientClass="from-[#FDE68A] via-[#DDD6FE] to-[#BFDBFE]"
        verifiedColorClass="bg-[#3B82F6]"
        inlineStats={[
          { value: users.length, label: 'Tài khoản' },
          { value: ambassadors.length, label: 'Đại sứ B2A' },
          { label: `@${currentUser.username}` },
          ...(currentUser.phone ? [{ label: currentUser.phone }] : []),
        ]}
        badges={badges}
        kpiBars={[
          {
            id: 'orders',
            label: 'Tổng đơn hàng',
            value: totalOrders,
            sublabel: `${completedOrders} hoàn thành`,
            trendText: `${completionRate}% xong`,
            trendDirection: completedOrders > 0 ? 'up' : 'neutral',
            tone: 'blue',
            heightClass: 'min-h-[152px] sm:min-h-[164px]',
            onClick: () => onNavigateTab('orders'),
          },
          {
            id: 'users',
            label: 'Tài khoản',
            value: users.length,
            sublabel: `${ambassadors.length} Đại sứ B2A`,
            trendText: `${activeUserRate}% active`,
            trendDirection: 'up',
            tone: 'purple',
            heightClass: 'min-h-[128px] sm:min-h-[138px]',
            showArrow: true,
            onClick: () => onNavigateTab('users'),
          },
          {
            id: 'revenue',
            label: 'Doanh thu thực',
            value: formatCompactVND(totalRevenue),
            sublabel: `AOV: ${formatCompactVND(aov)}`,
            trendText: `${giftRequests.length} Set Quà`,
            trendDirection: 'up',
            tone: 'emerald',
            heightClass: 'min-h-[186px] sm:min-h-[204px]',
            onClick: () => onNavigateTab('dashboard'),
          },
        ]}
      />

      {/* 3. Main 2-Column Snappy Split */}
      <div className="grid grid-cols-1 gap-7 pt-1 lg:grid-cols-12">
        {/* Left Insights Column */}
        <aside className="space-y-4 lg:col-span-4">
          <SnappyInsightsHeader
            title="Phân tích Hệ thống"
            subtitle="Tổng hợp toàn bộ dữ liệu LotusShop • Thời gian thực"
          />

          <DualSegmentBarCard
            title="Doanh thu theo danh mục"
            primaryLegend="Doanh thu"
            secondaryLegend="SL bán"
            rows={dualSegmentRows}
          />

          <EmeraldProgressCard title="Trạng thái đơn toàn sàn" rows={progressRows} />

          <HighlightCarouselCard slides={highlightSlides} />
        </aside>

        {/* Right Board Column */}
        <section className="lg:col-span-8">
          <SnappyBoardFilterBar
            title="Bảng điều hành nhanh"
            activeTabId={boardTab}
            onTabChange={(id) => setBoardTab(id as AdminBoardTab)}
            tabs={[
              { id: 'RECENT_ORDERS', label: 'Đơn gần đây', count: recentOrders.length },
              { id: 'LOW_STOCK', label: 'Cảnh báo tồn kho', count: lowStockProducts.length },
              { id: 'GIFT_REQUESTS', label: 'Dự án Set Quà', count: giftRequests.length },
              { id: 'AMBASSADORS', label: 'Đại sứ B2A', count: ambassadors.length },
            ]}
          />

          {boardTab === 'RECENT_ORDERS' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {recentOrders.map((order) => {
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
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F3ECFF] text-[#6D28D9]">
                            <ClipboardList className="h-4 w-4" />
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
                        {order.ambassadorCode && (
                          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#FFE4EF] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#C81E68]">
                            {order.ambassadorCode}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-[#14121a]">
                        {order.customerName}
                      </h3>
                      <p className="mt-1 line-clamp-1 text-xs text-[#6f6d78]">
                        {leadItem?.productName || `${order.items.length} sản phẩm`}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#F2F1F6] pt-3">
                      <span className="font-display text-base font-bold text-[#14121a]">
                        {formatVND(order.finalTotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('orders')}
                        className="inline-flex items-center gap-1 rounded-full bg-[#14121a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#5e27f7]"
                      >
                        <span>Điều phối</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {boardTab === 'LOW_STOCK' &&
            (lowStockProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D6E2] bg-[#FAFAFC] px-6 py-12 text-center">
                <Package className="mx-auto h-10 w-10 text-[#10B981]" />
                <h3 className="mt-3 font-display text-base font-bold text-[#14121a]">
                  Tất cả sản phẩm đều đủ tồn kho an toàn
                </h3>
                <p className="mt-1 text-xs text-[#6f6d78]">
                  Không có sản phẩm nào dưới ngưỡng cảnh báo tồn kho.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {lowStockProducts.map((product) => (
                  <article
                    key={product.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14121a]">
                          <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />#{product.category}
                        </span>
                        <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10.5px] font-bold text-[#B45309]">
                          Còn {product.stock} SP
                        </span>
                      </div>

                      <div className="mt-3 h-32 overflow-hidden rounded-xl bg-[#F5F5F7]">
                        <img
                          src={product.imageUrl || FALLBACK_PRODUCT_IMAGE}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-[#14121a]">
                        {product.name}
                      </h3>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#F2F1F6] pt-3">
                      <span className="font-display text-base font-bold text-[#14121a]">
                        {formatVND(product.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('products')}
                        className="inline-flex items-center gap-1 rounded-full bg-[#14121a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#5e27f7]"
                      >
                        <span>Nhập kho</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ))}

          {boardTab === 'GIFT_REQUESTS' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {giftRequests.map((req) => {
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
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${gMeta.badgeClass}`}
                        >
                          {gMeta.label}
                        </span>
                      </div>

                      <div className="mt-3 flex h-24 flex-col justify-between rounded-xl bg-[#F7F7F9] p-3">
                        <span className="text-[11px] font-semibold text-[#6D28D9]">
                          {req.occasion}
                        </span>
                        <p className="font-display text-lg font-bold text-[#14121a]">
                          {req.quantity} hộp • {formatVND(req.estimatedTotal)}
                        </p>
                      </div>

                      <h3 className="mt-3 line-clamp-1 font-display text-sm font-bold text-[#14121a]">
                        {req.organizationName || req.requesterName}
                      </h3>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-[#F2F1F6] pt-3">
                      <span className="text-xs text-[#6f6d78]">
                        {req.ambassadorCode ? `Đại sứ: ${req.ambassadorCode}` : 'Khách trực tiếp'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('gift-requests')}
                        className="inline-flex items-center gap-1 rounded-full bg-[#14121a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#5e27f7]"
                      >
                        <span>Xem dự án</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {boardTab === 'AMBASSADORS' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {ambassadors.map((amb) => (
                <article
                  key={amb.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#ECEBF0] bg-white p-4 transition hover:border-[#D4D2E0] hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {amb.avatarUrl ? (
                          <img
                            src={amb.avatarUrl}
                            alt={amb.name}
                            className="h-10 w-10 rounded-full object-cover ring-2 ring-[#FFE4EF]"
                          />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFE4EF] text-xs font-bold text-[#DB2777]">
                            {getInitials(amb.name)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-mono text-xs font-bold text-[#14121a]">
                            #{amb.code}
                          </p>
                          <p className="truncate text-[11px] text-[#6f6d78]">{amb.tier}</p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                          amb.active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {amb.active ? 'Hoạt động' : 'Tạm khóa'}
                      </span>
                    </div>

                    <h3 className="mt-3 truncate font-display text-sm font-bold text-[#14121a]">
                      {amb.name}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-[#6f6d78]">
                      {amb.segment} • Hoa hồng {amb.commissionRate}%
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F7F7F9] p-3">
                      <div>
                        <p className="text-[10.5px] text-[#6f6d78]">Doanh thu ròng</p>
                        <p className="font-display text-sm font-bold text-[#14121a]">
                          {formatCompactVND(amb.completedNetRevenue)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10.5px] text-[#6f6d78]">Chi trả khả dụng</p>
                        <p className="font-display text-sm font-bold text-[#059669]">
                          {formatCompactVND(amb.totalPayoutEligible)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-[#F2F1F6] pt-3">
                    <span className="inline-flex items-center gap-1 text-xs text-[#6f6d78]">
                      <Users className="h-3.5 w-3.5" />
                      {amb.totalReferredOrders} đơn
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('ambassadors')}
                      className="inline-flex items-center gap-1 rounded-full bg-[#14121a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#5e27f7]"
                    >
                      <span>Quản lý</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
