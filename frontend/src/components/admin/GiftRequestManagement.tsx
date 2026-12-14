import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, FileText, Gift, Search, XCircle } from 'lucide-react';
import { api } from '../../api/client';
import { GiftRequestStatus, GiftSetRequest } from '../../types';
import { formatDateTime, formatVND, GIFT_STATUS_META } from '../../utils/format';
import { ConfirmModal } from '../ConfirmModal';

interface GiftRequestManagementProps {
  giftRequests: GiftSetRequest[];
  loading: boolean;
  onChanged: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

const GIFT_FILTERS: { value: GiftRequestStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'NEW', label: 'Mới tiếp nhận' },
  { value: 'QUOTED', label: 'Đã báo giá' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

export const GiftRequestManagement: React.FC<GiftRequestManagementProps> = ({
  giftRequests,
  loading,
  onChanged,
  notify,
}) => {
  const [statusFilter, setStatusFilter] = useState<GiftRequestStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<GiftSetRequest | null>(null);

  const countsByStatus = useMemo(() => {
    const map: Record<string, number> = { ALL: giftRequests.length };
    for (const g of giftRequests) {
      map[g.status] = (map[g.status] ?? 0) + 1;
    }
    return map;
  }, [giftRequests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return giftRequests.filter((g) => {
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;
      if (!q) return true;
      return (
        g.requestCode.toLowerCase().includes(q) ||
        g.requesterName.toLowerCase().includes(q) ||
        g.requesterPhone.toLowerCase().includes(q) ||
        (g.organizationName ?? '').toLowerCase().includes(q) ||
        (g.ambassadorCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [giftRequests, statusFilter, search]);

  const handleStatusChange = async (req: GiftSetRequest, status: GiftRequestStatus) => {
    setUpdatingId(req.id);
    try {
      const updated = await api.updateAdminGiftRequestStatus(req.id, status);
      await onChanged();
      notify(
        'success',
        `Đã cập nhật ${updated.requestCode}`,
        `Trạng thái mới: ${updated.statusLabel} (đã lưu xuống cơ sở dữ liệu)`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật trạng thái';
      notify('error', 'Cập nhật thất bại', msg);
    } finally {
      setUpdatingId(null);
      setCancelTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-[0_2px_10px_rgba(20,18,26,0.03)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-[#14121a]">
              Quản lý Dự án Set Quà Sen Thiết Kế Riêng (B2A2C)
            </h2>
            <p className="mt-0.5 text-xs text-[#6f6d78]">
              Điều phối báo giá, dựng mẫu khắc logo và nghiệm thu hợp đồng quà tặng cho CLB, Khoa/Viện &amp; Doanh nghiệp.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6f6d78]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã dự án, đơn vị, SĐT, Đại sứ..."
              className="w-full rounded-xl border border-gray-200 bg-[#f7f7f9] py-2.5 pl-10 pr-3.5 text-sm text-[#14121a] placeholder-[#9e9ca8] outline-none transition focus:border-[#5e27f7] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {GIFT_FILTERS.map((opt) => {
            const active = statusFilter === opt.value;
            const count = countsByStatus[opt.value] ?? 0;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#111827] text-white shadow-sm'
                    : 'border border-gray-200 bg-[#f7f7f9] text-[#3a3745] hover:border-[#5e27f7] hover:text-[#5e27f7]'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    active ? 'bg-[#ffce2b] text-[#111827]' : 'bg-white text-[#6f6d78]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-gray-200 bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <Gift className="mx-auto h-10 w-10 text-[#9e9ca8]" />
          <p className="mt-3 text-sm font-medium text-[#14121a]">Chưa có yêu cầu set quà nào</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const meta = GIFT_STATUS_META[req.status];
            const busy = updatingId === req.id;

            return (
              <div
                key={req.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_2px_10px_rgba(20,18,26,0.03)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-[#f7f7f9] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[#5e27f7]">
                      {req.requestCode}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    {req.ambassadorCode && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ffeef5] px-2.5 py-0.5 text-[11px] font-medium text-[#c81e68] ring-1 ring-[#fbc7de]">
                        <Award className="h-3 w-3" />
                        Đại sứ: {req.ambassadorCode} (HH 8%: {formatVND(req.estimatedCommission)})
                      </span>
                    )}
                    <span className="text-xs text-[#6f6d78]">{formatDateTime(req.createdAt)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {req.status === 'NEW' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleStatusChange(req, 'QUOTED')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#5e27f7] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4c1ae1] disabled:opacity-60"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Gửi Báo giá</span>
                      </button>
                    )}
                    {(req.status === 'NEW' || req.status === 'QUOTED') && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStatusChange(req, 'COMPLETED')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#231f31] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#ffce2b]" />
                          <span>Nghiệm thu Bàn giao</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setCancelTarget(req)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#fbc7de] bg-[#ffeef5] px-3 py-1.5 text-xs font-medium text-[#c81e68] hover:bg-[#ff559d] hover:text-white disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Hủy</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 p-5 lg:grid-cols-12">
                  <div className="space-y-1 text-xs text-[#6f6d78] lg:col-span-4">
                    <p className="text-sm font-semibold text-[#14121a]">{req.requesterName}</p>
                    {req.organizationName && (
                      <p className="font-medium text-[#5e27f7]">{req.organizationName}</p>
                    )}
                    <p className="font-mono text-[#3a3745]">SĐT: {req.requesterPhone}</p>
                  </div>

                  <div className="space-y-1 text-xs text-[#6f6d78] lg:col-span-5">
                    <p className="text-sm font-medium text-[#14121a]">{req.occasion}</p>
                    {req.customEngraving && <p>Cá nhân hóa: {req.customEngraving}</p>}
                    {req.notes && <p className="italic">Ghi chú: {req.notes}</p>}
                  </div>

                  <div className="flex flex-col justify-center rounded-xl border border-gray-200 bg-[#f7f7f9] p-3.5 text-right lg:col-span-3">
                    <p className="text-xs text-[#6f6d78]">
                      {req.quantity} set × {formatVND(req.budgetPerSet)}
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-[#ff559d]">
                      {formatVND(req.estimatedTotal)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title={`Hủy dự án Set Quà ${cancelTarget?.requestCode ?? ''}?`}
        description="Yêu cầu thiết kế set quà này sẽ chuyển sang trạng thái Đã hủy và không tính hoa hồng dịch vụ."
        confirmText="Xác nhận hủy dự án"
        cancelText="Đóng"
        variant="danger"
        isLoading={updatingId !== null}
        onConfirm={() => {
          if (cancelTarget) {
            void handleStatusChange(cancelTarget, 'CANCELLED');
          }
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};
