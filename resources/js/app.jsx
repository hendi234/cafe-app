import './bootstrap';
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import MainApp from './MainApp';

const WA_EVENT_NAME = 'cafe:wa-order-ready';

function emitWhatsAppOrder(data) {
    if (!data || typeof data !== 'object' || !data.wa_url) {
        return;
    }

    window.dispatchEvent(
        new CustomEvent(WA_EVENT_NAME, {
            detail: {
                waUrl: data.wa_url,
                penjualan: data.penjualan || null,
            },
        })
    );
}

function attachAxiosInterceptor(axiosInstance) {
    if (!axiosInstance?.interceptors?.response || axiosInstance.__cafeWaPatched) {
        return;
    }
    axiosInstance.__cafeWaPatched = true;

    axiosInstance.interceptors.response.use(
        (response) => {
            const url = response?.config?.url || '';
            if (url.includes('/jual')) {
                emitWhatsAppOrder(response.data);
            }
            return response;
        },
        (error) => Promise.reject(error)
    );
}

// 1. Interceptor untuk window.fetch
if (typeof window !== 'undefined' && typeof window.fetch === 'function' && !window.__cafeWaFetchPatched) {
    const originalFetch = window.fetch.bind(window);
    window.__cafeWaFetchPatched = true;

    window.fetch = async (...args) => {
        const response = await originalFetch(...args);

        try {
            const input = args[0];
            const url = typeof input === 'string' ? input : input?.url || '';

            if (url.includes('/jual') && response.ok) {
                const clone = response.clone();
                const data = await clone.json().catch(() => null);
                emitWhatsAppOrder(data);
            }
        } catch {
            // Abaikan kegagalan parsing agar alur POS tetap normal
        }

        return response;
    };
}

// 2. Interceptor untuk axios (window.axios dari bootstrap.js + fallback dynamic import)
if (typeof window !== 'undefined') {
    if (window.axios) {
        attachAxiosInterceptor(window.axios);
    }

    import('axios')
        .then(({ default: axios }) => attachAxiosInterceptor(axios))
        .catch(() => {
            // Abaikan jika gagal dimuat
        });
}

function WhatsAppOrderToast() {
    const [orderWa, setOrderWa] = useState(null);

    useEffect(() => {
        const handleReady = (event) => {
            const detail = event?.detail;
            if (!detail?.waUrl) return;
            setOrderWa(detail);
        };

        window.addEventListener(WA_EVENT_NAME, handleReady);
        return () => window.removeEventListener(WA_EVENT_NAME, handleReady);
    }, []);

    if (!orderWa?.waUrl) {
        return null;
    }

    const itemLabel = orderWa.penjualan
        ? `${orderWa.penjualan.nama} x${orderWa.penjualan.qty}`
        : 'Pesanan baru siap dikirim';

    return (
        <div
            style={{
                position: 'fixed',
                right: '16px',
                bottom: '16px',
                zIndex: 9999,
                maxWidth: '360px',
                width: 'calc(100% - 32px)',
                backgroundColor: '#1b1b18',
                color: '#ffffff',
                borderRadius: '12px',
                padding: '14px 16px',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.28)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
            }}
            role="status"
            aria-live="polite"
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: '8px' }}>
                <div>
                    <div style={{ fontSize: '12px', opacity: 0.75 }}>Nota WhatsApp Siap</div>
                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{itemLabel}</div>
                </div>
                <button
                    type="button"
                    onClick={() => setOrderWa(null)}
                    aria-label="Tutup notifikasi WhatsApp"
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ffffff',
                        opacity: 0.75,
                        cursor: 'pointer',
                        fontSize: '16px',
                        lineHeight: 1,
                        padding: '2px 4px',
                    }}
                >
                    ×
                </button>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
                <a
                    href={orderWa.waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOrderWa(null)}
                    style={{
                        flex: 1,
                        textAlign: 'center',
                        textDecoration: 'none',
                        backgroundColor: '#25D366',
                        color: '#0f172a',
                        fontWeight: 700,
                        fontSize: '13px',
                        padding: '9px 12px',
                        borderRadius: '8px',
                    }}
                >
                    Kirim ke WhatsApp
                </a>
            </div>
        </div>
    );
}

createRoot(document.getElementById('root')).render(
    <>
        <MainApp />
        <WhatsAppOrderToast />
    </>
);