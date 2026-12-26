"use client";

import Link from "next/link";
import { Clock, MapPin, Phone, Mail, Lock } from "lucide-react";

export default function TopBar() {
  return (
    <div className="w-full bg-brand-700 text-white text-xs z-[60] relative border-b border-brand-800/30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-1 py-2">
        {/* Left Side */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 sm:gap-x-6 gap-y-1">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <Clock className="w-3 h-3 text-brand-200 shrink-0" />
            <span className="hidden sm:inline">Mon – Sun :</span>
            <span>06:00 AM – 10:00 PM</span>
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <MapPin className="w-3 h-3 text-brand-200 shrink-0" />
            <span>Pattinarendrapur, Jaunpur</span>
          </span>
        </div>

        {/* Right Side */}
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-4 sm:gap-x-6 gap-y-1">
          <a
            href="tel:+917393970252"
            className="flex items-center gap-1.5 whitespace-nowrap hover:text-brand-100 transition-colors"
          >
            <Phone className="w-3 h-3 text-brand-200 shrink-0" />
            <span>+91 73939 70252</span>
          </a>
          <a
            href="mailto:palmedicalstore98390gh@gmail.com"
            className="hidden md:flex items-center gap-1.5 whitespace-nowrap hover:text-brand-100 transition-colors"
          >
            <Mail className="w-3 h-3 text-brand-200 shrink-0" />
            <span>palmedicalstore98390gh@gmail.com</span>
          </a>
          <Link
            href="/admin/login"
            id="topbar-admin-login-btn"
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold whitespace-nowrap transition-colors"
          >
            <Lock className="w-3 h-3 shrink-0" />
            <span>Admin Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
