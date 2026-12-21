const csrf = () => document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

export function syncCsrfMeta(token) {
    if (!token) return;
    let meta = document.querySelector('meta[name="csrf-token"]');
    if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'csrf-token');
        document.head.appendChild(meta);
    }
    meta.setAttribute('content', token);
}

export async function api(url, options = {}) {
    const { headers: customHeaders = {}, ...restOptions } = options;
    const isFormData = typeof FormData !== 'undefined' && restOptions.body instanceof FormData;

    const headers = {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        'X-CSRF-TOKEN': csrf(),
        Accept: 'application/json',
        ...customHeaders,
    };

    const res = await fetch(url, {
        credentials: 'same-origin',
        ...restOptions,
        headers,
    });

    const data = await res.json().catch(() => ({}));
    if (data?.csrf_token) {
        syncCsrfMeta(data.csrf_token);
    }

    return { ok: res.ok, status: res.status, data };
}
