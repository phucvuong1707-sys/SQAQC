import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Crosshair,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { api, ApiError } from '../../api/client';
import { AddressMapPickerModal } from './AddressMapPickerModal';
import {
  Ambassador,
  CartItem,
  Order,
  Product,
  Voucher,
  VoucherValidateResponse,
} from '../../types';
import { FALLBACK_PRODUCT_IMAGE, formatVND } from '../../utils/format';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  products: Product[];
  vouchers: Voucher[];
  ambassadors: Ambassador[];
  selectedAmbassador: Ambassador | null;
  onSelectAmbassador: (amb: Ambassador | null) => void;
  subtotal: number;
  onUpdateQty: (productId: number, delta: number) => { ok: boolean; reason?: string };
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => Promise<void> | void;
  onGoToLookupWithPhone: (phone: string) => void;
  notify: (
    type: 'success' | 'error' | 'warning' | 'info',
    title: string,
    description?: string
  ) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  products,
  vouchers,
  ambassadors,
  selectedAmbassador,
  onSelectAmbassador,
  subtotal,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onGoToLookupWithPhone,
  notify,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [pinnedCoords, setPinnedCoords] = useState<{ lat: number; lng: number } | null>(null);

  const [voucherCodeInput, setVoucherCodeInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherValidateResponse | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [validatingVoucher, setValidatingVoucher] = useState(false);

  const [ambassadorCodeInput, setAmbassadorCodeInput] = useState(selectedAmbassador?.code ?? '');
  const [ambassadorError, setAmbassadorError] = useState<string | null>(null);

  const [formErrors, setFormErrors] = useState<{
    name?: string;
    phone?: string;
    address?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  useEffect(() => {
    setAmbassadorCodeInput(selectedAmbassador?.code ?? '');
    setAmbassadorError(null);
  }, [selectedAmbassador]);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const trimmedAmbCode = ambassadorCodeInput.trim().toUpperCase();
  const liveMatchedAmbassador =
    trimmedAmbCode
      ? ambassadors.find((a) => a.active && a.code.toUpperCase() === trimmedAmbCode) ?? null
      : null;
  const isAmbassadorConfirmed =
    Boolean(selectedAmbassador) &&
    selectedAmbassador?.code.toUpperCase() === trimmedAmbCode;
  const matchedAmbassador = selectedAmbassador ?? liveMatchedAmbassador;

  const handleConfirmAmbassador = () => {
    const code = ambassadorCodeInput.trim().toUpperCase();
    if (!code) {
      onSelectAmbassador(null);
      setAmbassadorError(null);
      return;
    }
    const found = ambassadors.find((a) => a.active && a.code.toUpperCase() === code) ?? null;
    if (!found) {
      setAmbassadorError('Mã Đại sứ không tồn tại hoặc đã tạm ngưng.');
      notify('warning', 'Mã Đại sứ không hợp lệ', `Không tìm thấy mã "${code}" trong hệ thống.`);
      return;
    }
    setAmbassadorCodeInput(found.code);
    setAmbassadorError(null);
    onSelectAmbassador(found);
    const estDiscount = Math.min(50000, Math.round((subtotal * found.partnerDiscountRate) / 100));
    notify(
      'success',
      `Đã xác nhận mã ${found.code}`,
      appliedVoucher
        ? `Ghi nhận doanh số cho ${found.name} (đang áp dụng voucher ${appliedVoucher.code}).`
        : `Giảm ${found.partnerDiscountRate}% (${formatVND(estDiscount)}) ưu đãi từ ${found.name}.`
    );
  };

  useEffect(() => {
    if (!appliedVoucher) return;
    if (items.length === 0) {
      setAppliedVoucher(null);
      setVoucherError(null);
      return;
    }

    let cancelled = false;
    api
      .validateVoucher(appliedVoucher.code, subtotal)
      .then((res) => {
        if (!cancelled) {
          setAppliedVoucher(res);
          setVoucherError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setAppliedVoucher(null);
          setVoucherError(err instanceof Error ? err.message : 'Mã giảm giá không còn hợp lệ');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [subtotal, items.length, appliedVoucher?.code]);

  if (!open) return null;

  const handleApplyVoucher = async (codeOverride?: string) => {
    const code = (codeOverride ?? voucherCodeInput).trim().toUpperCase();
    if (!code) {
      setVoucherError('Vui lòng nhập mã giảm giá');
      return;
    }
    if (items.length === 0) {
      setVoucherError('Giỏ hàng đang trống');
      return;
    }

    setValidatingVoucher(true);
    setVoucherError(null);
    try {
      const res = await api.validateVoucher(code, subtotal);
      setAppliedVoucher(res);
      setVoucherCodeInput(res.code);
      notify('success', `Đã áp dụng mã ${res.code}`, res.description);
    } catch (err) {
      setAppliedVoucher(null);
      const msg = err instanceof ApiError ? err.message : 'Không thể áp dụng mã giảm giá';
      setVoucherError(msg);
    } finally {
      setValidatingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCodeInput('');
    setVoucherError(null);
  };

  const handleQtyChange = (productId: number, delta: number) => {
    const result = onUpdateQty(productId, delta);
    if (!result.ok && result.reason) {
      notify('warning', 'Giới hạn tồn kho', result.reason);
    }
  };

  const validateCheckoutForm = (): boolean => {
    const nextErrors: { name?: string; phone?: string; address?: string } = {};
    if (!customerName.trim()) {
      nextErrors.name = 'Vui lòng nhập họ tên người nhận';
    }
    const cleanPhone = customerPhone.trim().replace(/\s+/g, '');
    if (!cleanPhone) {
      nextErrors.phone = 'Vui lòng nhập số điện thoại';
    } else if (!/^[0-9]{9,12}$/.test(cleanPhone)) {
      nextErrors.phone = 'Số điện thoại phải gồm 9–12 chữ số';
    }
    if (!customerAddress.trim()) {
      nextErrors.address = 'Vui lòng nhập địa chỉ giao hàng';
    }
    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      notify('warning', 'Giỏ hàng trống', 'Vui lòng chọn ít nhất một sản phẩm trước khi đặt hàng.');
      return;
    }
    if (!validateCheckoutForm()) return;

    setSubmitting(true);
    try {
      const created = await api.createOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim().replace(/\s+/g, ''),
        customerAddress: customerAddress.trim(),
        voucherCode: appliedVoucher?.code ?? null,
        ambassadorCode: matchedAmbassador?.code ?? null,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });

      setCompletedOrder(created);
      onClearCart();
      setAppliedVoucher(null);
      setVoucherCodeInput('');
      setVoucherError(null);
      await onOrderCreated(created);
      notify(
        'success',
        `Đặt hàng thành công (${created.orderCode})`,
        created.ambassadorCode
          ? `Đơn hàng gắn mã Đại sứ ${created.ambassadorCode} và đã trừ tồn kho.`
          : 'Đơn hàng đang ở trạng thái Chờ xác nhận và đã trừ tồn kho.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đặt hàng thất bại, vui lòng thử lại';
      notify('error', 'Không thể tạo đơn hàng', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const partnerDiscountPreview =
    !appliedVoucher && matchedAmbassador
      ? Math.min(50000, Math.round((subtotal * matchedAmbassador.partnerDiscountRate) / 100))
      : 0;

  const discountAmount = appliedVoucher ? appliedVoucher.discountAmount : partnerDiscountPreview;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const handleCloseDrawer = () => {
    if (mapPickerOpen) return;
    setCompletedOrder(null);
    onClose();
  };

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#100d1c]/55 backdrop-blur-sm"
      onClick={handleCloseDrawer}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl sm:rounded-l-[30px]"
        role="dialog"
        aria-modal="true"
        aria-label="Giỏ hàng và Thanh toán"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#ecebf0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f3eeff] text-[#5e27f7]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-medium text-[#14121a]">
                Giỏ Hàng Sen &amp; Thanh Toán
              </h2>
              <p className="text-xs text-[#6f6d78]">
                {items.reduce((acc, i) => acc + i.quantity, 0)} sản phẩm đã chọn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f7] text-[#14121a] transition hover:bg-[#0d0b14] hover:text-white"
            aria-label="Đóng giỏ hàng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {completedOrder ? (
            <div className="flex flex-col items-center rounded-[24px] bg-[#f7f7f9] p-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e9fbf2] text-[#0d7a4b]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-4 font-display text-xl font-medium text-[#14121a]">
                Đặt hàng thành công!
              </h3>
              <p className="mt-1 text-sm text-[#6f6d78]">
                Mã đơn hàng:{' '}
                <span className="font-mono font-semibold text-[#5e27f7]">
                  {completedOrder.orderCode}
                </span>
              </p>

              <div className="mt-4 w-full space-y-2 rounded-[18px] bg-white p-4 text-left text-xs text-[#6f6d78] ring-1 ring-[#ecebf0]">
                <div className="flex justify-between">
                  <span>Khách hàng:</span>
                  <span className="font-medium text-[#14121a]">{completedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span>Số điện thoại:</span>
                  <span className="font-mono font-medium text-[#14121a]">
                    {completedOrder.customerPhone}
                  </span>
                </div>
                {completedOrder.ambassadorCode && (
                  <div className="flex justify-between">
                    <span>Đại sứ đồng hành:</span>
                    <span className="font-medium text-[#ff559d]">
                      {completedOrder.ambassadorCode}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Trạng thái:</span>
                  <span className="font-medium text-[#8a6100]">{completedOrder.statusLabel}</span>
                </div>
                <div className="flex justify-between border-t border-[#ecebf0] pt-2 text-sm font-semibold text-[#14121a]">
                  <span>Tổng thanh toán:</span>
                  <span className="text-[#5e27f7]">{formatVND(completedOrder.finalTotal)}</span>
                </div>
              </div>

              <div className="mt-5 flex w-full flex-col gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const phone = completedOrder.customerPhone;
                    setCompletedOrder(null);
                    onClose();
                    onGoToLookupWithPhone(phone);
                  }}
                  className="btn-violet w-full !py-2.5"
                >
                  Tra cứu đơn hàng vừa đặt
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="btn-outline-pill w-full !py-2.5"
                >
                  Tiếp tục mua sắm
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#f7f7f9] text-[#9e9ca8]">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <h3 className="mt-4 text-base font-medium text-[#14121a]">Giỏ hàng đang trống</h3>
              <p className="mt-1 max-w-xs text-sm text-[#6f6d78]">
                Hãy chọn trà sen, hương trị liệu hoặc hộp quà thiên nhiên để bắt đầu đặt hàng.
              </p>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="btn-violet mt-5 !py-2.5 !px-5"
              >
                Khám phá sản phẩm Sen
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Cart Items */}
              <div className="space-y-3">
                {items.map((item) => {
                  const liveStock = productMap.get(item.productId)?.stock ?? item.stock;
                  const atMax = item.quantity >= liveStock;

                  return (
                    <div
                      key={item.productId}
                      className="flex gap-3.5 rounded-[20px] bg-[#f7f7f9] p-3"
                    >
                      <img
                        src={item.imageUrl || FALLBACK_PRODUCT_IMAGE}
                        alt={item.name}
                        onError={(e) => {
                          if (e.currentTarget.src !== FALLBACK_PRODUCT_IMAGE) {
                            e.currentTarget.src = FALLBACK_PRODUCT_IMAGE;
                          }
                        }}
                        className="h-20 w-20 shrink-0 rounded-2xl bg-white object-cover"
                      />
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="line-clamp-2 text-sm font-medium text-[#14121a]">
                              {item.name}
                            </h4>
                            <p className="mt-0.5 font-display text-xs font-medium text-[#ff559d]">
                              {formatVND(item.price)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId)}
                            className="rounded-lg p-1.5 text-[#9e9ca8] transition hover:bg-[#ffeef5] hover:text-[#c81e68]"
                            aria-label={`Xóa ${item.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-[11px] bg-white p-0.5 ring-1 ring-[#e2e1e8]">
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item.productId, -1)}
                              className="rounded-lg p-1.5 text-[#14121a] transition hover:bg-[#f5f5f7]"
                              aria-label="Giảm số lượng"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-[28px] text-center text-xs font-semibold text-[#14121a]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQtyChange(item.productId, 1)}
                              disabled={atMax}
                              title={
                                atMax
                                  ? `Không thể vượt quá tồn kho (${liveStock})`
                                  : 'Tăng số lượng'
                              }
                              className="rounded-lg p-1.5 text-[#14121a] transition hover:bg-[#f5f5f7] disabled:cursor-not-allowed disabled:opacity-40"
                              aria-label="Tăng số lượng"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-xs text-[#6f6d78]">Kho: {liveStock}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* B2A2C Ambassador Code Text Input (Live Discount Preview + Enter to Confirm) */}
              <div className="rounded-[20px] bg-[#ffeef5]/65 p-4 ring-1 ring-[#fbc7de]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="cart-ambassador-input"
                    className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#c81e68]"
                  >
                    <Award className="h-3.5 w-3.5 text-[#ff559d]" />
                    Mã Đại sứ đồng hành (B2A2C)
                  </label>
                  {(ambassadorCodeInput || selectedAmbassador) && (
                    <button
                      type="button"
                      onClick={() => {
                        setAmbassadorCodeInput('');
                        setAmbassadorError(null);
                        onSelectAmbassador(null);
                        notify('info', 'Đã gỡ mã Đại sứ', 'Đơn hàng chuyển sang mua trực tiếp.');
                      }}
                      className="text-xs font-medium text-[#6f6d78] transition hover:text-[#c81e68]"
                    >
                      Gỡ mã
                    </button>
                  )}
                </div>

                <div className="relative mt-2.5">
                  <input
                    id="cart-ambassador-input"
                    type="text"
                    value={ambassadorCodeInput}
                    onChange={(e) => {
                      const nextVal = e.target.value.toUpperCase();
                      setAmbassadorCodeInput(nextVal);
                      setAmbassadorError(null);
                      if (!nextVal.trim()) {
                        onSelectAmbassador(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmAmbassador();
                      }
                    }}
                    placeholder="Nhập mã Đại sứ rồi nhấn Enter..."
                    autoComplete="off"
                    className="w-full rounded-[12px] border border-[#fbc7de] bg-white py-2.5 pl-3.5 pr-24 font-mono text-xs font-semibold uppercase tracking-wide text-[#14121a] outline-none transition placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[#9e9ca8] focus:border-[#ff559d] focus:ring-2 focus:ring-[#ff559d]/15"
                  />

                  {/* Live Discount Badge inside Input */}
                  {liveMatchedAmbassador ? (
                    <span
                      className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        isAmbassadorConfirmed
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[#ff559d] text-white'
                      }`}
                    >
                      {isAmbassadorConfirmed && <CheckCircle2 className="h-3 w-3" />}
                      -{liveMatchedAmbassador.partnerDiscountRate}%
                    </span>
                  ) : (
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md bg-[#f7f7f9] px-2 py-0.5 text-[10px] font-medium text-[#9e9ca8]">
                      Enter ↵
                    </span>
                  )}
                </div>

                {ambassadorError && (
                  <p className="mt-2 text-xs font-medium text-[#EF4444]">{ambassadorError}</p>
                )}

                {liveMatchedAmbassador && !ambassadorError && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white/90 px-3 py-2 text-[11.5px] ring-1 ring-[#fbc7de]/70">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#14121a]">
                        {liveMatchedAmbassador.name}
                      </p>
                      <p className="text-[11px] text-[#c81e68]">
                        {appliedVoucher
                          ? `Ghi nhận doanh số Đại sứ (đang ưu tiên voucher ${appliedVoucher.code})`
                          : `Giảm ${liveMatchedAmbassador.partnerDiscountRate}% (${formatVND(
                              Math.min(
                                50000,
                                Math.round(
                                  (subtotal * liveMatchedAmbassador.partnerDiscountRate) / 100
                                )
                              )
                            )})`}
                      </p>
                    </div>
                    {isAmbassadorConfirmed ? (
                      <span className="shrink-0 rounded-full bg-[#E8FDF2] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#16A34A]">
                        Đã xác nhận
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleConfirmAmbassador}
                        className="shrink-0 rounded-full bg-[#14121a] px-2.5 py-1 text-[10.5px] font-semibold text-white transition hover:bg-[#ff559d]"
                      >
                        Enter để xác nhận
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Voucher Input */}
              <div className="rounded-[20px] bg-[#f7f7f9] p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#3a3745]">
                    <Tag className="h-3.5 w-3.5 text-[#5e27f7]" />
                    Mã giảm giá sự kiện
                  </span>
                  {appliedVoucher && (
                    <button
                      type="button"
                      onClick={handleRemoveVoucher}
                      className="text-xs font-medium text-[#c81e68] hover:underline"
                    >
                      Gỡ mã
                    </button>
                  )}
                </div>

                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={voucherCodeInput}
                    onChange={(e) => setVoucherCodeInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã (VD: UEH10, FREESHIP)"
                    className="flex-1 rounded-[12px] border border-[#e2e1e8] bg-white px-3 py-2 text-sm font-medium uppercase text-[#14121a] outline-none transition placeholder:normal-case placeholder:text-[#9e9ca8] focus:border-[#5e27f7]"
                  />
                  <button
                    type="button"
                    disabled={validatingVoucher}
                    onClick={() => void handleApplyVoucher()}
                    className="shrink-0 rounded-[12px] bg-[#0d0b14] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#5e27f7] disabled:opacity-60"
                  >
                    {validatingVoucher ? 'Đang kiểm...' : 'Áp dụng'}
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {vouchers.map((v) => (
                    <button
                      key={v.code}
                      type="button"
                      onClick={() => {
                        setVoucherCodeInput(v.code);
                        void handleApplyVoucher(v.code);
                      }}
                      title={v.description}
                      className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                        appliedVoucher?.code === v.code
                          ? 'bg-[#5e27f7] text-white'
                          : 'bg-white text-[#14121a] ring-1 ring-[#e2e1e8] hover:ring-[#5e27f7]'
                      }`}
                    >
                      {v.code}
                    </button>
                  ))}
                </div>

                {voucherError && (
                  <p className="mt-2 text-xs font-medium text-[#c81e68]">{voucherError}</p>
                )}
                {appliedVoucher && !voucherError && (
                  <p className="mt-2 text-xs font-medium text-[#5e27f7]">
                    {appliedVoucher.description} (Giảm {formatVND(appliedVoucher.discountAmount)})
                  </p>
                )}
              </div>

              {/* Customer Information Form */}
              <form id="checkout-form" onSubmit={handleSubmitOrder} className="space-y-3.5" noValidate>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#3a3745]">
                  Thông tin giao hàng
                </h3>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Họ và tên <span className="text-[#ff559d]">*</span>
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (formErrors.name) setFormErrors((p) => ({ ...p, name: undefined }));
                    }}
                    placeholder="Nguyễn Văn A"
                    className={`w-full rounded-[13px] border bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition ${
                      formErrors.name
                        ? 'border-[#ff559d]'
                        : 'border-[#e2e1e8] focus:border-[#5e27f7]'
                    }`}
                  />
                  {formErrors.name && (
                    <p className="mt-1 text-xs text-[#c81e68]">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#3a3745]">
                    Số điện thoại <span className="text-[#ff559d]">*</span>
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (formErrors.phone) setFormErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="0901234567"
                    className={`w-full rounded-[13px] border bg-white px-3.5 py-2.5 text-sm text-[#14121a] outline-none transition ${
                      formErrors.phone
                        ? 'border-[#ff559d]'
                        : 'border-[#e2e1e8] focus:border-[#5e27f7]'
                    }`}
                  />
                  {formErrors.phone && (
                    <p className="mt-1 text-xs text-[#c81e68]">{formErrors.phone}</p>
                  )}
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#3a3745]">
                      Địa chỉ nhận hàng <span className="text-[#ff559d]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setMapPickerOpen(true)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#f3eeff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5e27f7] transition hover:bg-[#e7dcff]"
                    >
                      <MapPin className="h-3 w-3" />
                      <span>Định vị bản đồ</span>
                    </button>
                  </div>
                  <div className="relative">
                    <textarea
                      rows={2}
                      value={customerAddress}
                      onChange={(e) => {
                        setCustomerAddress(e.target.value);
                        if (formErrors.address) setFormErrors((p) => ({ ...p, address: undefined }));
                      }}
                      placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                      className={`w-full resize-none rounded-[13px] border bg-white py-2.5 pl-3.5 pr-11 text-sm text-[#14121a] outline-none transition ${
                        formErrors.address
                          ? 'border-[#ff559d]'
                          : 'border-[#e2e1e8] focus:border-[#5e27f7]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setMapPickerOpen(true)}
                      title="Định vị chính xác vị trí nhận hàng trên bản đồ Leaflet"
                      aria-label="Định vị vị trí nhận hàng"
                      className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#f3eeff] text-[#5e27f7] transition hover:bg-[#5e27f7] hover:text-white"
                    >
                      <Crosshair className="h-4 w-4" />
                    </button>
                  </div>
                  {pinnedCoords && !formErrors.address && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span>
                        Đã định vị ({pinnedCoords.lat.toFixed(5)}, {pinnedCoords.lng.toFixed(5)}) •
                        Có thể chỉnh sửa thêm chi tiết
                      </span>
                    </p>
                  )}
                  {formErrors.address && (
                    <p className="mt-1 text-xs text-[#c81e68]">{formErrors.address}</p>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer Summary */}
        {!completedOrder && items.length > 0 && (
          <div className="border-t border-[#ecebf0] bg-[#f7f7f9] px-6 py-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#6f6d78]">
                <span>Tạm tính</span>
                <span className="font-medium text-[#14121a]">{formatVND(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6f6d78]">
                <span>
                  Giảm giá{' '}
                  {appliedVoucher
                    ? `(${appliedVoucher.code})`
                    : matchedAmbassador
                    ? `(Đối tác ${matchedAmbassador.code})`
                    : ''}
                </span>
                <span className="font-medium text-[#5e27f7]">-{formatVND(discountAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[#e2e1e8] pt-2 font-display text-base font-semibold text-[#14121a]">
                <span>Tổng thanh toán</span>
                <span className="text-[#ff559d]">{formatVND(finalTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="btn-violet mt-4 w-full !py-3 !text-sm !font-medium"
            >
              {submitting ? 'Đang xử lý đơn hàng...' : 'Xác nhận Đặt hàng Sen'}
            </button>
          </div>
        )}
      </div>
    </div>

    <AddressMapPickerModal
      open={mapPickerOpen}
      initialAddress={customerAddress}
      onClose={() => setMapPickerOpen(false)}
      onConfirm={(address, coords) => {
        setCustomerAddress(address);
        setPinnedCoords(coords);
        if (formErrors.address) setFormErrors((p) => ({ ...p, address: undefined }));
        notify('success', 'Đã cập nhật địa chỉ nhận hàng', address);
      }}
      notify={notify}
    />
    </>
  );
};
