import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from './utils/supabaseClient';
import { formatRupiah } from './utils/formatters';
import { showToast } from './utils/toast';

// Views
import LoginView from './views/LoginView';
import DashboardView from './views/DashboardView';
import KontrakanView from './views/KontrakanView';
import PenyewaView from './views/PenyewaView';
import TransaksiView from './views/TransaksiView';
import BiayaView from './views/BiayaView'; 
import LaporanView from './views/LaporanView';
import PengaturanView from './views/PengaturanView'; 

// Layout Components
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';

// Modals & Notifications
import ProfileModal from './components/modals/ProfileModal';
import PanduanModal from './components/modals/PanduanModal';
import LogoutModal from './components/modals/LogoutModal';
import ToastContainer from './components/common/ToastContainer';
import { getStoredProfil, updateDocumentFavicon } from './components/BrandIcon';

const DEFAULT_USER = {
  id: 'USR-001',
  nama: 'Admin Buti',
  username: 'admin',
  email: 'admin@kontrakan.com',
  role: 'Super Admin',
  jabatan: 'Pengelola Utama',
  no_hp: '0812-3456-7890',
  avatarColor: 'emerald'
};

const AVATAR_GRADIENTS = {
  emerald: 'from-emerald-600 to-teal-500',
  blue: 'from-blue-600 to-cyan-500',
  indigo: 'from-indigo-600 to-purple-500',
  rose: 'from-rose-600 to-pink-500',
  amber: 'from-amber-600 to-orange-500',
  slate: 'from-slate-700 to-slate-900',
};

const INACTIVITY_MINUTES = 10;
const INACTIVITY_TIMEOUT_MS = INACTIVITY_MINUTES * 60 * 1000; // 10 menit
const ACTIVITY_STORAGE_KEY = 'kb_last_activity';
const ACTIVITY_WRITE_THROTTLE_MS = 15 * 1000;
const ACTIVE_TAB_STORAGE_KEY = 'kb_active_tab';
const PENGATURAN_TAB_STORAGE_KEY = 'kb_pengaturan_tab';

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    try {
      return sessionStorage.getItem(ACTIVE_TAB_STORAGE_KEY) || 'dashboard';
    } catch {
      return 'dashboard';
    }
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pengaturanTab, setPengaturanTab] = useState(() => {
    try {
      const saved = sessionStorage.getItem(PENGATURAN_TAB_STORAGE_KEY);
      return saved && saved !== 'pengguna' ? saved : 'profil';
    } catch {
      return 'profil';
    }
  });
  
  // Real-time Date & Clock State
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = currentDateTime.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const formattedTime = currentDateTime.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  // Auth & User State (pertahankan sesi saat refresh; keluar otomatis jika idle 10 menit)
  const [sessionNotice, setSessionNotice] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);

  const [session, setSession] = useState(null);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('kb_currentUser');
      return saved ? JSON.parse(saved) : DEFAULT_USER;
    } catch {
      return DEFAULT_USER;
    }
  });

  // Profil Usaha & Ikon Sistem
  const [brandProfil, setBrandProfil] = useState(() => getStoredProfil());
  const namaUsaha = brandProfil.nama || 'Kontrakan Buti';

  // Modal States
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPanduanModal, setShowPanduanModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Popover State
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  // Global filters
  const [globalFilterPenyewa, setGlobalFilterPenyewa] = useState('');
  const [globalFilterUnit, setGlobalFilterUnit] = useState('');
  const [globalFilterTrxUnit, setGlobalFilterTrxUnit] = useState('');
  const [globalFilterTrxStatus, setGlobalFilterTrxStatus] = useState('');

  // Refs untuk Click Outside
  const searchRef = useRef(null);
  const profileRef = useRef(null);

  // Load Profil Usaha & Sinkronisasi Ikon Sistem
  useEffect(() => {
    const initialProfil = getStoredProfil();
    setBrandProfil(initialProfil);
    updateDocumentFavicon(initialProfil);

    const handleProfilUpdated = (e) => {
      const updated = e.detail ? { ...getStoredProfil(), ...e.detail } : getStoredProfil();
      setBrandProfil(updated);
      updateDocumentFavicon(updated);
    };

    const handleStorageChange = (e) => {
      if (e.key === 'kb_profil') {
        const synced = getStoredProfil();
        setBrandProfil(synced);
        updateDocumentFavicon(synced);
      }
    };

    window.addEventListener('kb_profil_updated', handleProfilUpdated);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('kb_profil_updated', handleProfilUpdated);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Click Outside Listener
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchResults([]);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowProfileMenu(false);
        setSearchResults([]);
        setShowMobileSearch(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSaveCurrentUser = (updatedUser) => {
    setCurrentUser(updatedUser);
    localStorage.setItem('kb_currentUser', JSON.stringify(updatedUser));
    
    try {
      const savedUsers = localStorage.getItem('kb_users_list');
      if (savedUsers) {
        const list = JSON.parse(savedUsers);
        const updatedList = list.map(u => u.id === updatedUser.id ? { ...u, ...updatedUser } : u);
        localStorage.setItem('kb_users_list', JSON.stringify(updatedList));
      }
      showToast('success', 'Profil pengguna berhasil diperbarui!');
    } catch (e) {
      console.warn(e);
      showToast('error', 'Gagal memperbarui profil pengguna');
    }
  };

  const handleSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    if (query.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const [resPenyewa, resUnit, resTrx] = await Promise.all([
        fetch('/api/penyewa').then(r => r.json()).catch(() => []),
        fetch('/api/kontrakan').then(r => r.json()).catch(() => []),
        fetch('/api/transaksi').then(r => r.json()).catch(() => [])
      ]);

      let results = [];
      const q = query.toLowerCase();

      resPenyewa.forEach(p => {
        if (
          (p.nama_penyewa && p.nama_penyewa.toLowerCase().includes(q)) ||
          (p.id_penyewa && p.id_penyewa.toLowerCase().includes(q)) ||
          (p.no_hp && p.no_hp.includes(q))
        ) {
          results.push({
            type: 'penyewa',
            id: p.id_penyewa,
            title: p.nama_penyewa,
            subtitle: p.status_berjalan === 'Aktif' ? `Penyewa Aktif (Unit: ${p.kode_unit_sekarang || '-'})` : 'Penyewa Tidak Aktif',
            badge: 'Penyewa'
          });
        }
      });

      resUnit.forEach(u => {
        if (
          (u.kode_kontrakan && u.kode_kontrakan.toLowerCase().includes(q)) ||
          (u.nama_kontrakan && u.nama_kontrakan.toLowerCase().includes(q))
        ) {
          results.push({
            type: 'unit',
            id: u.kode_kontrakan,
            title: `Unit ${u.kode_kontrakan} - ${u.nama_kontrakan}`,
            subtitle: `Tarif: ${formatRupiah(u.harga_saat_ini)} | Status: ${u.status_realtime || u.status_unit}`,
            badge: 'Properti'
          });
        }
      });

      resTrx.forEach(t => {
        if (
          (t.nama_penyewa && t.nama_penyewa.toLowerCase().includes(q)) ||
          (t.kode_kontrakan && t.kode_kontrakan.toLowerCase().includes(q)) ||
          (t.periode_bulan_tahun && t.periode_bulan_tahun.includes(q))
        ) {
          results.push({
            type: 'transaksi',
            id: `trx-${t.id_transaksi}`,
            title: `Pembayaran ${t.kode_kontrakan} (${t.periode_bulan_tahun})`,
            subtitle: `${t.nama_penyewa} • ${t.status_pembayaran} • ${formatRupiah(t.total_terbayar)}`,
            badge: 'Transaksi'
          });
        }
      });

      setSearchResults(results.slice(0, 8));
    } catch (err) {
      console.error('Gagal mencari data:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectSearchResult = (item) => {
    if (item.type === 'penyewa') {
      setGlobalFilterPenyewa(item.title);
      setActiveTab('penyewa');
    } else if (item.type === 'unit') {
      setGlobalFilterUnit(item.id);
      setActiveTab('kontrakan');
    } else if (item.type === 'transaksi') {
      const unitCode = item.title.split(' ')[1] || '';
      setGlobalFilterTrxUnit(unitCode);
      setActiveTab('transaksi');
    }
    setSearchQuery('');
    setSearchResults([]);
    setShowMobileSearch(false);
  };

  const performLogout = useCallback(async (reason = 'manual') => {
    setShowLogoutModal(false);
    setShowProfileMenu(false);
    setShowProfileModal(false);
    setShowPanduanModal(false);
    localStorage.setItem('kb_auth_logged_in', 'false');
    localStorage.removeItem(ACTIVITY_STORAGE_KEY);
    try {
      sessionStorage.removeItem(ACTIVE_TAB_STORAGE_KEY);
      sessionStorage.removeItem(PENGATURAN_TAB_STORAGE_KEY);
    } catch {}
    setIsLoggedIn(false);
    setSession(null);

    if (reason === 'inactivity') {
      setSessionNotice(`Sesi Anda telah berakhir otomatis karena tidak ada aktivitas selama ${INACTIVITY_MINUTES} menit. Silakan masuk kembali.`);
    } else {
      setSessionNotice('');
    }

    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Signout supabase:', e);
    }
  }, []);

  const handleConfirmLogout = async () => {
    await performLogout('manual');
  };

  const handleLoginSuccess = (newSession, userMetadata) => {
    setSession(newSession);
    setIsLoggedIn(true);
    setAuthChecking(false);
    setSessionNotice('');
    localStorage.setItem('kb_auth_logged_in', 'true');
    localStorage.setItem(ACTIVITY_STORAGE_KEY, String(Date.now()));
    if (userMetadata) {
      handleSaveCurrentUser({ ...currentUser, ...userMetadata });
    }
    setActiveTab('dashboard');
    setPengaturanTab('profil');
  };

  // Simpan tab aktif di sessionStorage agar tetap pada halaman yang sama saat refresh
  useEffect(() => {
    try {
      sessionStorage.setItem(ACTIVE_TAB_STORAGE_KEY, activeTab);
    } catch {}
  }, [activeTab]);

  useEffect(() => {
    try {
      sessionStorage.setItem(PENGATURAN_TAB_STORAGE_KEY, pengaturanTab);
    } catch {}
  }, [pengaturanTab]);

  // Pulihkan sesi saat page di-refresh (kecuali jika sudah melewati batas inaktivitas)
  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!isMounted) return;

        const existingSession = data?.session;
        if (existingSession) {
          const rawActivity = localStorage.getItem(ACTIVITY_STORAGE_KEY);
          const lastActivity = rawActivity ? Number(rawActivity) : NaN;
          const isIdleExpired =
            !Number.isNaN(lastActivity) &&
            lastActivity > 0 &&
            Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS;

          if (isIdleExpired) {
            await performLogout('inactivity');
          } else {
            localStorage.setItem('kb_auth_logged_in', 'true');
            localStorage.setItem(ACTIVITY_STORAGE_KEY, String(Date.now()));
            setSession(existingSession);
            setIsLoggedIn(true);
          }
        } else {
          localStorage.setItem('kb_auth_logged_in', 'false');
          localStorage.removeItem(ACTIVITY_STORAGE_KEY);
          setIsLoggedIn(false);
          setSession(null);
        }
      } catch (e) {
        console.warn('Gagal memulihkan sesi:', e);
      } finally {
        if (isMounted) setAuthChecking(false);
      }
    };

    restoreSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;
      if (event === 'SIGNED_OUT' || !nextSession) {
        setIsLoggedIn(false);
        setSession(null);
      } else if (event === 'TOKEN_REFRESHED') {
        setSession(nextSession);
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [performLogout]);

  // Auto-logout jika tidak ada aktivitas selama 10 menit (klik, scroll, keyboard, sentuhan, dll)
  useEffect(() => {
    if (!isLoggedIn) return;

    const getStoredActivity = () => {
      const raw = localStorage.getItem(ACTIVITY_STORAGE_KEY);
      const parsed = raw ? Number(raw) : NaN;
      return Number.isNaN(parsed) ? 0 : parsed;
    };

    const now = Date.now();
    const initialStored = getStoredActivity();
    if (initialStored > 0 && now - initialStored >= INACTIVITY_TIMEOUT_MS) {
      performLogout('inactivity');
      return;
    }

    if (!initialStored) {
      localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now));
    }

    let lastActivity = initialStored || now;
    let lastPersisted = initialStored || now;
    let timeoutId = null;

    const scheduleTimeout = (referenceTime) => {
      if (timeoutId) clearTimeout(timeoutId);
      const remaining = Math.max(0, INACTIVITY_TIMEOUT_MS - (Date.now() - referenceTime));
      timeoutId = setTimeout(() => {
        const latest = Math.max(lastActivity, getStoredActivity());
        if (Date.now() - latest >= INACTIVITY_TIMEOUT_MS) {
          performLogout('inactivity');
        } else {
          lastActivity = latest;
          scheduleTimeout(latest);
        }
      }, remaining);
    };

    const recordActivity = () => {
      const current = Date.now();
      lastActivity = current;
      if (current - lastPersisted >= ACTIVITY_WRITE_THROTTLE_MS) {
        localStorage.setItem(ACTIVITY_STORAGE_KEY, String(current));
        lastPersisted = current;
      }
      scheduleTimeout(current);
    };

    const persistBeforeLeave = () => {
      localStorage.setItem(ACTIVITY_STORAGE_KEY, String(lastActivity));
    };

    const checkInactivity = () => {
      const latest = Math.max(lastActivity, getStoredActivity());
      if (Date.now() - latest >= INACTIVITY_TIMEOUT_MS) {
        performLogout('inactivity');
      } else {
        lastActivity = latest;
        scheduleTimeout(latest);
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        checkInactivity();
      }
    };

    const handleStorageSync = (e) => {
      if (e.key === 'kb_auth_logged_in' && e.newValue === 'false') {
        performLogout('manual');
      } else if (e.key === ACTIVITY_STORAGE_KEY && e.newValue) {
        const synced = Number(e.newValue);
        if (!Number.isNaN(synced) && synced > lastActivity) {
          lastActivity = synced;
          lastPersisted = synced;
          scheduleTimeout(synced);
        }
      }
    };

    scheduleTimeout(lastActivity);

    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'wheel', 'touchstart', 'touchmove', 'click'];
    activityEvents.forEach((evt) => window.addEventListener(evt, recordActivity, { passive: true }));
    // scroll tidak bubble di DOM, gunakan capture: true agar scroll di <main>, tabel, atau modal terdeteksi
    document.addEventListener('scroll', recordActivity, { passive: true, capture: true });
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', checkInactivity);
    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('pagehide', persistBeforeLeave);
    const intervalId = setInterval(checkInactivity, 15 * 1000);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      clearInterval(intervalId);
      activityEvents.forEach((evt) => window.removeEventListener(evt, recordActivity));
      document.removeEventListener('scroll', recordActivity, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', checkInactivity);
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('pagehide', persistBeforeLeave);
    };
  }, [isLoggedIn, performLogout]);

  const navigateToPengaturan = (subTab) => {
    setPengaturanTab(subTab);
    setActiveTab('pengaturan');
    setShowProfileMenu(false);
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardView />;
      case 'kontrakan': 
        return <KontrakanView 
                  initialSearchQuery={globalFilterUnit} 
                  onSearchClear={() => setGlobalFilterUnit('')} 
               />;
      case 'penyewa': 
        return <PenyewaView 
                  initialSearchQuery={globalFilterPenyewa} 
                  onSearchClear={() => setGlobalFilterPenyewa('')} 
               />;
      case 'transaksi': 
        return <TransaksiView 
                  initialFilterUnit={globalFilterTrxUnit}
                  initialFilterStatus={globalFilterTrxStatus}
                  onFilterClear={() => {
                    setGlobalFilterTrxUnit('');
                    setGlobalFilterTrxStatus('');
                  }}
               />;
      case 'biaya': return <BiayaView />;
      case 'laporan': return <LaporanView />;
      case 'pengaturan': 
        return <PengaturanView 
                  initialTab={pengaturanTab}
                  onTabChange={(tab) => setPengaturanTab(tab)}
               />;
      default: return <DashboardView />;
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-600 font-sans antialiased">
        <div className="w-9 h-9 border-4 border-emerald-200 border-t-emerald-700 rounded-full animate-spin mb-3" />
        <p className="text-xs font-semibold text-slate-500">Memeriksa sesi sistem...</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginView onLoginSuccess={handleLoginSuccess} sessionNotice={sessionNotice} brandProfil={brandProfil} />;
  }

  const userInitial = currentUser.nama ? currentUser.nama.charAt(0).toUpperCase() : 'A';
  const avatarGradient = AVATAR_GRADIENTS[currentUser.avatarColor] || AVATAR_GRADIENTS.emerald;

  return (
    <div className="flex h-screen bg-slate-50 font-sans antialiased overflow-hidden">
      {/* SIDEBAR NAVIGATION */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        namaUsaha={namaUsaha}
        brandProfil={brandProfil}
        currentUser={currentUser}
        userInitial={userInitial}
        avatarGradient={avatarGradient}
        onLogoutClick={() => setShowLogoutModal(true)}
        onNavClick={() => {
          setGlobalFilterPenyewa('');
          setGlobalFilterUnit('');
          setGlobalFilterTrxUnit('');
        }}
      />

      {/* MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* NAVBAR */}
        <Navbar
          onOpenSidebar={() => setSidebarOpen(true)}
          searchRef={searchRef}
          searchQuery={searchQuery}
          handleSearch={handleSearch}
          setSearchQuery={setSearchQuery}
          setSearchResults={setSearchResults}
          isSearching={isSearching}
          searchResults={searchResults}
          handleSelectSearchResult={handleSelectSearchResult}
          showMobileSearch={showMobileSearch}
          setShowMobileSearch={setShowMobileSearch}
          formattedDate={formattedDate}
          formattedTime={formattedTime}
          profileRef={profileRef}
          showProfileMenu={showProfileMenu}
          setShowProfileMenu={setShowProfileMenu}
          avatarGradient={avatarGradient}
          userInitial={userInitial}
          currentUser={currentUser}
          onOpenProfileModal={() => setShowProfileModal(true)}
          onOpenPanduanModal={() => setShowPanduanModal(true)}
          onOpenLogoutModal={() => setShowLogoutModal(true)}
          navigateToPengaturan={navigateToPengaturan}
        />

        {/* MOBILE SEARCH EXPANSION */}
        {showMobileSearch && (
          <div className="bg-white border-b border-slate-200 p-3 md:hidden z-10 shadow-sm animate-in slide-in-from-top-2">
            <div className="flex items-center bg-slate-100 rounded-xl px-3 py-2 border border-slate-200">
              <input 
                type="text" 
                placeholder="Cari penyewa, unit, dll..." 
                value={searchQuery}
                onChange={handleSearch}
                autoFocus
                className="bg-transparent border-none outline-none text-xs text-slate-800 w-full"
              />
              <button onClick={() => setShowMobileSearch(false)} className="text-slate-400">
                ✕
              </button>
            </div>
          </div>
        )}

        {/* MAIN BODY AREA */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-50/60">
          <div className="max-w-7xl mx-auto">
            {renderActiveTab()}
          </div>
        </main>
      </div>

      {/* MODALS */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        currentUser={currentUser}
        onSave={handleSaveCurrentUser}
      />

      <PanduanModal
        isOpen={showPanduanModal}
        onClose={() => setShowPanduanModal(false)}
      />

      <LogoutModal
        isOpen={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
      />

      {/* GLOBAL TOAST NOTIFICATIONS */}
      <ToastContainer />
    </div>
  );
}