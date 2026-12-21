import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import Toast from './components/Toast';
import KasirModal from './components/KasirModal';
import KeranjangModal from './components/KeranjangModal';
import BahanModal from './components/BahanModal';
import MenuModal from './components/MenuModal';
import ConfirmModal from './components/ConfirmModal';
import LoginModal from './components/LoginModal';
import PesananHariIniModal from './components/PesananHariIniModal';
import KasirPage from './pages/KasirPage';
import MenuPage from './pages/MenuPage';
import TentangPage from './pages/TentangPage';
import AdminPage from './pages/AdminPage';
import { api } from './lib/api';
import { formatRp, todayStr } from './lib/format';

const CART_STORAGE_KEY = 'cafe_pos_cart';

const loadInitialCart = () => {
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(
            (item) => item && item.menu_id !== undefined && Number(item.qty) >= 1 && item.snapshot
        );
    } catch {
        return [];
    }
};

const getCsrfHeaders = () => {
    const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    const headers = { Accept: 'application/json' };
    if (token) headers['X-CSRF-TOKEN'] = token;
    return headers;
};

const syncCsrfToken = (token) => {
    if (!token) return;
    let meta = document.querySelector('meta[name="csrf-token"]');
    if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'csrf-token');
        document.head.appendChild(meta);
    }
    meta.setAttribute('content', token);
};

const pathToMode = (pathname) => {
    const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
    if (clean === '/menu') return 'menu';
    if (clean === '/tentang') return 'tentang';
    if (clean === '/admin') return 'admin';
    return 'kasir';
};

const modeToPath = (mode) => {
    if (mode === 'menu') return '/menu';
    if (mode === 'tentang') return '/tentang';
    if (mode === 'admin') return '/admin';
    return '/';
};

export default function MainApp() {
    const [mode, setModeState] = useState(() => pathToMode(window.location.pathname));
    const [isAdmin, setIsAdmin] = useState(false);
    const [adminUser, setAdminUser] = useState(null);
    const [authChecked, setAuthChecked] = useState(false);
    const [loginModalOpen, setLoginModalOpen] = useState(false);
    const [tab, setTab] = useState('menu');

    const [menus, setMenus] = useState([]);
    const [menusLoaded, setMenusLoaded] = useState(false);
    const [bahans, setBahans] = useState([]);
    const [tampilan, setTampilan] = useState(null);
    const [reportDate, setReportDate] = useState(todayStr());
    const [laporan, setLaporan] = useState(null);

    const [cart, setCart] = useState(() => loadInitialCart());
    const [cartErrors, setCartErrors] = useState({});
    const [cartModalOpen, setCartModalOpen] = useState(false);
    const [loadingCheckout, setLoadingCheckout] = useState(false);

    const [pesananHariIni, setPesananHariIni] = useState(null);
    const [pesananTanggal, setPesananTanggal] = useState(todayStr());
    const [loadingPesanan, setLoadingPesanan] = useState(false);
    const [pesananError, setPesananError] = useState('');
    const [pesananModalOpen, setPesananModalOpen] = useState(false);

    const [toast, setToast] = useState(null);
    const [kasirModal, setKasirModal] = useState(null);
    const [bahanModal, setBahanModal] = useState(null);
    const [savingBahan, setSavingBahan] = useState(false);
    const [menuModal, setMenuModal] = useState(null);
    const [savingMenu, setSavingMenu] = useState(false);
    const [confirmModal, setConfirmModal] = useState(null);
    const [loadingDelete, setLoadingDelete] = useState(false);

    useEffect(() => {
        try {
            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
        } catch {
            // Abaikan jika storage penuh / dibatasi browser
        }
    }, [cart]);

    const cartItems = useMemo(() => {
        return cart.map((entry) => {
            const live = menus.find((m) => String(m.id) === String(entry.menu_id));
            const base = live || entry.snapshot || {};
            const errInfo = cartErrors[entry.menu_id] || null;
            return {
                menu_id: entry.menu_id,
                nama: base.nama || 'Menu',
                harga: Number(base.harga) || 0,
                gambar: base.gambar || null,
                qty: Math.max(1, parseInt(entry.qty, 10) || 1),
                unavailable: menusLoaded && !live,
                error: errInfo?.message || null,
                needConfirm: Boolean(errInfo?.needConfirm),
            };
        });
    }, [cart, menus, menusLoaded, cartErrors]);

    const cartMap = useMemo(() => {
        const map = {};
        cart.forEach((entry) => {
            map[entry.menu_id] = Math.max(1, parseInt(entry.qty, 10) || 1);
        });
        return map;
    }, [cart]);

    const cartTotalQty = useMemo(
        () => cartItems.reduce((sum, item) => sum + item.qty, 0),
        [cartItems]
    );

    const cartTotalHarga = useMemo(
        () => cartItems.reduce((sum, item) => sum + item.harga * item.qty, 0),
        [cartItems]
    );

    const navigateMode = useCallback((nextMode, options = {}) => {
        if (options.tab) {
            setTab(options.tab);
        }
        setModeState(nextMode);

        const targetPath = modeToPath(nextMode);
        if (window.location.pathname !== targetPath) {
            window.history.pushState({}, '', targetPath);
        }

        if (options.scrollTo) {
            setTimeout(() => {
                document.querySelector(options.scrollTo)?.scrollIntoView({ behavior: 'smooth' });
            }, 80);
        } else {
            try {
                window.scrollTo({ top: 0, behavior: 'instant' });
            } catch {
                window.scrollTo(0, 0);
            }
        }
    }, []);

    useEffect(() => {
        const handlePopState = () => {
            setModeState(pathToMode(window.location.pathname));
            try {
                window.scrollTo({ top: 0, behavior: 'instant' });
            } catch {
                window.scrollTo(0, 0);
            }
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3200);
    };

    const handleUnauthorized = (msg = 'Sesi habis, silakan login terlebih dahulu.') => {
        setIsAdmin(false);
        setAdminUser(null);
        setBahans([]);
        setLaporan(null);
        setPesananHariIni(null);
        setPesananModalOpen(false);
        setTab('menu');
        showToast(msg, 'error');
        setLoginModalOpen(true);
    };

    const loadMenus = async () => {
        try {
            const res = await api('/api/menus');
            if (res.ok && Array.isArray(res.data)) {
                setMenus(res.data);
                setMenusLoaded(true);
            }
        } catch {
            // Biarkan state sebelumnya bila koneksi terputus sementara
        }
    };

    const loadBahans = async () => {
        try {
            const res = await api('/api/bahans');
            if (res.ok && Array.isArray(res.data)) {
                setBahans(res.data);
            } else if (res.status === 401) {
                setBahans([]);
            }
        } catch {
            // Biarkan state sebelumnya bila koneksi terputus sementara
        }
    };

    const loadMaster = async (includeBahans = isAdmin) => {
        if (includeBahans) {
            await Promise.all([loadMenus(), loadBahans()]);
        } else {
            await loadMenus();
        }
    };

    const loadTampilan = async () => {
        try {
            const res = await api('/api/tampilan');
            if (res.ok && res.data) setTampilan(res.data);
        } catch {
            // Gunakan fallback default tampilan
        }
    };

    const loadLaporan = async (tgl = reportDate) => {
        setReportDate(tgl);
        try {
            const res = await api(`/api/laporan?tanggal=${encodeURIComponent(tgl)}`);
            if (res.ok) {
                setLaporan(res.data);
            } else if (res.status === 401) {
                handleUnauthorized();
            } else {
                showToast(res.data?.message || 'Gagal memuat laporan penjualan.', 'error');
            }
        } catch {
            showToast('Tidak dapat terhubung ke server saat memuat laporan.', 'error');
        }
    };

    const loadPesananHariIni = async (showAuthError = false) => {
        setLoadingPesanan(true);
        setPesananError('');
        try {
            const tgl = todayStr();
            const res = await api(`/api/laporan?tanggal=${tgl}`);
            if (res.ok && res.data) {
                setPesananHariIni(res.data);
                setPesananTanggal(tgl);
            } else if (res.status === 401) {
                setPesananHariIni(null);
                if (showAuthError) {
                    setPesananModalOpen(false);
                    handleUnauthorized();
                }
            } else {
                setPesananError(res.data?.message || 'Gagal memuat daftar pesanan hari ini.');
            }
        } catch {
            setPesananError('Tidak dapat terhubung ke server.');
        } finally {
            setLoadingPesanan(false);
        }
    };

    useEffect(() => {
        sessionStorage.removeItem('cafe_admin_auth');
        loadMenus();
        loadTampilan();

        const checkAuth = async () => {
            try {
                const res = await fetch('/api/auth/me', {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });
                const json = await res.json().catch(() => ({}));
                syncCsrfToken(json.csrf_token);
                if (res.ok && json.authenticated) {
                    setIsAdmin(true);
                    setAdminUser(json.user || null);
                    await Promise.all([loadBahans(), loadPesananHariIni(false)]);
                } else {
                    setIsAdmin(false);
                    setAdminUser(null);
                }
            } catch {
                setIsAdmin(false);
                setAdminUser(null);
            } finally {
                setAuthChecked(true);
            }
        };

        checkAuth();
    }, []);

    useEffect(() => {
        if (mode === 'admin' && isAdmin && tab === 'laporan') {
            loadLaporan(reportDate);
        }
    }, [mode, isAdmin, tab]);

    const handleLoginSuccess = async (data) => {
        syncCsrfToken(data?.csrf_token);
        setIsAdmin(true);
        setAdminUser(data?.user || null);
        setLoginModalOpen(false);
        await Promise.all([loadMaster(true), loadPesananHariIni(false)]);
        showToast(`Selamat datang, ${data?.user?.name || 'Admin'}!`);
        navigateMode('admin', { tab: 'menu' });
    };

    const handleProfileUpdated = (data) => {
        syncCsrfToken(data?.csrf_token);
        if (data?.user) {
            setAdminUser(data.user);
        }
    };

    const handleLogout = async () => {
        try {
            const res = await fetch('/api/logout', {
                method: 'POST',
                headers: getCsrfHeaders(),
                credentials: 'same-origin',
            });
            const json = await res.json().catch(() => ({}));
            syncCsrfToken(json.csrf_token);
        } catch {
            // Abaikan error jaringan saat logout lokal
        }
        sessionStorage.removeItem('cafe_admin_auth');
        setIsAdmin(false);
        setAdminUser(null);
        setBahans([]);
        setLaporan(null);
        setPesananHariIni(null);
        setPesananModalOpen(false);
        setTab('menu');
        navigateMode('kasir');
        showToast('Berhasil keluar dari Admin');
    };

    const openPesananModal = () => {
        setPesananModalOpen(true);
        loadPesananHariIni(true);
    };

    const handleOpenLaporanHariIni = () => {
        const today = todayStr();
        setPesananModalOpen(false);
        setReportDate(today);
        navigateMode('admin', { tab: 'laporan' });
        loadLaporan(today);
    };

    // === KERANJANG PESANAN ===
    const handleAddToCart = (menu, qtyToAdd = 1) => {
        if (!menu?.id) return;
        const addCount = Math.max(1, parseInt(qtyToAdd, 10) || 1);

        setCart((prev) => {
            const idx = prev.findIndex((item) => String(item.menu_id) === String(menu.id));
            const snapshot = {
                id: menu.id,
                nama: menu.nama,
                harga: Number(menu.harga) || 0,
                gambar: menu.gambar || null,
            };

            if (idx >= 0) {
                const updated = [...prev];
                const nextQty = Math.min(9999, (parseInt(updated[idx].qty, 10) || 1) + addCount);
                updated[idx] = { ...updated[idx], qty: nextQty, snapshot };
                return updated;
            }
            return [...prev, { menu_id: menu.id, qty: Math.min(9999, addCount), snapshot }];
        });

        setCartErrors((prev) => {
            if (!prev[menu.id]) return prev;
            const next = { ...prev };
            delete next[menu.id];
            return next;
        });

        setKasirModal(null);
        showToast(`+${addCount} ${menu.nama} masuk ke keranjang`);
    };

    const handleUpdateCartQty = (menuId, nextQty) => {
        const clamped = Math.max(1, Math.min(9999, parseInt(nextQty, 10) || 1));
        setCart((prev) =>
            prev.map((item) =>
                String(item.menu_id) === String(menuId) ? { ...item, qty: clamped } : item
            )
        );
        setCartErrors((prev) => {
            if (!prev[menuId]) return prev;
            const next = { ...prev };
            delete next[menuId];
            return next;
        });
    };

    const handleRemoveCartItem = (menuId) => {
        setCart((prev) => prev.filter((item) => String(item.menu_id) !== String(menuId)));
        setCartErrors((prev) => {
            if (!prev[menuId]) return prev;
            const next = { ...prev };
            delete next[menuId];
            return next;
        });
    };

    const handleClearCart = () => {
        setCart([]);
        setCartErrors({});
    };

    const handleAddMoreFromCart = () => {
        setCartModalOpen(false);
        if (mode !== 'kasir' && mode !== 'menu') {
            navigateMode('menu');
        }
    };

    const handleCheckoutCart = async (allowForce = false) => {
        if (cartItems.length === 0 || loadingCheckout) return;
        setLoadingCheckout(true);

        const succeededIds = [];
        const nextErrors = {};
        let totalUntung = 0;
        let totalQtyOk = 0;
        let totalBelanjaOk = 0;
        let rateLimited = false;

        try {
            for (const item of cartItems) {
                if (item.unavailable) {
                    nextErrors[item.menu_id] = {
                        message: 'Menu sudah tidak tersedia.',
                        needConfirm: false,
                    };
                    continue;
                }

                const shouldForce = Boolean(isAdmin && allowForce && item.needConfirm);

                try {
                    const res = await api('/api/jual', {
                        method: 'POST',
                        body: JSON.stringify({
                            menu_id: item.menu_id,
                            qty: item.qty,
                            force: shouldForce,
                        }),
                    });

                    if (res.status === 429) {
                        nextErrors[item.menu_id] = {
                            message: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.',
                            needConfirm: false,
                        };
                        rateLimited = true;
                        break;
                    }

                    if (res.status === 409 && res.data?.need_confirm) {
                        nextErrors[item.menu_id] = {
                            message: isAdmin
                                ? res.data.message || 'Stok bahan kurang.'
                                : 'Stok bahan untuk menu ini sedang kurang atau habis. Kurangi jumlah atau hapus item ini.',
                            needConfirm: isAdmin,
                        };
                        continue;
                    }

                    if (res.ok) {
                        succeededIds.push(String(item.menu_id));
                        totalQtyOk += item.qty;
                        totalBelanjaOk += item.harga * item.qty;
                        totalUntung += Number(res.data?.untung) || 0;
                    } else {
                        nextErrors[item.menu_id] = {
                            message: res.data?.message || 'Gagal memproses menu ini.',
                            needConfirm: false,
                        };
                    }
                } catch {
                    nextErrors[item.menu_id] = {
                        message: 'Terjadi kesalahan jaringan saat memproses item ini.',
                        needConfirm: false,
                    };
                }
            }

            if (succeededIds.length > 0) {
                setCart((prev) => prev.filter((entry) => !succeededIds.includes(String(entry.menu_id))));
                if (isAdmin) {
                    await Promise.all([loadMaster(true), loadPesananHariIni(false)]);
                } else {
                    await loadMenus();
                }
            }

            setCartErrors(nextErrors);

            const failedCount = Object.keys(nextErrors).length;
            if (succeededIds.length > 0 && failedCount === 0 && !rateLimited) {
                setCartModalOpen(false);
                if (isAdmin) {
                    showToast(
                        `Berhasil proses ${succeededIds.length} menu (${totalQtyOk} item) — Untung ${formatRp(totalUntung)}`
                    );
                } else {
                    showToast(
                        `Pesanan ${succeededIds.length} menu (${totalQtyOk} item) berhasil — ${formatRp(totalBelanjaOk)}`
                    );
                }
            } else if (succeededIds.length > 0) {
                showToast(
                    `${succeededIds.length} menu berhasil, ${failedCount} menu perlu dicek di keranjang.`,
                    'error'
                );
            } else if (rateLimited) {
                showToast('Terlalu banyak pesanan dalam waktu singkat. Coba sebentar lagi.', 'error');
            } else {
                showToast('Periksa catatan pada item di keranjang sebelum melanjutkan.', 'error');
            }
        } finally {
            setLoadingCheckout(false);
        }
    };

    const openTambahBahan = () => {
        setBahanModal({
            nama: '',
            stok: '',
            satuan: 'gram',
            harga_per_satuan: '',
            gambar: '',
            gambarFile: null,
            hapusGambar: false,
        });
    };

    const openEditBahan = (b) => {
        setBahanModal({
            ...b,
            gambar: b.gambar || '',
            gambarFile: null,
            hapusGambar: false,
        });
    };

    const saveBahan = async (e) => {
        e.preventDefault();
        if (savingBahan) return;
        setSavingBahan(true);

        try {
            const payload = {
                nama: bahanModal.nama,
                stok: parseFloat(bahanModal.stok) || 0,
                satuan: bahanModal.satuan,
                harga_per_satuan: parseFloat(bahanModal.harga_per_satuan) || 0,
            };
            const res = bahanModal.id
                ? await api(`/api/bahans/${bahanModal.id}`, { method: 'PUT', body: JSON.stringify(payload) })
                : await api('/api/bahans', { method: 'POST', body: JSON.stringify(payload) });

            if (res.status === 401) {
                setBahanModal(null);
                handleUnauthorized();
                return;
            }

            if (!res.ok) {
                const firstErr = res.data?.errors ? Object.values(res.data.errors)[0]?.[0] : null;
                showToast(firstErr || res.data?.message || 'Gagal menyimpan bahan', 'error');
                return;
            }

            const needMedia = Boolean(bahanModal.gambarFile || bahanModal.hapusGambar);
            const savedBahanId = bahanModal.id ?? res.data?.id ?? res.data?.bahan?.id ?? res.data?.data?.id;

            if (needMedia) {
                if (!savedBahanId) {
                    showToast('Bahan tersimpan, tapi foto belum terunggah. Klik Edit pada bahan tersebut.', 'error');
                    setBahanModal(null);
                    loadMaster(true);
                    return;
                }

                const fd = new FormData();
                if (bahanModal.gambarFile) {
                    fd.append('gambar', bahanModal.gambarFile);
                } else if (bahanModal.hapusGambar) {
                    fd.append('hapus_gambar', '1');
                }

                try {
                    const mediaRes = await fetch(`/api/bahans/${savedBahanId}/media`, {
                        method: 'POST',
                        headers: getCsrfHeaders(),
                        body: fd,
                        credentials: 'same-origin',
                    });
                    if (mediaRes.status === 401) {
                        setBahanModal(null);
                        handleUnauthorized();
                        return;
                    }
                    if (!mediaRes.ok) {
                        const errJson = await mediaRes.json().catch(() => ({}));
                        const firstErr = errJson.errors ? Object.values(errJson.errors)[0]?.[0] : null;
                        showToast(firstErr || errJson.message || 'Bahan tersimpan, tapi upload foto gagal', 'error');
                        setBahanModal(null);
                        loadMaster(true);
                        return;
                    }
                } catch {
                    showToast('Bahan tersimpan, tapi upload foto gagal (jaringan)', 'error');
                    setBahanModal(null);
                    loadMaster(true);
                    return;
                }
            }

            showToast(bahanModal.id ? 'Bahan diperbarui' : 'Bahan ditambahkan');
            setBahanModal(null);
            loadMaster(true);
        } catch {
            showToast('Terjadi kesalahan jaringan saat menyimpan bahan.', 'error');
        } finally {
            setSavingBahan(false);
        }
    };

    const hapusBahan = (b) => {
        const stokLabel = (Number(b.stok) || 0).toLocaleString('id-ID');
        setConfirmModal({
            type: 'bahan',
            item: b,
            title: 'Hapus Bahan?',
            message: 'Data bahan berikut akan dihapus permanen dari daftar stok.',
            detail: 'Pastikan bahan ini tidak sedang dibutuhkan oleh resep menu yang aktif.',
            itemName: b.nama,
            meta: `Sisa stok: ${stokLabel} ${b.satuan || ''}`.trim(),
            imageUrl: b.gambar ? `/storage/${String(b.gambar).replace(/^\/+/, '')}` : null,
            confirmLabel: 'Ya, Hapus',
            error: null,
        });
    };

    const openTambahMenu = () => {
        if (bahans.length === 0) {
            showToast('Tambah bahan dulu di tab Bahan!', 'error');
            return;
        }
        setMenuModal({
            nama: '',
            harga: '',
            deskripsi: '',
            initialDeskripsi: '',
            gambar: '',
            gambarFile: null,
            hapusGambar: false,
            resep: [],
        });
    };

    const openEditMenu = (m) => {
        setMenuModal({
            id: m.id,
            nama: m.nama,
            harga: m.harga,
            deskripsi: m.deskripsi || '',
            initialDeskripsi: m.deskripsi || '',
            gambar: m.gambar || '',
            gambarFile: null,
            hapusGambar: false,
            resep: (m.bahans || []).map((b) => ({ bahan_id: b.id, qty: b.pivot.qty })),
        });
    };

    const saveMenu = async (e) => {
        e.preventDefault();
        if (savingMenu) return;
        setSavingMenu(true);

        try {
            const payload = {
                nama: menuModal.nama,
                harga: parseFloat(menuModal.harga) || 0,
                resep: menuModal.resep
                    .map((r) => ({ bahan_id: r.bahan_id, qty: parseFloat(r.qty) || 0 }))
                    .filter((r) => r.qty > 0),
            };
            const res = menuModal.id
                ? await api(`/api/menus/${menuModal.id}`, { method: 'PUT', body: JSON.stringify(payload) })
                : await api('/api/menus', { method: 'POST', body: JSON.stringify(payload) });

            if (res.status === 401) {
                setMenuModal(null);
                handleUnauthorized();
                return;
            }

            if (!res.ok) {
                const firstErr = res.data?.errors ? Object.values(res.data.errors)[0]?.[0] : null;
                showToast(firstErr || res.data?.message || 'Gagal menyimpan menu', 'error');
                return;
            }

            const needMedia = Boolean(
                menuModal.gambarFile ||
                    menuModal.hapusGambar ||
                    (menuModal.deskripsi || '') !== (menuModal.initialDeskripsi || '')
            );
            const savedMenuId = menuModal.id ?? res.data?.id ?? res.data?.menu?.id ?? res.data?.data?.id;

            if (needMedia) {
                if (!savedMenuId) {
                    showToast('Menu tersimpan, tapi foto/deskripsi belum terunggah. Klik Edit pada menu tersebut.', 'error');
                    setMenuModal(null);
                    loadMaster(true);
                    return;
                }
                const fd = new FormData();
                fd.append('deskripsi', menuModal.deskripsi || '');
                if (menuModal.gambarFile) {
                    fd.append('gambar', menuModal.gambarFile);
                } else if (menuModal.hapusGambar) {
                    fd.append('hapus_gambar', '1');
                }

                try {
                    const mediaRes = await fetch(`/api/menus/${savedMenuId}/media`, {
                        method: 'POST',
                        headers: getCsrfHeaders(),
                        body: fd,
                        credentials: 'same-origin',
                    });
                    if (mediaRes.status === 401) {
                        setMenuModal(null);
                        handleUnauthorized();
                        return;
                    }
                    if (!mediaRes.ok) {
                        const errJson = await mediaRes.json().catch(() => ({}));
                        const firstErr = errJson.errors ? Object.values(errJson.errors)[0]?.[0] : null;
                        showToast(firstErr || errJson.message || 'Menu tersimpan, tapi upload foto gagal', 'error');
                        setMenuModal(null);
                        loadMaster(true);
                        return;
                    }
                } catch {
                    showToast('Menu tersimpan, tapi upload foto gagal (jaringan)', 'error');
                    setMenuModal(null);
                    loadMaster(true);
                    return;
                }
            }

            showToast(menuModal.id ? 'Menu diperbarui' : 'Menu ditambahkan');
            setMenuModal(null);
            loadMaster(true);
        } catch {
            showToast('Terjadi kesalahan jaringan saat menyimpan menu.', 'error');
        } finally {
            setSavingMenu(false);
        }
    };

    const hapusMenu = (m) => {
        setConfirmModal({
            type: 'menu',
            item: m,
            title: 'Hapus Menu?',
            message: 'Menu ini akan dihapus permanen dari kasir dan daftar menu.',
            detail: m.gambar
                ? 'Foto dan komposisi resep menu ini tidak akan ditampilkan lagi.'
                : 'Komposisi resep yang terhubung pada menu ini juga akan dihapus.',
            itemName: m.nama,
            meta: `${formatRp(m.harga)} • ${m.bahans?.length || 0} bahan`,
            imageUrl: m.gambar ? `/storage/${String(m.gambar).replace(/^\/+/, '')}` : null,
            confirmLabel: 'Ya, Hapus',
            error: null,
        });
    };

    const closeConfirmModal = () => {
        if (loadingDelete) return;
        setConfirmModal(null);
    };

    const executeDelete = async () => {
        if (!confirmModal?.item || loadingDelete) return;
        setLoadingDelete(true);
        setConfirmModal((prev) => (prev ? { ...prev, error: null } : null));

        const isMenu = confirmModal.type === 'menu';
        const endpoint = isMenu
            ? `/api/menus/${confirmModal.item.id}`
            : `/api/bahans/${confirmModal.item.id}`;

        try {
            const res = await api(endpoint, { method: 'DELETE' });
            if (res.status === 401) {
                setConfirmModal(null);
                handleUnauthorized();
                return;
            }
            if (res.ok) {
                showToast(
                    isMenu
                        ? `Menu "${confirmModal.item.nama}" dihapus`
                        : `Bahan "${confirmModal.item.nama}" dihapus`
                );
                setConfirmModal(null);
                loadMaster(true);
            } else {
                const errMsg = res.data?.message || (isMenu ? 'Gagal menghapus menu.' : 'Gagal menghapus bahan.');
                setConfirmModal((prev) => (prev ? { ...prev, error: errMsg } : null));
                showToast(errMsg, 'error');
            }
        } catch {
            const errMsg = 'Terjadi kesalahan jaringan saat menghapus data.';
            setConfirmModal((prev) => (prev ? { ...prev, error: errMsg } : null));
            showToast(errMsg, 'error');
        } finally {
            setLoadingDelete(false);
        }
    };

    const handleSelectMenu = (m) => {
        setKasirModal({ menu: m, qty: 1 });
    };

    const pesananHariIniQty = Number(pesananHariIni?.summary?.total_qty) || 0;
    const showCartBar = mode !== 'admin' && cartTotalQty > 0;
    const showPesananBtn = isAdmin && (mode === 'kasir' || mode === 'menu');

    const footerBottomPadding =
        showCartBar && showPesananBtn
            ? 'pb-[calc(10rem+env(safe-area-inset-bottom))]'
            : showCartBar || showPesananBtn
              ? 'pb-[calc(6rem+env(safe-area-inset-bottom))]'
              : 'pb-[max(1.75rem,env(safe-area-inset-bottom))]';

    return (
            <div
                className={`flex min-h-screen w-full flex-col overflow-x-hidden bg-[#f8f5f0] text-[#2b1810] ${
                    mode === 'admin' ? 'pb-28 md:pb-16' : ''
                }`}
            >
            <Toast toast={toast} />
            <Header
                mode={mode}
                setMode={navigateMode}
                isAdmin={isAdmin}
                adminUser={adminUser}
                cartCount={cartTotalQty}
                onOpenCart={() => setCartModalOpen(true)}
                onOpenLogin={() => setLoginModalOpen(true)}
                tampilan={tampilan}
            />

            <main className="w-full flex-1">
                {mode === 'kasir' && (
                    <KasirPage
                        menus={menus}
                        tampilan={tampilan}
                        onSelectMenu={handleSelectMenu}
                        onAddToCart={handleAddToCart}
                        cartMap={cartMap}
                        onNavigate={navigateMode}
                        isAdmin={isAdmin}
                    />
                )}

                {mode === 'menu' && (
                    <MenuPage
                        menus={menus}
                        tampilan={tampilan}
                        onSelectMenu={handleSelectMenu}
                        onAddToCart={handleAddToCart}
                        cartMap={cartMap}
                        onNavigate={navigateMode}
                        isAdmin={isAdmin}
                    />
                )}

                {mode === 'tentang' && (
                    <TentangPage
                        menus={menus}
                        bahans={bahans}
                        tampilan={tampilan}
                        onNavigate={navigateMode}
                        isAdmin={isAdmin}
                    />
                )}

                {mode === 'admin' && (
                    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10">
                        <AdminPage
                            isAdmin={isAdmin}
                            adminUser={adminUser}
                            authChecked={authChecked}
                            onLoginSuccess={handleLoginSuccess}
                            onProfileUpdated={handleProfileUpdated}
                            onUnauthorized={handleUnauthorized}
                            onLogout={handleLogout}
                            tab={tab}
                            setTab={setTab}
                            menus={menus}
                            bahans={bahans}
                            reportDate={reportDate}
                            laporan={laporan}
                            tampilan={tampilan}
                            onTampilanSaved={setTampilan}
                            onLoadLaporan={loadLaporan}
                            onAddMenu={openTambahMenu}
                            onEditMenu={openEditMenu}
                            onDeleteMenu={hapusMenu}
                            onAddBahan={openTambahBahan}
                            onEditBahan={openEditBahan}
                            onDeleteBahan={hapusBahan}
                            showToast={showToast}
                        />
                    </div>
                )}
            </main>

            {mode !== 'admin' && (
                <div className="hidden md:block">
                    <Footer
                        tampilan={tampilan}
                        onNavigate={navigateMode}
                        isAdmin={isAdmin}
                        bottomPaddingClass={footerBottomPadding}
                    />
                </div>
            )}

            {showPesananBtn && (
                <button
                    type="button"
                    onClick={openPesananModal}
                    aria-label={`Pesanan Hari Ini (${pesananHariIniQty} item)`}
                    className={`fixed right-4 z-30 flex min-h-[46px] select-none touch-manipulation items-center gap-2 rounded-full border border-[#f5a623]/50 bg-[#4a2511] pr-3 pl-4 text-xs font-bold text-white shadow-xl transition-all hover:-translate-y-0.5 hover:bg-[#34180a] active:scale-95 sm:right-6 sm:text-sm ${
                        showCartBar ? 'bottom-24' : 'bottom-5 sm:bottom-6'
                    }`}
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4 shrink-0 text-[#f5a623] sm:h-5 sm:w-5"
                    >
                        <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                        <rect width="6" height="4" x="9" y="3" rx="1" />
                        <path d="M9 12h6" />
                        <path d="M9 16h4" />
                    </svg>
                    <span>Pesanan Hari Ini</span>
                    <span className="inline-flex min-w-[24px] items-center justify-center rounded-full bg-[#f5a623] px-1.5 py-0.5 text-[11px] font-extrabold text-[#2b1810] tabular-nums">
                        {pesananHariIniQty.toLocaleString('id-ID')}
                    </span>
                </button>
            )}

            {showCartBar && (
                <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
                    <button
                        type="button"
                        onClick={() => setCartModalOpen(true)}
                        className="animate-fade-up pointer-events-auto flex min-h-[58px] w-full max-w-lg select-none touch-manipulation items-center justify-between gap-3 rounded-2xl border border-[#f5a623]/55 bg-[#2b1810] px-4 py-2.5 text-left text-white shadow-2xl transition hover:bg-[#3a1d0d] active:scale-[0.99]"
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5a623] text-[#2b1810]">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                    className="h-5 w-5"
                                >
                                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                                    <path d="M3 6h18" />
                                    <path d="M16 10a4 4 0 0 1-8 0" />
                                </svg>
                                <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-[20px] items-center justify-center rounded-full border-2 border-[#2b1810] bg-white px-1 text-[10px] font-extrabold leading-tight text-[#2b1810] tabular-nums">
                                    {cartTotalQty > 99 ? '99+' : cartTotalQty}
                                </span>
                            </div>

                            <div className="min-w-0 leading-tight">
                                <div className="text-[11px] font-medium text-[#d4c7bc] tabular-nums">
                                    {cartItems.length} menu · {cartTotalQty.toLocaleString('id-ID')} item
                                </div>
                                <div className="truncate text-base font-extrabold text-white tabular-nums">
                                    {formatRp(cartTotalHarga)}
                                </div>
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#f5a623] px-3.5 py-2 text-xs font-extrabold text-[#2b1810]">
                            <span>Lihat Pesanan</span>
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                            >
                                <path d="M5 12h14" />
                                <path d="m12 5 7 7-7 7" />
                            </svg>
                        </div>
                    </button>
                </div>
            )}

            <LoginModal
                open={loginModalOpen}
                onClose={() => setLoginModalOpen(false)}
                onSuccess={handleLoginSuccess}
            />
            <PesananHariIniModal
                open={pesananModalOpen}
                tanggal={pesananTanggal}
                data={pesananHariIni}
                menus={menus}
                loading={loadingPesanan}
                error={pesananError}
                onClose={() => setPesananModalOpen(false)}
                onRefresh={() => loadPesananHariIni(true)}
                onOpenLaporan={handleOpenLaporanHariIni}
            />
            <KasirModal
                modal={kasirModal}
                setModal={setKasirModal}
                onAddToCart={handleAddToCart}
                cartQty={kasirModal?.menu ? Number(cartMap[kasirModal.menu.id]) || 0 : 0}
                onOpenCart={() => setCartModalOpen(true)}
            />
            <KeranjangModal
                open={cartModalOpen}
                items={cartItems}
                loading={loadingCheckout}
                isAdmin={isAdmin}
                onClose={() => setCartModalOpen(false)}
                onUpdateQty={handleUpdateCartQty}
                onRemoveItem={handleRemoveCartItem}
                onClearCart={handleClearCart}
                onAddMore={handleAddMoreFromCart}
                onCheckout={handleCheckoutCart}
            />
            <BahanModal
                modal={bahanModal}
                setModal={setBahanModal}
                onSubmit={saveBahan}
                saving={savingBahan}
            />
            <MenuModal
                modal={menuModal}
                setModal={setMenuModal}
                bahans={bahans}
                onSubmit={saveMenu}
                saving={savingMenu}
            />
            <ConfirmModal
                open={Boolean(confirmModal)}
                title={confirmModal?.title}
                message={confirmModal?.message}
                detail={confirmModal?.detail}
                itemName={confirmModal?.itemName}
                meta={confirmModal?.meta}
                imageUrl={confirmModal?.imageUrl}
                confirmLabel={confirmModal?.confirmLabel}
                loading={loadingDelete}
                error={confirmModal?.error}
                onCancel={closeConfirmModal}
                onConfirm={executeDelete}
            />
        </div>
    );
}