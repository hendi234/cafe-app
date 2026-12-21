import React, { useEffect, useState } from 'react';
import { formatRp } from '../lib/format';

const QUICK_QTYS = [1, 2, 3, 5];

const toStorageUrl = (path) =>
    path ? `/storage/${String(path).replace(/^\/+/, '')}` : null;

const getMenuStockInfo = (menu) => {
    const list = Array.isArray(menu?.bahans) ? menu.bahans : [];
    if (list.length === 0) return { known: false, available: true, maxPorsi: null };

    const allHaveStok = list.every(
        (b) => b?.stok !== undefined && b?.stok !== null && Number(b?.pivot?.qty) > 0
    );
    if (!allHaveStok) return { known: false, available: true, maxPorsi: null };

    const rawMin = Math.min(
        ...list.map((b) => Math.floor((Number(b.stok) || 0) / (Number(b.pivot.qty) || 1)))
    );
    const maxPorsi = Math.max(0, rawMin);
    return { known: true, available: maxPorsi > 0, maxPorsi };
};

function KasirModalContent({
    modal,
    setModal,
    onAddToCart,
    cartQty = 0,
    onOpenCart,
}) {
    const menu = modal.menu;
    const qty = Math.max(1, parseInt(modal.qty, 10) || 1);
    const harga = Number(menu?.harga) || 0;
    const total = harga * qty;

    const [qtyInput, setQtyInput] = useState(() => String(qty));
    const [failedUrl, setFailedUrl] = useState(null);

    const imgUrl = toStorageUrl(menu?.gambar);
    const showImage = Boolean(imgUrl && failedUrl !== imgUrl);
    const stockInfo = getMenuStockInfo(menu);

    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setModal(null);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [setModal]);

    const applyQty = (nextQty) => {
        const clamped = Math.max(1, Math.min(9999, parseInt(nextQty, 10) || 1));
        setQtyInput(String(clamped));
        setModal((prev) => (prev ? { ...prev, qty: clamped } : prev));
    };

    const handleQtyTyping = (e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
        setQtyInput(digits);
        if (digits === '') {
            setModal((prev) => (prev ? { ...prev, qty: 1 } : prev));
            return;
        }
        const parsed = Math.max(1, parseInt(digits, 10) || 1);
        setModal((prev) => (prev ? { ...prev, qty: parsed } : prev));
    };

    const handleQtyBlur = () => {
        if (!qtyInput || parseInt(qtyInput, 10) < 1) {
            applyQty(1);
        } else {
            setQtyInput(String(qty));
        }
    };

    const handleClose = () => {
        setModal(null);
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        onAddToCart?.(menu, qty);
    };

    const renderStockBadge = () => {
        if (!stockInfo.known) {
            if (menu?.bahans?.length > 0) {
                return (
                    <span className="inline-flex items-center rounded-full border border-[#e6dbce] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#6b5c52]">
                        {menu.bahans.length} bahan
                    </span>
                );
            }
            return null;
        }

        if (!stockInfo.available) {
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-[#991b1b]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
                    Stok kurang
                </span>
            );
        }

        if (stockInfo.maxPorsi <= 5) {
            return (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#f59e0b]" />
                    Sisa ~{stockInfo.maxPorsi} porsi
                </span>
            );
        }

        return (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#166534] tabular-nums">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
                Siap (~{stockInfo.maxPorsi} porsi)
            </span>
        );
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="kasir-modal-title"
            onClick={handleClose}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[3px] sm:items-center sm:p-4"
        >
            <form
                onSubmit={handleFormSubmit}
                onClick={(e) => e.stopPropagation()}
                className="animate-fade-up flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#e3dbd0] bg-white shadow-2xl sm:max-w-md sm:rounded-3xl"
            >
                {/* Handle geser (khusus mobile bottom sheet) */}
                <div className="hero-bg-pattern flex shrink-0 justify-center pt-2.5 pb-1 sm:hidden">
                    <span className="h-1.5 w-11 rounded-full bg-[#c9bdb0]" />
                </div>

                {/* Header Menu */}
                <div className="hero-bg-pattern flex shrink-0 items-start gap-3.5 border-b border-[#ece6df] px-5 pt-3 pb-4 sm:px-6 sm:pt-5">
                    {showImage ? (
                        <img
                            src={imgUrl}
                            alt={menu.nama}
                            onError={() => setFailedUrl(imgUrl)}
                            className="h-16 w-16 shrink-0 rounded-2xl border border-[#dfd5c9] object-cover shadow-xs"
                        />
                    ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#dfd5c9] bg-white text-[#8c6244] shadow-xs">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.9"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className="h-7 w-7"
                            >
                                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                                <path d="M6 2v3" />
                                <path d="M10 2v3" />
                                <path d="M14 2v3" />
                            </svg>
                        </div>
                    )}

                    <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d97706]">
                            Tambah ke Keranjang
                        </p>
                        <h3
                            id="kasir-modal-title"
                            className="font-cafe mt-0.5 line-clamp-2 text-lg font-bold leading-snug text-[#4a2511] sm:text-xl"
                        >
                            {menu.nama}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-baseline gap-1.5 tabular-nums">
                            <span className="text-sm font-extrabold text-[#4a2511] sm:text-base">
                                {formatRp(harga)}
                            </span>
                            <span className="text-[11px] font-medium text-[#8c7b70]">/ porsi</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Tutup"
                        className="flex h-9 w-9 shrink-0 select-none touch-manipulation items-center justify-center rounded-xl border border-[#d9cfc5] bg-white/90 text-[#5c4b40] transition hover:bg-white hover:text-[#4a2511] active:scale-95"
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

                {/* Body */}
                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                    {menu.deskripsi && (
                        <p className="text-xs leading-relaxed text-[#6b5c52]">{menu.deskripsi}</p>
                    )}

                    {/* Info jika menu ini sudah masuk keranjang */}
                    {cartQty > 0 && (
                        <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#f5a623]/40 bg-[#fffbeb] px-3.5 py-2.5 text-xs">
                            <span className="font-semibold text-[#92400e] tabular-nums">
                                Sudah ada <b>{cartQty.toLocaleString('id-ID')}×</b> di keranjang
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setModal(null);
                                    onOpenCart?.();
                                }}
                                className="shrink-0 font-bold text-[#4a2511] underline underline-offset-2 hover:text-[#d97706]"
                            >
                                Lihat Keranjang
                            </button>
                        </div>
                    )}

                    {/* Kontrol Jumlah */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <label
                                htmlFor="kasir-qty-input"
                                className="text-xs font-bold uppercase tracking-wider text-[#7a685b]"
                            >
                                Jumlah yang Ditambahkan
                            </label>
                            {renderStockBadge()}
                        </div>

                        {/* Kapsul Stepper − | Input | + */}
                        <div className="flex items-center gap-2 rounded-2xl border border-[#e6dbce] bg-[#faf7f2] p-2">
                            <button
                                type="button"
                                disabled={qty <= 1}
                                onClick={() => applyQty(qty - 1)}
                                aria-label="Kurangi jumlah"
                                className="flex h-12 w-12 shrink-0 select-none touch-manipulation items-center justify-center rounded-xl border border-[#dfd5c9] bg-white text-[#4a2511] shadow-2xs transition hover:border-[#4a2511]/40 hover:bg-[#fcfaf7] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                    className="h-5 w-5"
                                >
                                    <path d="M5 12h14" />
                                </svg>
                            </button>

                            <input
                                id="kasir-qty-input"
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={qtyInput}
                                onChange={handleQtyTyping}
                                onBlur={handleQtyBlur}
                                aria-label="Jumlah porsi"
                                className="min-h-[48px] min-w-0 flex-1 rounded-xl bg-transparent text-center text-2xl font-extrabold text-[#2b1810] tabular-nums transition focus:bg-white focus:ring-2 focus:ring-[#4a2511]/15 focus:outline-none"
                            />

                            <button
                                type="button"
                                onClick={() => applyQty(qty + 1)}
                                aria-label="Tambah jumlah"
                                className="flex h-12 w-12 shrink-0 select-none touch-manipulation items-center justify-center rounded-xl bg-[#4a2511] text-white shadow-sm transition hover:bg-[#34180a] active:scale-95"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                    className="h-5 w-5"
                                >
                                    <path d="M5 12h14" />
                                    <path d="M12 5v14" />
                                </svg>
                            </button>
                        </div>

                        {/* Pilih Cepat */}
                        <div className="grid grid-cols-4 gap-2">
                            {QUICK_QTYS.map((preset) => {
                                const isActive = qty === preset && qtyInput !== '';
                                return (
                                    <button
                                        key={preset}
                                        type="button"
                                        onClick={() => applyQty(preset)}
                                        className={`min-h-[42px] select-none touch-manipulation rounded-xl border text-xs font-bold tabular-nums transition active:scale-95 ${
                                            isActive
                                                ? 'border-[#4a2511] bg-[#4a2511] text-white shadow-xs'
                                                : 'border-[#dfd5c9] bg-white text-[#4a2511] hover:border-[#4a2511]/40 hover:bg-[#faf7f2]'
                                        }`}
                                    >
                                        {preset}×
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Ringkasan Subtotal Item Ini */}
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e8dfd5] bg-[#faf7f2] px-4 py-3.5">
                        <div className="min-w-0">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#8c7b70]">
                                Subtotal Menu Ini
                            </div>
                            <div className="mt-0.5 truncate text-xs font-medium text-[#6b5c52] tabular-nums">
                                {qty.toLocaleString('id-ID')} × {formatRp(harga)}
                            </div>
                        </div>
                        <div className="shrink-0 text-right text-xl font-extrabold text-[#4a2511] tabular-nums sm:text-2xl">
                            {formatRp(total)}
                        </div>
                    </div>
                </div>

                {/* Footer Aksi */}
                <div className="grid shrink-0 grid-cols-[1fr_1.55fr] gap-2.5 border-t border-[#f0e8dc] bg-[#fcfbf9] px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="min-h-[48px] select-none touch-manipulation rounded-xl border border-[#d4cbc2] bg-white px-4 text-sm font-bold text-[#4a2511] transition hover:bg-[#faf7f2] active:scale-[0.98]"
                    >
                        Batal
                    </button>

                    <button
                        type="submit"
                        className="btn-cafe flex min-h-[48px] select-none touch-manipulation items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0"
                        >
                            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                            <path d="M3 6h18" />
                            <path d="M16 10a4 4 0 0 1-8 0" />
                        </svg>
                        <span>+ Ke Pesanan</span>
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function KasirModal({
    modal,
    setModal,
    onAddToCart,
    cartQty = 0,
    onOpenCart,
}) {
    if (!modal?.menu) return null;

    return (
        <KasirModalContent
            key={modal.menu.id}
            modal={modal}
            setModal={setModal}
            onAddToCart={onAddToCart}
            cartQty={cartQty}
            onOpenCart={onOpenCart}
        />
    );
}