"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import QRCode from "qrcode";
import { Download, Printer, ExternalLink, QrCode } from "lucide-react";
import { STORE_DEFAULTS } from "@/lib/constants";

interface QrCodePosterProps {
  url?: string;
  storeName?: string;
  address?: string;
  phone?: string;
  openingHours?: string;
  compact?: boolean;
}

export default function QrCodePoster({
  url = STORE_DEFAULTS.websiteUrl,
  storeName = STORE_DEFAULTS.storeName,
  address = STORE_DEFAULTS.address,
  phone = STORE_DEFAULTS.phone,
  openingHours = STORE_DEFAULTS.openingHours,
  compact = false,
}: QrCodePosterProps) {
  const [pngDataUrl, setPngDataUrl] = useState<string>("");
  const [svgMarkup, setSvgMarkup] = useState<string>("");
  const [error, setError] = useState<string>("");
  const posterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    async function generate() {
      try {
        const [png, svg] = await Promise.all([
          QRCode.toDataURL(url, {
            width: 512,
            margin: 2,
            errorCorrectionLevel: "H",
            color: { dark: "#14532d", light: "#ffffff" },
          }),
          QRCode.toString(url, {
            type: "svg",
            margin: 2,
            errorCorrectionLevel: "H",
            color: { dark: "#14532d", light: "#ffffff" },
          }),
        ]);
        if (active) {
          setPngDataUrl(png);
          setSvgMarkup(svg);
          setError("");
        }
      } catch {
        if (active) setError("Could not generate QR code.");
      }
    }
    generate();
    return () => {
      active = false;
    };
  }, [url]);

  const handleDownloadPng = async () => {
    if (!pngDataUrl) return;
    // Composite logo in the center of QR for high-res branded PNG download
    const canvas = document.createElement("canvas");
    const size = 800;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const qrImg = new window.Image();
    qrImg.crossOrigin = "anonymous";
    qrImg.onload = () => {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(qrImg, 0, 0, size, size);

      const logoImg = new window.Image();
      logoImg.crossOrigin = "anonymous";
      logoImg.onload = () => {
        const logoSize = 136;
        const pad = 16;
        const boxX = (size - logoSize) / 2;
        const boxY = (size - logoSize) / 2;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(boxX - pad, boxY - pad, logoSize + pad * 2, logoSize + pad * 2);
        ctx.strokeStyle = "#dcfce7";
        ctx.lineWidth = 4;
        ctx.strokeRect(boxX - pad, boxY - pad, logoSize + pad * 2, logoSize + pad * 2);
        ctx.drawImage(logoImg, boxX, boxY, logoSize, logoSize);
        triggerDownload(canvas.toDataURL("image/png"), "pal-medical-store-qr.png");
      };
      logoImg.onerror = () => {
        triggerDownload(pngDataUrl, "pal-medical-store-qr.png");
      };
      logoImg.src = "/logo.jpg";
    };
    qrImg.src = pngDataUrl;
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    triggerDownload(objectUrl, "pal-medical-store-qr.svg");
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  const handlePrintPoster = () => {
    if (!posterRef.current) return;
    const printWindow = window.open("", "_blank", "width=900,height=1100");
    if (!printWindow) {
      window.print();
      return;
    }

    const safeUrl = url.replace(/"/g, "&quot;");
    const safeName = storeName.replace(/</g, "&lt;");
    const safeAddress = address.replace(/</g, "&lt;");
    const safePhone = phone.replace(/</g, "&lt;");
    const safeHours = openingHours.replace(/</g, "&lt;");

    printWindow.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${safeName} — Counter Display QR Poster</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
    body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; }
    .poster {
      border: 4px solid #166534;
      border-radius: 24px;
      padding: 40px 36px;
      text-align: center;
      min-height: 262mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .brand { display: flex; flex-direction: column; align-items: center; gap: 14px; }
    .logo { width: 92px; height: 92px; object-fit: contain; border-radius: 20px; border: 2px solid #bbf7d0; padding: 6px; background: #fff; }
    h1 { margin: 0; font-size: 40px; font-weight: 800; color: #14532d; letter-spacing: -0.02em; }
    .tagline { font-size: 16px; font-weight: 700; color: #16a34a; text-transform: uppercase; letter-spacing: 0.14em; margin-top: 4px; }
    .subtitle { margin: 14px auto 0; max-width: 520px; font-size: 20px; font-weight: 600; color: #334155; }
    .qr-wrap {
      position: relative;
      display: inline-block;
      margin: 28px auto;
      padding: 20px;
      border: 3px solid #dcfce7;
      border-radius: 24px;
      background: #f0fdf4;
    }
    .qr-img { width: 320px; height: 320px; display: block; border-radius: 12px; background: #fff; }
    .qr-logo {
      position: absolute;
      top: 50%; left: 50%;
      transform: translate(-50%, -50%);
      width: 62px; height: 62px;
      object-fit: contain;
      background: #fff;
      padding: 6px;
      border-radius: 12px;
      border: 2px solid #dcfce7;
    }
    .url { font-size: 18px; font-weight: 700; color: #166534; word-break: break-all; margin-top: 8px; }
    .steps { display: flex; justify-content: center; gap: 24px; margin: 16px 0; font-size: 15px; font-weight: 600; color: #1e293b; }
    .footer { border-top: 2px solid #e2e8f0; padding-top: 20px; font-size: 14px; color: #475569; line-height: 1.6; }
    .footer strong { color: #0f172a; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="poster">
    <div class="brand">
      <img src="${window.location.origin}/logo.jpg" alt="${safeName}" class="logo" />
      <div>
        <h1>${safeName}</h1>
        <div class="tagline">Your Health, Our Priority</div>
      </div>
      <p class="subtitle">Scan this QR code to view Pharmacy Compliance details, Drug Licence information, Registered Pharmacist profile &amp; Medicine Availability.</p>
    </div>

    <div>
      <div class="qr-wrap">
        <img src="${pngDataUrl}" alt="QR code for ${safeUrl}" class="qr-img" />
        <img src="${window.location.origin}/logo.jpg" alt="" class="qr-logo" />
      </div>
      <div class="url">${safeUrl}</div>
      <div class="steps">
        <span>1. Open Phone Camera</span>
        <span>•</span>
        <span>2. Scan QR Code</span>
        <span>•</span>
        <span>3. View Pharmacy Info</span>
      </div>
    </div>

    <div class="footer">
      <div><strong>Address:</strong> ${safeAddress}</div>
      <div><strong>Phone:</strong> ${safePhone} &nbsp;|&nbsp; <strong>Hours:</strong> ${safeHours}</div>
    </div>
  </div>
  <script>window.onload = () => setTimeout(() => window.print(), 250);</script>
</body>
</html>`);
    printWindow.document.close();
  };

  return (
    <div
      ref={posterRef}
      className={`rounded-2xl border p-6 sm:p-8 ${
        compact ? "" : "shadow-sm"
      }`}
      style={{
        background: "var(--card-bg)",
        borderColor: "var(--card-border)",
      }}
    >
      <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
        {/* QR Display */}
        <div className="shrink-0 flex flex-col items-center">
          <div className="relative p-4 rounded-2xl bg-white border-2 border-brand-200 shadow-sm">
            {pngDataUrl ? (
              <>
                <Image
                  src={pngDataUrl}
                  alt={`QR Code linking to ${url}`}
                  width={208}
                  height={208}
                  unoptimized
                  className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-lg p-1 border border-brand-100 shadow-sm flex items-center justify-center">
                  <Image
                    src="/logo.jpg"
                    alt=""
                    width={32}
                    height={32}
                    className="w-full h-full object-contain"
                  />
                </div>
              </>
            ) : error ? (
              <div className="w-48 h-48 flex items-center justify-center text-sm text-rose-600 text-center px-3">
                {error}
              </div>
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-surface-400">
                <QrCode className="w-12 h-12 animate-pulse" />
              </div>
            )}
          </div>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-brand-400 hover:underline break-all text-center"
          >
            {url}
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>

        {/* Details & Actions */}
        <div className="flex-1 min-w-0 text-center md:text-left">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-900/30 dark:text-brand-400 dark:border-brand-800/40 mb-3">
            <QrCode className="w-3.5 h-3.5" />
            Official Store QR Code
          </span>
          <h3 className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-50">
            Scan to View Pharmacy Information
          </h3>
          <p className="mt-2 text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
            Customers and inspectors can scan this QR code to open{" "}
            <strong className="text-surface-900 dark:text-surface-100">{storeName}</strong>{" "}
            directly and view verified compliance details, registered pharmacist
            information, and medicine availability disclosures.
          </p>

          <div className="mt-5 flex flex-wrap justify-center md:justify-start gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!pngDataUrl}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              disabled={!svgMarkup}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-900/20 disabled:opacity-50 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download SVG
            </button>
            <button
              type="button"
              onClick={handlePrintPoster}
              disabled={!pngDataUrl}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-surface-300 dark:border-surface-600 text-surface-800 dark:text-surface-100 hover:bg-surface-100 dark:hover:bg-surface-800 disabled:opacity-50 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print A4 Poster
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function triggerDownload(href: string, fileName: string) {
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
