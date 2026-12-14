import React from 'react';
import {
  Building2,
  Home,
  Building,
  Hotel,
  Store
} from 'lucide-react';

export const DEFAULT_PROFIL = {
  nama: 'Kontrakan Buti',
  alamat: 'Jl. Contoh No. 123, Jakarta',
  kontak: '0812-1234-5678',
  email: 'kontrakanbuti@email.com',
  iconType: 'preset',
  iconName: 'Building2',
  iconImage: ''
};

export const BRAND_ICON_OPTIONS = [
  {
    id: 'Building2',
    label: 'Gedung Modern',
    component: Building2,
    svgInner:
      '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>'
  },
  {
    id: 'Home',
    label: 'Rumah Hunian',
    component: Home,
    svgInner:
      '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
  },
  {
    id: 'Building',
    label: 'Apartemen',
    component: Building,
    svgInner:
      '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>'
  },
  {
    id: 'Hotel',
    label: 'Penginapan',
    component: Hotel,
    svgInner:
      '<path d="M10 22v-6.57"/><path d="M12 11h.01"/><path d="M12 7h.01"/><path d="M14 15.43V22"/><path d="M15 16a5 5 0 0 0-6 0"/><path d="M16 11h.01"/><path d="M16 7h.01"/><path d="M8 11h.01"/><path d="M8 7h.01"/><rect x="4" y="2" width="16" height="20" rx="2"/>'
  },
  {
    id: 'Store',
    label: 'Ruko / Usaha',
    component: Store,
    svgInner:
      '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>'
  }
];

export function getStoredProfil() {
  try {
    const saved = localStorage.getItem('kb_profil');
    if (saved) {
      return { ...DEFAULT_PROFIL, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.warn('Gagal membaca profil usaha:', e);
  }
  return { ...DEFAULT_PROFIL };
}

export function updateDocumentFavicon(profil) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }

  if (profil?.iconType === 'image' && profil?.iconImage) {
    link.removeAttribute('type');
    link.href = profil.iconImage;
    return;
  }

  const matched =
    BRAND_ICON_OPTIONS.find((item) => item.id === profil?.iconName) || BRAND_ICON_OPTIONS[0];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#059669"/><svg x="4" y="4" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${matched.svgInner}</svg></svg>`;
  link.type = 'image/svg+xml';
  link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function saveStoredProfil(nextProfil) {
  const merged = { ...DEFAULT_PROFIL, ...nextProfil };
  localStorage.setItem('kb_profil', JSON.stringify(merged));
  updateDocumentFavicon(merged);
  window.dispatchEvent(new CustomEvent('kb_profil_updated', { detail: merged }));
  return merged;
}

export function resizeImageToDataUrl(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (PNG, JPG, WebP, atau SVG).'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran gambar maksimal 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Format gambar tidak valid.'));
        return;
      }

      if (file.type === 'image/svg+xml') {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Gambar tidak dapat dimuat.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function BrandIcon({
  profil,
  iconClassName = 'w-5 h-5 text-emerald-800',
  imgClassName = 'w-full h-full object-contain rounded-lg'
}) {
  if (profil?.iconType === 'image' && profil?.iconImage) {
    return (
      <img
        src={profil.iconImage}
        alt={profil.nama || 'Logo Usaha'}
        className={imgClassName}
      />
    );
  }

  const matched =
    BRAND_ICON_OPTIONS.find((item) => item.id === profil?.iconName) || BRAND_ICON_OPTIONS[0];
  const IconComponent = matched.component;

  return <IconComponent className={iconClassName} />;
}
