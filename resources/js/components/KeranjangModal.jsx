import React, { useEffect, useState } from 'react';
import { formatRp } from '../lib/format';

const toStorageUrl = (path) =>
    path ? `/storage/${String(path).replace(/^\/+/, '')}` : null;

function CartQtyInput({ qty, disabled, onChange }) {
    const [draft, setDraft] = useState(() => String(qty));

    useEffect(() => {
        setDraft(String(qty));
    }, [qty]);

    const handleTyping = (e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
        setDraft(digits);
        if (digits !== '') {
            const parsed = parseInt(digits, 10);
            if (parsed >= 1) {
                onChange(Math.min(9999, parsed));
            }
        }
    };

    const handleBlur = () => {
        const parsed = parseInt(draft, 10);
        if (!draft || Number.isNaN(parsed) || parsed < 1) {
            setDraft(String(qty));
        } else {
            const clamped = Math.max(1, Math.min(9999, parsed));
            setDraft(String(clamped));
            if (clamped !== qty) onChange(clamped);
        }
    };

    return (
        <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={draft}
            disabled={disabled}
            onChange={handleTyping}
            onBlur={handleBlur}
            aria-label="Jumlah item"
            className="min-h-[34px] w-11 rounded-lg bg-transparent text-center text-sm font-extrabold text-[#2b1810] tabular-nums transition focus:bg-white focus:ring-2 focus:ring-[#4a2511]/15 focus:outline-none disabled:opacity-50"
        />
    );
}

export default function KeranjangModal({
    open,
    items = [],
    loading = false,
    isAdmin = false,
    onClose,
    onUpdateQty,
    onRemoveItem,
    onClearCart,
    onAddMore,
    onCheckout,
}) {
    const [confirmClear, setConfirmClear] = useState(false);
    const [failedUrls, setFailedUrls] = useState({});

    useEffect(() => {
        if (!open) {
            setConfirmClear(false);
            return undefined;
        }

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !loading) {
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, loading, onClose]);

    if (!open) return null;

    const totalQty = items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    const totalHarga = items.reduce(
        (sum, item) => sum + (Number(item.harga) || 0) * (Number(item.qty) || 0),
        0
    );

    const hasUnavailable = items.some((item) => item.unavailable);
    const hasConfirmWarning = isAdmin && items.some((item) => item.needConfirm);
    const canCheckout = items.length > 0 && !hasUnavailable && !loading;

    const handleClose = () => {
        if (loading) return;
        onClose?.();
    };

    const renderThumb = (item) => {
        const imgUrl = toStorageUrl(item.gambar);
        const showImg = Boolean(imgUrl && !failedUrls[imgUrl]);

        if (showImg) {
            return (
                <img
                    src={imgUrl}
                    alt={item.nama}
                    onError={() => setFailedUrls((prev) => ({ ...prev, [imgUrl]: true }))}
                    className="h-14 w-14 shrink-0 rounded-xl border border-[#e6dbce] object-cover"
                />
            );
        }

        return (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#e6dbce] bg-[#f5efe8] text-[#8c6244]">
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="h-6 w-6"
                >
                    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                </svg>
            </div>
        );
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="keranjang-modal-title"
            onClick={handleClose}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[3px] sm:items-center sm:p-4"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="animate-fade-up flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#e3dbd0] bg-white shadow-2xl sm:max-w-lg sm:rounded-3xl"
            >
                {/* Handle geser (mobile) */}
                <div className="hero-bg-pattern flex shrink-0 justify-center pt-2.5 pb-1 sm:hidden">
                    <span className="h-1.5 w-11 rounded-full bg-[#c9bdb0]" />
                </div>

                {/* Header */}
                <div className="hero-bg-pattern flex shrink-0 items-start justify-between gap-3 border-b border-[#ece6df] px-5 pt-3 pb-4 sm:px-6 sm:pt-5">
                    <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d97706]">
                            {isAdmin ? 'Draft Pesanan Kasir' : 'Daftar Pesanan Anda'}
                        </p>
                        <h3
                            id="keranjang-modal-title"
                            className="font-cafe mt-0.5 text-xl font-bold text-[#4a2511]"
                        >
                            Keranjang Pesanan
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6b5c52] tabular-nums">
                            {items.length === 0
                                ? 'Belum ada menu yang dipilih'
                                : `${items.length} menu · ${totalQty.toLocaleString('id-ID')} item dipilih`}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {items.length > 0 && !confirmClear && (
                            <button
                                type="button"
                                disabled={loading}
                                onClick={() => setConfirmClear(true)}
                                className="min-h-[36px] select-none touch-manipulation rounded-xl border border-red-200 bg-red-50/90 px-3 text-xs font-bold text-[#991b1b] transition hover:bg-red-100 active:scale-95 disabled:opacity-50"
                            >
                                Kosongkan
                            </button>
                        )}
                        <button
                            type="button"
                            disabled={loading}
                            onClick={handleClose}
                            aria-label="Tutup"
                            className="flex h-9 w-9 shrink-0 select-none touch-manipulation items-center justify-center rounded-xl border border-[#d9cfc5] bg-white/90 text-[#5c4b40] transition hover:bg-white hover:text-[#4a2511] active:scale-95 disabled:opacity-50"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className="h-4 w-4"
                            >
                                <path d="M18 6 6 18" />
                                <path d="m6 6 12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Konfirmasi Kosongkan (inline, tanpa confirm() browser) */}
                {confirmClear && items.length > 0 && (
                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-red-200 bg-red-50 px-5 py-2.5 text-xs sm:px-6">
                        <span className="font-semibold text-[#991b1b]">
                            Hapus semua menu dari keranjang?
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setConfirmClear(false)}
                                className="rounded-lg border border-[#d4cbc2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#4a2511] hover:bg-[#faf7f2]"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setConfirmClear(false);
                                    onClearCart?.();
                                }}
                                className="rounded-lg bg-[#991b1b] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#7f1d1d]"
                            >
                                Ya, Hapus
                            </button>
                        </div>
                    </div>
                )}

                {/* Isi Daftar Pesanan */}
                <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
                    {items.length === 0 ? (
                        <div className="py-10 text-center">
                            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#e8e2dc] bg-[#faf7f2] text-[#8c6244]">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                    className="h-7 w-7"
                                >
                                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                                    <path d="M3 6h18" />
                                    <path d="M16 10a4 4 0 0 1-8 0" />
                                </svg>
                            </div>
                            <p className="text-sm font-bold text-[#4a2511]">
                                Keranjang masih kosong
                            </p>
                            <p className="mx-auto mt-1 max-w-xs text-xs text-[#8c7b70]">
                                Pilih menu yang ingin dipesan terlebih dahulu, lalu selesaikan pesanan dari sini.
                            </p>
                            <button
                                type="button"
                                onClick={onAddMore}
                                className="btn-cafe mt-4 inline-flex min-h-[42px] items-center rounded-xl px-5 text-xs font-bold"
                            >
                                Pilih Menu
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {items.map((item) => {
                                const subtotal = (Number(item.harga) || 0) * (Number(item.qty) || 0);
                                const isWarn = Boolean(item.needConfirm && isAdmin);
                                const isErr = Boolean(item.unavailable || (item.error && !isWarn));

                                return (
                                    <div
                                        key={item.menu_id}
                                        className={`rounded-2xl border p-3 transition ${
                                            isErr
                                                ? 'border-red-200 bg-red-50/40'
                                                : isWarn
                                                  ? 'border-amber-200 bg-amber-50/50'
                                                  : 'border-[#ece3d8] bg-[#fcfbf9]'
                                        }`}
                                    >
                                        <div className="flex items-start gap-3">
                                            {renderThumb(item)}

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="truncate text-sm font-bold text-[#2b1810]">
                                                            {item.nama}
                                                        </div>
                                                        <div className="mt-0.5 text-xs text-[#8c7b70] tabular-nums">
                                                            {formatRp(item.harga)} / porsi
                                                        </div>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        disabled={loading}
                                                        onClick={() => onRemoveItem?.(item.menu_id)}
                                                        aria-label={`Hapus ${item.nama}`}
                                                        className="flex h-8 w-8 shrink-0 select-none touch-manipulation items-center justify-center rounded-lg border border-transparent text-[#8c7b70] transition hover:border-red-200 hover:bg-red-50 hover:text-[#991b1b] active:scale-95 disabled:opacity-40"
                                                    >
                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            aria-hidden="true"
                                                            className="h-4 w-4"
                                                        >
                                                            <path d="M3 6h18" />
                                                            <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                                                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                                        </svg>
                                                    </button>
                                                </div>

                                                <div className="mt-3 flex items-center justify-between gap-2">
                                                    {/* Stepper kompak */}
                                                    <div className="flex items-center gap-1 rounded-xl border border-[#e6dbce] bg-[#faf7f2] p-0.5">
                                                        <button
                                                            type="button"
                                                            disabled={loading || item.qty <= 1}
                                                            onClick={() => onUpdateQty?.(item.menu_id, item.qty - 1)}
                                                            aria-label={`Kurangi ${item.nama}`}
                                                            className="flex h-8 w-8 select-none touch-manipulation items-center justify-center rounded-lg bg-white text-[#4a2511] shadow-2xs transition hover:bg-[#f5efe8] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                                                        >
                                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                                                <path d="M5 12h14" />
                                                            </svg>
                                                        </button>

                                                        <CartQtyInput
                                                            qty={item.qty}
                                                            disabled={loading}
                                                            onChange={(val) => onUpdateQty?.(item.menu_id, val)}
                                                        />

                                                        <button
                                                            type="button"
                                                            disabled={loading}
                                                            onClick={() => onUpdateQty?.(item.menu_id, item.qty + 1)}
                                                            aria-label={`Tambah ${item.nama}`}
                                                            className="flex h-8 w-8 select-none touch-manipulation items-center justify-center rounded-lg bg-[#4a2511] text-white shadow-2xs transition hover:bg-[#34180a] active:scale-95 disabled:opacity-50"
                                                        >
                                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                                                <path d="M5 12h14" />
                                                                <path d="M12 5v14" />
                                                            </svg>
                                                        </button>
                                                    </div>

                                                    <div className="text-right text-sm font-extrabold text-[#4a2511] tabular-nums">
                                                        {formatRp(subtotal)}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {item.unavailable && (
                                            <p className="mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-semibold text-[#991b1b]">
                                                Menu ini sudah tidak tersedia. Hapus dari keranjang untuk melanjutkan.
                                            </p>
                                        )}

                                        {!item.unavailable && item.error && (
                                            <p
                                                className={`mt-2.5 rounded-xl border px-3 py-1.5 text-[11px] leading-relaxed font-medium ${
                                                    isWarn
                                                        ? 'border-amber-200 bg-amber-50 text-amber-950'
                                                        : 'border-red-200 bg-red-50 text-[#991b1b]'
                                                }`}
                                            >
                                                {item.error}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}

                            {/* Tambah menu lain */}
                            <button
                                type="button"
                                disabled={loading}
                                onClick={onAddMore}
                                className="flex min-h-[42px] w-full select-none touch-manipulation items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#d4cbc2] bg-[#faf7f2]/70 text-xs font-bold text-[#4a2511] transition hover:border-[#4a2511]/40 hover:bg-[#faf7f2] active:scale-[0.99] disabled:opacity-50"
                            >
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                                    <path d="M5 12h14" />
                                    <path d="M12 5v14" />
                                </svg>
                                <span>Tambah Menu Lain</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Footer Ringkasan & Tombol Pesan */}
                {items.length > 0 && (
                    <div className="shrink-0 space-y-3 border-t border-[#e8e2dc] bg-[#faf7f2] px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[#8c7b70]">
                                    Total Bayar
                                </div>
                                <div className="mt-0.5 text-xs text-[#6b5c52] tabular-nums">
                                    {totalQty.toLocaleString('id-ID')} item · {items.length} menu
                                </div>
                            </div>
                            <div className="text-xl font-extrabold text-[#4a2511] tabular-nums sm:text-2xl">
                                {formatRp(totalHarga)}
                            </div>
                        </div>

                        {hasConfirmWarning && (
                            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
                                Beberapa menu kekurangan stok bahan. Ubah jumlah / hapus item, atau tekan <b>Tetap Jual</b> jika stok fisik tersedia.
                            </p>
                        )}

                        <div className="grid grid-cols-[1fr_1.6fr] gap-2.5">
                            <button
                                type="button"
                                disabled={loading}
                                onClick={handleClose}
                                className="min-h-[48px] select-none touch-manipulation rounded-xl border border-[#d4cbc2] bg-white px-4 text-sm font-bold text-[#4a2511] transition hover:bg-[#fcfbf9] active:scale-[0.98] disabled:opacity-50"
                            >
                                Nanti Dulu
                            </button>

                            <button
                                type="button"
                                disabled={!canCheckout}
                                onClick={() => onCheckout?.(hasConfirmWarning)}
                                className={`flex min-h-[48px] select-none touch-manipulation items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                                    hasConfirmWarning
                                        ? 'bg-[#b45309] text-white shadow-sm hover:bg-[#92400e] active:scale-[0.98]'
                                        : 'btn-cafe'
                                }`}
                            >
                                {loading ? (
                                    <>
                                        <span
                                            className={`h-4 w-4 animate-spin rounded-full border-2 ${
                                                hasConfirmWarning
                                                    ? 'border-white/35 border-t-white'
                                                    : 'border-[#2b1810]/30 border-t-[#2b1810]'
                                            }`}
                                        />
                                        <span>Memproses...</span>
                                    </>
                                ) : hasConfirmWarning ? (
                                    'Tetap Jual'
                                ) : isAdmin ? (
                                    'Proses Pesanan'
                                ) : (
                                    'Pesan Sekarang'
                                )}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}