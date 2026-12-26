"use client";

import { useEffect, useState } from "react";
import AdminShell from "@/components/admin/AdminShell";
import QrCodePoster from "@/components/QrCodePoster";
import { STORE_DEFAULTS } from "@/lib/constants";

export default function AdminQrCodePage() {
  const [store, setStore] = useState({
    storeName: STORE_DEFAULTS.storeName,
    address: STORE_DEFAULTS.address,
    phone: STORE_DEFAULTS.phone,
    openingHours: STORE_DEFAULTS.openingHours,
    websiteUrl: STORE_DEFAULTS.websiteUrl,
  });

  useEffect(() => {
    fetch("/api/compliance", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.store) {
          setStore({
            storeName: j.store.storeName || STORE_DEFAULTS.storeName,
            address: j.store.address || STORE_DEFAULTS.address,
            phone: j.store.phone || STORE_DEFAULTS.phone,
            openingHours: j.store.openingHours || STORE_DEFAULTS.openingHours,
            websiteUrl: j.store.websiteUrl || STORE_DEFAULTS.websiteUrl,
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <AdminShell
      title="QR Code & Counter Poster"
      subtitle="Generate downloadable PNG / SVG QR codes and printable A4 display posters"
    >
      <div className="space-y-6">
        <div className="rounded-2xl bg-white border border-slate-200 p-5 text-sm text-slate-600 shadow-xs">
          This QR code points directly to the official live website:{" "}
          <strong className="text-emerald-700 break-all">{store.websiteUrl}</strong>.
          You can update the store details or URL under{" "}
          <strong className="text-slate-900">Store Settings</strong>.
        </div>

        <QrCodePoster
          url={store.websiteUrl}
          storeName={store.storeName}
          address={store.address}
          phone={store.phone}
          openingHours={store.openingHours}
        />
      </div>
    </AdminShell>
  );
}
