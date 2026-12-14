import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Gift, Sparkles } from 'lucide-react';
import { api } from '../../api/client';
import { Ambassador, GiftSetRequest } from '../../types';
import { formatVND } from '../../utils/format';

interface CustomGiftRequestViewProps {
  ambassadors: Ambassador[];
  selectedAmbassador: Ambassador | null;
  onRequestCreated: () => Promise<void> | void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

export const CustomGiftRequestView: React.FC<CustomGiftRequestViewProps> = ({
  ambassadors,
  selectedAmbassador,
  onRequestCreated,
  notify,
}) => {
  const [requesterName, setRequesterName] = useState('');
  const [requesterPhone, setRequesterPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [occasion, setOccasion] = useState('Quà tri ân Diễn giả / Hội thảo CLB Sinh viên');
  const [quantity, setQuantity] = useState('30');
  const [budgetPerSet, setBudgetPerSet] = useState('650000');
  const [customEngraving, setCustomEngraving] = useState(
    'Khắc laser logo đơn vị lên hộp tre & kèm thiệp giấy hạt giống hoa sen'
  );
  const [ambassadorCode, setAmbassadorCode] = useState(selectedAmbassador?.code ?? '');
  const [ambassadorConfirmed, setAmbassadorConfirmed] = useState(Boolean(selectedAmbassador));
  const [ambassadorError, setAmbassadorError] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRequest, setSubmittedRequest] = useState<GiftSetRequest | null>(null);

  useEffect(() => {
    if (selectedAmbassador) {
      setAmbassadorCode(selectedAmbassador.code);
      setAmbassadorConfirmed(true);
      setAmbassadorError(null);
    }
  }, [selectedAmbassador]);

  const matchedGiftAmbassador = ambassadorCode.trim()
    ? ambassadors.find(
        (a) => a.active && a.code.toUpperCase() === ambassadorCode.trim().toUpperCase()
      ) ?? null
    : null;

  const handleConfirmGiftAmbassador = () => {
    const code = ambassadorCode.trim().toUpperCase();
    if (!code) {
      setAmbassadorConfirmed(false);
      setAmbassadorError(null);
      return;
    }
    const found = ambassadors.find((a) => a.active && a.code.toUpperCase() === code) ?? null;
    if (!found) {
      setAmbassadorConfirmed(false);
      setAmbassadorError('Mã Đại sứ không tồn tại hoặc đã tạm ngưng.');
      notify('warning', 'Mã Đại sứ không hợp lệ', `Không tìm thấy mã "${code}" trong hệ thống.`);
      return;
    }
    setAmbassadorCode(found.code);
    setAmbassadorConfirmed(true);
    setAmbassadorError(null);
    notify(
      'success',
      `Đã xác nhận mã ${found.code}`,
      `Ưu đãi đối tác -${found.partnerDiscountRate}% & ghi nhận kết nối từ ${found.name}.`
    );
  };

  const parsedQty = Number(quantity) || 0;
  const parsedBudget = Number(budgetPerSet) || 0;
  const estimatedTotal = parsedQty * parsedBudget;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requesterName.trim() || !requesterPhone.trim() || !occasion.trim()) {
      notify('warning', 'Thiếu thông tin bắt buộc', 'Vui lòng điền Họ tên, SĐT và Dịp tặng quà.');
      return;
    }
    const cleanPhone = requesterPhone.trim().replace(/\s+/g, '');
    if (!/^[0-9]{9,12}$/.test(cleanPhone)) {
      notify('warning', 'Số điện thoại chưa hợp lệ', 'Vui lòng nhập SĐT từ 9–12 chữ số.');
      return;
    }
    if (!Number.isInteger(Number(quantity)) || Number(quantity) < 5) {
      notify(
        'warning',
        'Số lượng tối thiểu 5 set',
        'Dịch vụ thiết kế riêng áp dụng từ 5 hộp quà Sen trở lên.'
      );
      return;
    }
    if (Number(budgetPerSet) < 150000) {
      notify(
        'warning',
        'Ngân sách tối thiểu 150.000đ/set',
        'Vui lòng nhập ngân sách từ 150.000đ cho mỗi set quà.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createGiftRequest({
        requesterName: requesterName.trim(),
        requesterPhone: cleanPhone,
        organizationName: organizationName.trim(),
        occasion: occasion.trim(),
        quantity: Number(quantity),
        budgetPerSet: Number(budgetPerSet),
        customEngraving: customEngraving.trim(),
        ambassadorCode: matchedGiftAmbassador?.code ?? null,
        notes: notes.trim(),
      });
      setSubmittedRequest(created);
      await onRequestCreated();
      notify(
        'success',
        `Đã gửi yêu cầu thiết kế ${created.requestCode}`,
        'Đội ngũ kỹ thuật & chế tác Lotus Shop sẽ gửi phương án demo nhanh chóng.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi yêu cầu set quà';
      notify('error', 'Gửi yêu cầu thất bại', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-8 py-2 lg:grid-cols-12">
      {/* Service overview + Wollo Stat Estimator */}
      <div className="space-y-5 lg:col-span-5">
        <div
          className="rounded-[28px] p-7 text-white shadow-[0_24px_60px_rgba(45,12,152,0.18)]"
          style={{
            background: 'radial-gradient(circle at 22% 18%, #5e27f7 0%, #4315cc 55%, #2d0b9b 100%)',
          }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-[#ffce2b]">
            <Gift className="h-3.5 w-3.5" />
            Thương mại hóa Dịch vụ B2A2C
          </span>
          <h1 className="mt-3.5 font-display text-[clamp(24px,3.2vw,36px)] font-light leading-[1.15] tracking-[-1.2px]">
            Dịch Vụ Thiết Kế
            <br />
            Set Quà Sen Cá Nhân Hóa
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-white/85">
            Giải pháp trọn gói dành cho CLB Sinh viên, Khoa/Viện trường Kinh tế và Doanh nghiệp đối
            tác: phối hợp trà búp sen, tinh dầu liên hoa, lụa tơ sen &amp; gốm thủ công theo đúng
            ngân sách.
          </p>

          <ul className="mt-5 space-y-2.5 text-xs text-white/95">
            <li className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#ffce2b]" />
              <span>Khắc laser logo CLB / Doanh nghiệp lên hộp tre &amp; ly gốm men sen</span>
            </li>
            <li className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0 text-[#ffce2b]" />
              <span>Thiệp câu chuyện Sen thiết kế riêng kèm QR truy xuất nguồn gốc Đồng Tháp</span>
            </li>
            <li className="flex items-center gap-2">
              <Award className="h-4 w-4 shrink-0 text-[#ff6bab]" />
              <span>Ghi nhận 8% hoa hồng dịch vụ minh bạch cho Đại sứ kết nối dự án</span>
            </li>
          </ul>
        </div>

        {/* Wollo Yellow & Pink Live Estimator Cards */}
        <div className="rounded-[28px] bg-[#f7f7f9] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#6f6d78]">
            Tạm tính quy mô dự án thời gian thực
          </p>

          <div className="mt-3.5 grid grid-cols-2 gap-3">
            <div className="rounded-[20px] bg-[#ffce2b] p-4 text-[#14121a]">
              <span className="text-xs">Quy mô đặt hàng</span>
              <p className="mt-2 font-display text-3xl font-light tracking-[-1.2px]">
                {parsedQty} set
              </p>
              <p className="mt-1 text-[11px] opacity-80">{formatVND(parsedBudget)} / hộp</p>
            </div>

            <div className="rounded-[20px] bg-[#ff6bab] p-4 text-white">
              <span className="text-xs">Tổng giá trị dự kiến</span>
              <p className="mt-2 font-display text-xl font-medium tracking-[-0.5px] sm:text-2xl">
                {formatVND(estimatedTotal)}
              </p>
              <p className="mt-1 text-[11px] opacity-90">
                {ambassadorCode
                  ? `HH ${ambassadorCode}: ${formatVND(Math.round(estimatedTotal * 0.08))}`
                  : 'Chưa chọn mã Đại sứ'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column Form */}
      <div className="lg:col-span-7">
        {submittedRequest ? (
          <div className="rounded-[28px] bg-[#f7f7f9] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e9fbf2] text-[#0d7a4b]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-normal text-[#14121a]">
              Đã ghi nhận yêu cầu {submittedRequest.requestCode}
            </h3>
            <p className="mt-1.5 text-sm text-[#6f6d78]">
              Quy mô: <strong className="text-[#14121a]">{submittedRequest.quantity} set</strong> •
              Tổng dự kiến:{' '}
              <strong className="text-[#5e27f7]">
                {formatVND(submittedRequest.estimatedTotal)}
              </strong>
            </p>
            {submittedRequest.ambassadorCode && (
              <p className="mt-1 text-xs font-medium text-[#ff559d]">
                Đại sứ kết nối: {submittedRequest.ambassadorCode} (Hoa hồng dự kiến 8%:{' '}
                {formatVND(submittedRequest.estimatedCommission)})
              </p>
            )}
            <button
              type="button"
              onClick={() => setSubmittedRequest(null)}
              className="btn-violet mt-6"
            >
              Tạo thêm yêu cầu thiết kế mới
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4 rounded-[28px] bg-[#f7f7f9] p-6 sm:p-8"
          >
            <div>
              <h2 className="font-display text-2xl font-light tracking-[-0.8px] text-[#14121a]">
                Phiếu Đặt Thiết Kế &amp; Báo Giá Set Quà Sen
              </h2>
              <p className="mt-0.5 text-xs text-[#6f6d78]">
                Dữ liệu yêu cầu được lưu trực tiếp vào bảng <code>gift_set_requests</code> trên cơ
                sở dữ liệu.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Họ tên người liên hệ <span className="text-[#ff559d]">*</span>
                </label>
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Số điện thoại <span className="text-[#ff559d]">*</span>
                </label>
                <input
                  type="tel"
                  value={requesterPhone}
                  onChange={(e) => setRequesterPhone(e.target.value)}
                  placeholder="0903112233"
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Tên CLB / Khoa / Doanh nghiệp
                </label>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="VD: CLB Khởi Nghiệp Xanh UEH"
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>

              <div>
                <label
                  htmlFor="gift-ambassador-input"
                  className="mb-1.5 block text-xs font-medium text-[#3a3745]"
                >
                  Mã Đại sứ giới thiệu (B2A2C)
                </label>
                <div className="relative">
                  <input
                    id="gift-ambassador-input"
                    type="text"
                    value={ambassadorCode}
                    onChange={(e) => {
                      setAmbassadorCode(e.target.value.toUpperCase());
                      setAmbassadorConfirmed(false);
                      setAmbassadorError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmGiftAmbassador();
                      }
                    }}
                    placeholder="Nhập mã Đại sứ rồi nhấn Enter..."
                    autoComplete="off"
                    className="w-full rounded-[14px] border border-[#e2e1e8] bg-white py-2.5 pl-3.5 pr-24 font-mono text-xs font-semibold uppercase text-[#14121a] outline-none transition placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-[#9e9ca8] focus:border-[#5e27f7]"
                  />
                  {matchedGiftAmbassador ? (
                    <span
                      className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white ${
                        ambassadorConfirmed ? 'bg-[#16A34A]' : 'bg-[#ff559d]'
                      }`}
                    >
                      -{matchedGiftAmbassador.partnerDiscountRate}%
                    </span>
                  ) : (
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-[#f7f7f9] px-2 py-0.5 text-[10px] font-medium text-[#9e9ca8]">
                      Enter ↵
                    </span>
                  )}
                </div>
                {ambassadorError && (
                  <p className="mt-1 text-[11px] font-medium text-[#EF4444]">{ambassadorError}</p>
                )}
                {matchedGiftAmbassador && !ambassadorError && (
                  <p className="mt-1 text-[11px] font-medium text-[#16A34A]">
                    {ambassadorConfirmed
                      ? `Đã xác nhận: ${matchedGiftAmbassador.name} (Ưu đãi -${matchedGiftAmbassador.partnerDiscountRate}%)`
                      : `${matchedGiftAmbassador.name} (-${matchedGiftAmbassador.partnerDiscountRate}%) — Nhấn Enter để xác nhận`}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                Dịp tặng quà / Tên sự kiện <span className="text-[#ff559d]">*</span>
              </label>
              <input
                type="text"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Số lượng hộp quà (Chuẩn tối thiểu ≥ 5 set)
                </label>
                <input
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                  Ngân sách dự kiến mỗi hộp (VNĐ, ≥ 150.000đ)
                </label>
                <input
                  type="number"
                  value={budgetPerSet}
                  onChange={(e) => setBudgetPerSet(e.target.value)}
                  className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                Yêu cầu khắc logo / cá nhân hóa thông điệp
              </label>
              <input
                type="text"
                value={customEngraving}
                onChange={(e) => setCustomEngraving(e.target.value)}
                className="w-full rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#3a3745]">
                Ghi chú thời gian &amp; địa điểm bàn giao
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="VD: Nhận mẫu demo tại Cơ sở B UEH trước ngày sự kiện 1 tuần..."
                className="w-full resize-none rounded-[14px] border border-[#e2e1e8] bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition focus:border-[#5e27f7]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-violet w-full !py-3.5 !text-sm !font-medium"
            >
              {submitting ? 'Đang gửi yêu cầu...' : 'Gửi Yêu Cầu Thiết Kế & Nhận Báo Giá'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
