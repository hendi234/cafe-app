import React, { useEffect, useState } from 'react';

export default function ConfirmModal({
    open,
    title = 'Hapus Data?',
    message = 'Tindakan ini tidak dapat dibatalkan.',
    detail = null,
    itemName = null,
    meta = null,
    imageUrl = null,
    previewMode = 'row',
    confirmLabel = 'Ya, Hapus',
    cancelLabel = 'Batal',
    loading = false,
    error = null,
    onConfirm,
    onCancel,
}) {
    const [failedUrl, setFailedUrl] = useState(null);
    const showImage = Boolean(imageUrl && failedUrl !== imageUrl);

    useEffect(() => {
        if (!open) return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !loading) {
                onCancel?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, loading, onCancel]);

    if (!open) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={() => !loading && onCancel?.()}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[3px]"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="animate-fade-up w-full max-w-sm overflow-hidden rounded-3xl border border-[#ece6df] bg-white shadow-2xl"
            >
                <div className="p-6 text-center">
                    {/* Ikon Sampah */}
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-red-100 bg-red-50 text-[#991b1b]">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-7 w-7"
                        >
                            <path d="M3 6h18" />
                            <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                        </svg>
                    </div>

                    <h3
                        id="confirm-modal-title"
                        className="font-serif text-xl font-bold text-[#2b1810]"
                    >
                        {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#6b5c52]">{message}</p>

                    {/* Preview Item / Foto */}
                    {previewMode === 'banner' && showImage ? (
                        <div className="mt-4 overflow-hidden rounded-2xl border border-[#e8e2dc] bg-[#faf7f2]">
                            <img
                                src={imageUrl}
                                alt={itemName || 'Preview'}
                                onError={() => setFailedUrl(imageUrl)}
                                className="h-36 w-full object-cover"
                            />
                        </div>
                    ) : (itemName || showImage) && (
                        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#e8e2dc] bg-[#faf7f2] p-3 text-left">
                            {showImage && (
                                <img
                                    src={imageUrl}
                                    alt={itemName || 'Item'}
                                    onError={() => setFailedUrl(imageUrl)}
                                    className="h-12 w-12 shrink-0 rounded-xl border border-[#d4cbc2] object-cover"
                                />
                            )}
                            <div className="min-w-0 flex-1">
                                {itemName && (
                                    <div className="truncate text-sm font-bold text-[#2b1810]">
                                        {itemName}
                                    </div>
                                )}
                                {meta && (
                                    <div className="truncate text-xs font-medium text-[#8c7b70] tabular-nums">
                                        {meta}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Catatan Dampak */}
                    {detail && (
                        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 border border-amber-200/80">
                            {detail}
                        </p>
                    )}

                    {/* Pesan Error jika gagal hapus */}
                    {error && (
                        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#991b1b]">
                            {error}
                        </p>
                    )}
                </div>

                {/* Tombol Aksi */}
                <div className="grid grid-cols-2 gap-2.5 border-t border-[#f0e8dc] bg-[#fcfbf9] px-6 py-4">
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onCancel}
                        className="min-h-[46px] rounded-xl border border-[#d4cbc2] bg-white px-4 text-sm font-semibold text-[#4a2511] transition hover:bg-[#faf7f2] active:scale-[0.98] disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onConfirm}
                        className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#991b1b] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#7f1d1d] active:scale-[0.98] disabled:opacity-70"
                    >
                        {loading ? (
                            <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                                <span>Menghapus...</span>
                            </>
                        ) : (
                            confirmLabel
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}