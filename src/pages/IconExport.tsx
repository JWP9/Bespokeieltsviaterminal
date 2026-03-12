import { useEffect, useRef, useState } from 'react';
import { Download, CheckCircle } from 'lucide-react';

const ICON_SVG = `<svg width="512" height="512" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0d9488"/>
      <stop offset="1" stop-color="#2563eb"/>
    </linearGradient>
    <linearGradient id="accent-grad" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
      <stop stop-color="#5eead4"/>
      <stop offset="1" stop-color="#93c5fd"/>
    </linearGradient>
  </defs>
  <rect width="40" height="40" rx="10" fill="url(#bg-grad)"/>
  <text x="20" y="28" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-weight="700" font-size="24" fill="white" letter-spacing="-1">B</text>
  <path d="M 10 31 Q 20 35 30 31" stroke="url(#accent-grad)" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.7"/>
</svg>`;

const BANNER_SVG = `<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg-banner" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0f172a"/>
      <stop offset="1" stop-color="#1e3a5f"/>
    </linearGradient>
    <linearGradient id="icon-bg" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0d9488"/>
      <stop offset="1" stop-color="#2563eb"/>
    </linearGradient>
    <linearGradient id="accent-grad2" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
      <stop stop-color="#5eead4"/>
      <stop offset="1" stop-color="#93c5fd"/>
    </linearGradient>
    <linearGradient id="text-grad" x1="316" y1="0" x2="1060" y2="0" gradientUnits="userSpaceOnUse">
      <stop stop-color="#0d9488"/>
      <stop offset="1" stop-color="#2563eb"/>
    </linearGradient>
    <linearGradient id="tagline-grad" x1="316" y1="0" x2="760" y2="0" gradientUnits="userSpaceOnUse">
      <stop stop-color="#5eead4"/>
      <stop offset="1" stop-color="#93c5fd"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg-banner)"/>
  <circle cx="1050" cy="80" r="200" fill="#0d9488" opacity="0.06"/>
  <circle cx="150" cy="550" r="160" fill="#2563eb" opacity="0.07"/>
  <rect x="72" y="215" width="200" height="200" rx="44" fill="url(#icon-bg)"/>
  <text x="172" y="348" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-weight="700" font-size="120" fill="white" letter-spacing="-4">B</text>
  <path d="M 122 388 Q 172 408 222 388" stroke="url(#accent-grad2)" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.8"/>
  <text x="316" y="305" font-family="Georgia, Times New Roman, serif" font-weight="700" font-size="100" fill="url(#text-grad)" letter-spacing="-2">Bespoke IELTS</text>
  <text x="316" y="370" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-weight="500" font-size="36" fill="url(#tagline-grad)" letter-spacing="6">EXPERT COACHING</text>
  <rect x="316" y="395" width="680" height="2" fill="url(#tagline-grad)" opacity="0.3" rx="1"/>
  <text x="316" y="440" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif" font-weight="400" font-size="28" fill="white" opacity="0.55" letter-spacing="1">Personalised IELTS preparation for Band 7+</text>
</svg>`;

interface Asset {
  label: string;
  description: string;
  svgString: string;
  width: number;
  height: number;
  filename: string;
  svgFilename: string;
  svgHref: string;
  badge: string;
}

const ASSETS: Asset[] = [
  {
    label: 'App Icon',
    description: 'Square badge icon — favicon, app store, profile avatar',
    svgString: ICON_SVG,
    width: 512,
    height: 512,
    filename: 'bespoke-ielts-icon-512.png',
    svgFilename: 'bespoke-ielts-icon.svg',
    svgHref: '/icon.svg',
    badge: '512 × 512',
  },
  {
    label: 'Social Share Banner',
    description: 'Open Graph / Twitter Card — link previews on all platforms',
    svgString: BANNER_SVG,
    width: 1200,
    height: 630,
    filename: 'bespoke-ielts-og-image.png',
    svgFilename: 'bespoke-ielts-og-image.svg',
    svgHref: '/og-image.svg',
    badge: '1200 × 630',
  },
];

function svgToPngDataUrl(svgString: string, width: number, height: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return reject(new Error('Canvas context unavailable'));

    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}

function AssetCard({ asset }: { asset: Asset }) {
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloaded, setDownloaded] = useState<'png' | 'svg' | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    svgToPngDataUrl(asset.svgString, asset.width, asset.height)
      .then((url) => { if (!cancelled) { setPngUrl(url); setLoading(false); } })
      .catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [asset]);

  const downloadPng = () => {
    if (!pngUrl) return;
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = asset.filename;
    a.click();
    setDownloaded('png');
    setTimeout(() => setDownloaded(null), 2000);
  };

  const downloadSvg = () => {
    const blob = new Blob([asset.svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = asset.svgFilename;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded('svg');
    setTimeout(() => setDownloaded(null), 2000);
  };

  const isWide = asset.width > asset.height;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div
        ref={previewRef}
        className={`flex items-center justify-center bg-gray-50 border-b border-gray-100 ${isWide ? 'p-6 h-48' : 'p-8 h-64'}`}
      >
        {loading ? (
          <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
        ) : pngUrl ? (
          <img
            src={pngUrl}
            alt={asset.label}
            className={`object-contain rounded-lg ${isWide ? 'max-h-36 w-auto' : 'max-h-48 w-auto'}`}
          />
        ) : (
          <img src={asset.svgHref} alt={asset.label} className="max-h-full max-w-full object-contain rounded-lg" />
        )}
      </div>

      <div className="p-6">
        <div className="flex items-start justify-between gap-4 mb-1">
          <h3 className="text-lg font-semibold text-gray-900">{asset.label}</h3>
          <span className="shrink-0 text-xs font-mono bg-teal-50 text-teal-700 px-2 py-1 rounded-md border border-teal-100">
            {asset.badge}
          </span>
        </div>
        <p className="text-sm text-gray-500 mb-5">{asset.description}</p>

        <div className="flex gap-3">
          <button
            onClick={downloadPng}
            disabled={!pngUrl}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-gray-200 disabled:text-gray-400 text-white text-sm font-semibold transition-colors"
          >
            {downloaded === 'png' ? (
              <><CheckCircle size={16} /> Saved!</>
            ) : (
              <><Download size={16} /> PNG</>
            )}
          </button>
          <button
            onClick={downloadSvg}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 hover:border-teal-300 hover:bg-teal-50 text-gray-700 hover:text-teal-700 text-sm font-semibold transition-colors"
          >
            {downloaded === 'svg' ? (
              <><CheckCircle size={16} /> Saved!</>
            ) : (
              <><Download size={16} /> SVG</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function IconExport() {
  return (
    <div className="min-h-screen bg-gray-50 py-16 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Brand Asset Downloads</h1>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            Download the Bespoke IELTS icon and social media banner in PNG and SVG formats, ready for immediate use.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {ASSETS.map((asset) => (
            <AssetCard key={asset.filename} asset={asset} />
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Usage guidelines</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-gray-600">
            <div>
              <p className="font-medium text-gray-800 mb-1">App Icon (512 x 512)</p>
              <ul className="space-y-1 list-disc list-inside text-gray-500">
                <li>Favicon &amp; browser tab</li>
                <li>iOS / Android home screen</li>
                <li>Social media profile photo</li>
                <li>App Store / Play Store listing</li>
              </ul>
            </div>
            <div>
              <p className="font-medium text-gray-800 mb-1">Social Banner (1200 x 630)</p>
              <ul className="space-y-1 list-disc list-inside text-gray-500">
                <li>Facebook / LinkedIn link preview</li>
                <li>Twitter / X Card image</li>
                <li>WhatsApp link thumbnail</li>
                <li>Open Graph og:image meta tag</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
