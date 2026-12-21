import React from 'react';

export default function Toast({ toast }) {
    if (!toast) return null;
    return (
        <div
            className={`fixed top-20 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg transition ${
                toast.type === 'error' ? 'bg-red-600' : 'bg-[#1a7f37]'
            }`}
        >
            {toast.type === 'error' ? '⚠️ ' : '✅ '}
            {toast.msg}
        </div>
    );
}