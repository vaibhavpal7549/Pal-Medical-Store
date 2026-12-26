"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/context/ThemeContext";
import {
  Menu,
  X,
  Sun,
  Moon,
  Phone,
  Search,
  Pill,
  ChevronDown,
  Star,
  ExternalLink,
  Globe,
  ShieldCheck,
  UserCheck,
  Lock,
} from "lucide-react";

const GOOGLE_REVIEW_URL = "https://gbp.grexa.ai/google-review-qr/16936";
const JUSTDIAL_REVIEW_URL = "https://jsdl.in/DT-99WFS9JXWGD_BIZQR";
const GREXA_WEBSITE_URL = "https://pal-medical-store.grexa.site/";

const navLinks = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Products", href: "#products" },
  { label: "Why Us", href: "#why-us" },
  { label: "Reviews", href: "#reviews" },
  { label: "Contact", href: "#contact" },
  { label: "FAQ", href: "#faq" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [reviewMenuOpen, setReviewMenuOpen] = useState(false);
  const [mobileReviewOpen, setMobileReviewOpen] = useState(false);
  const reviewMenuRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        reviewMenuRef.current &&
        !reviewMenuRef.current.contains(event.target as Node)
      ) {
        setReviewMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setReviewMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: "-40% 0px -60% 0px" }
    );

    navLinks.forEach(({ href }) => {
      const id = href.replace("#", "");
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const handleNavClick = useCallback(
    (href: string) => {
      setMobileOpen(false);
      if (href.startsWith("/")) {
        router.push(href);
        return;
      }
      const id = href.replace("#", "");
      if (pathname !== "/") {
        router.push(`/${href}`);
        return;
      }
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    },
    [pathname, router]
  );

  const medicines = [
    "Paracetamol",
    "Amoxicillin",
    "Ibuprofen",
    "Cetirizine",
    "Azithromycin",
    "Omeprazole",
    "Metformin",
    "Amlodipine",
    "Vitamin D3",
    "Calcium Supplements",
    "ORS Powder",
    "Antacid Syrup",
    "Cough Syrup",
    "Multivitamins",
    "B-Complex",
    "Iron Tablets",
    "Protein Powder",
    "Antiseptic Cream",
    "Eye Drops",
    "Nasal Spray",
  ];

  const filteredMeds = searchQuery.length > 0
    ? medicines.filter((m) =>
        m.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  return (
    <>
      <nav
        id="navbar"
        className={`sticky top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "shadow-md border-b"
            : "border-b border-surface-200/70 dark:border-transparent shadow-2xs"
        }`}
        style={{
          background: "var(--nav-bg)",
          borderColor: scrolled ? "var(--nav-border)" : undefined,
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-18">
            {/* Logo */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleNavClick("#home");
              }}
              className="flex items-center gap-2.5 group shrink-0"
            >
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-md group-hover:shadow-lg transition-all overflow-hidden p-0.5 border border-surface-200 dark:border-surface-700">
                <Image
                  src="/logo.jpg"
                  alt="Pal Medical Store"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                  priority
                />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-bold leading-tight tracking-tight text-surface-900 dark:text-white">
                  Pal Medical
                </span>
                <span className="text-[10px] font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-widest leading-none">
                  Store
                </span>
              </div>
            </a>

            {/* Desktop Links */}
            <div className="hidden xl:flex items-center gap-0 2xl:gap-1">
              {navLinks.map(({ label, href }) => (
                <div key={href} className="contents">
                  <a
                    href={href}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(href);
                    }}
                    className={`relative px-1.5 2xl:px-2.5 py-2 text-[12.5px] 2xl:text-sm font-semibold rounded-lg whitespace-nowrap transition-colors
                      ${
                        pathname === "/" && activeSection === href.replace("#", "")
                          ? "text-brand-600 dark:text-brand-400"
                          : "text-surface-800 dark:text-surface-200 hover:text-brand-600 dark:hover:text-brand-400"
                      }`}
                  >
                    {label}
                    {pathname === "/" && activeSection === href.replace("#", "") && (
                      <motion.div
                        layoutId="nav-indicator"
                        className="absolute bottom-0 left-1.5 right-1.5 2xl:left-2.5 2xl:right-2.5 h-0.5 bg-brand-600 dark:bg-brand-400 rounded-full"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      />
                    )}
                  </a>

                  {href === "#faq" && (
                    <>
                      <Link
                        href="/compliance"
                        id="nav-compliance-btn"
                        className={`inline-flex items-center gap-1 px-1.5 2xl:px-2.5 py-2 text-[12.5px] 2xl:text-sm font-semibold rounded-lg whitespace-nowrap transition-colors ${
                          pathname === "/compliance"
                            ? "text-brand-600 dark:text-brand-400"
                            : "text-surface-800 dark:text-surface-200 hover:text-brand-600 dark:hover:text-brand-400"
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
                        Pharmacy Compliance
                      </Link>

                      <a
                        href={GREXA_WEBSITE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        id="nav-website-btn"
                        className="inline-flex items-center gap-1 px-1.5 2xl:px-2.5 py-2 text-[12.5px] 2xl:text-sm font-semibold rounded-lg whitespace-nowrap transition-colors text-surface-800 dark:text-surface-200 hover:text-brand-600 dark:hover:text-brand-400"
                      >
                        <Globe className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
                        Website
                      </a>

                      <div className="relative" ref={reviewMenuRef}>
                        <button
                          type="button"
                          id="nav-review-btn"
                          aria-haspopup="menu"
                          aria-expanded={reviewMenuOpen}
                          onClick={() => setReviewMenuOpen((prev) => !prev)}
                          className={`inline-flex items-center gap-1 px-1.5 2xl:px-2.5 py-2 text-[12.5px] 2xl:text-sm font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                            reviewMenuOpen
                              ? "text-brand-600 dark:text-brand-400 bg-brand-50/70 dark:bg-brand-900/20"
                              : "text-surface-800 dark:text-surface-200 hover:text-brand-600 dark:hover:text-brand-400"
                          }`}
                        >
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                        Review Us
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            reviewMenuOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <AnimatePresence>
                        {reviewMenuOpen && (
                          <motion.div
                            role="menu"
                            aria-label="Review options"
                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: "easeOut" }}
                            className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 shadow-2xl p-1.5 z-50"
                          >
                            <a
                              href={GOOGLE_REVIEW_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              role="menuitem"
                              id="nav-review-google-link"
                              onClick={() => setReviewMenuOpen(false)}
                              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-surface-800 dark:text-surface-100 hover:bg-brand-50 dark:hover:bg-surface-800 transition-colors"
                            >
                              <span className="flex items-center gap-2.5">
                                <svg
                                  className="w-4 h-4 shrink-0"
                                  viewBox="0 0 24 24"
                                  aria-hidden="true"
                                >
                                  <path
                                    fill="#4285F4"
                                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                                  />
                                  <path
                                    fill="#34A853"
                                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.995 11.995 0 0 0 12 24Z"
                                  />
                                  <path
                                    fill="#FBBC05"
                                    d="M5.28 14.24A7.2 7.2 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.995 11.995 0 0 0 0 12c0 1.92.46 3.74 1.29 5.38l3.99-3.14Z"
                                  />
                                  <path
                                    fill="#EA4335"
                                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.62l3.99 3.14C6.23 6.86 8.88 4.75 12 4.75Z"
                                  />
                                </svg>
                                On Google
                              </span>
                              <ExternalLink className="w-3.5 h-3.5 text-surface-400" />
                            </a>
                            <a
                              href={JUSTDIAL_REVIEW_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              role="menuitem"
                              id="nav-review-justdial-link"
                              onClick={() => setReviewMenuOpen(false)}
                              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-surface-800 dark:text-surface-100 hover:bg-brand-50 dark:hover:bg-surface-800 transition-colors"
                            >
                              <span className="flex items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className="w-4 h-4 rounded-sm bg-[#FF6600] text-white text-[9px] font-black flex items-center justify-center leading-none shrink-0"
                                >
                                  Jd
                                </span>
                                On Just Dial
                              </span>
                              <ExternalLink className="w-3.5 h-3.5 text-surface-400" />
                            </a>
                          </motion.div>
                        )}
                      </AnimatePresence>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Search Toggle */}
              <button
                id="search-toggle"
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                aria-label="Toggle medicine search"
              >
                <Search className="w-4.5 h-4.5" />
              </button>

              {/* Theme Toggle */}
              <button
                id="theme-toggle"
                onClick={toggleTheme}
                className="p-2 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                aria-label="Toggle dark mode"
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={theme}
                    initial={{ rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 90, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="block"
                  >
                    {theme === "dark" ? (
                      <Sun className="w-4.5 h-4.5 text-amber-400" />
                    ) : (
                      <Moon className="w-4.5 h-4.5" />
                    )}
                  </motion.span>
                </AnimatePresence>
              </button>

              {/* Call CTA */}
              <a
                href="tel:+917393970252"
                className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white rounded-xl gradient-bg hover:opacity-90 transition-opacity shadow-md"
              >
                <Phone className="w-4 h-4" />
                <span>Call Now</span>
              </a>

              {/* Mobile Menu Toggle */}
              <button
                id="mobile-menu-toggle"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="xl:hidden p-2 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                aria-label="Toggle mobile menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Search Dropdown */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden border-t"
              style={{ borderColor: "var(--card-border)" }}
            >
              <div className="max-w-2xl mx-auto px-4 py-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-500 dark:text-surface-400" />
                  <input
                    id="medicine-search"
                    type="text"
                    placeholder="Search medicines, health products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 text-sm text-surface-900 dark:text-surface-100 placeholder:text-surface-500 dark:placeholder:text-surface-400 rounded-xl border transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500"
                    style={{
                      background: "var(--card-bg)",
                      borderColor: "var(--card-border)",
                    }}
                    autoFocus
                  />
                </div>
                {filteredMeds.length > 0 && (
                  <div
                    className="mt-2 rounded-xl border divide-y max-h-48 overflow-y-auto"
                    style={{
                      background: "var(--card-bg)",
                      borderColor: "var(--card-border)",
                    }}
                  >
                    {filteredMeds.map((med) => (
                      <button
                        key={med}
                        className="w-full text-left px-4 py-2.5 text-sm font-medium text-surface-800 dark:text-surface-200 hover:bg-brand-50 dark:hover:bg-brand-900/20 hover:text-brand-700 dark:hover:text-brand-300 transition-colors flex items-center gap-3"
                        onClick={() => {
                          setSearchQuery(med);
                          setSearchOpen(false);
                          const contactSection = document.getElementById("contact");
                          if (contactSection) {
                            contactSection.scrollIntoView({ behavior: "smooth" });
                          }
                        }}
                      >
                        <Pill className="w-4 h-4 text-brand-500 shrink-0" />
                        {med}
                      </button>
                    ))}
                  </div>
                )}
                {searchQuery.length > 0 && filteredMeds.length === 0 && (
                  <p className="mt-3 text-sm text-center text-surface-700 dark:text-surface-300 font-medium">
                    Medicine not found? <a href="#contact" className="text-brand-600 dark:text-brand-400 font-semibold hover:underline" onClick={() => setSearchOpen(false)}>Contact us</a> for availability.
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40 xl:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 bottom-0 w-72 max-w-[85vw] z-50 xl:hidden shadow-2xl"
              style={{ background: "var(--card-bg)" }}
            >
              <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: "var(--card-border)" }}>
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shadow-sm overflow-hidden p-0.5 border border-surface-200 dark:border-surface-700">
                    <Image
                      src="/logo.jpg"
                      alt="Pal Medical Store"
                      width={32}
                      height={32}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm leading-tight text-surface-900 dark:text-white">Pal Medical</span>
                    <span className="text-[10px] font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider leading-none">Store</span>
                  </div>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-13rem)]">
                {navLinks.map(({ label, href }, i) => (
                  <div key={href}>
                    <motion.a
                      href={href}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavClick(href);
                      }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                        activeSection === href.replace("#", "")
                          ? "bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 font-bold"
                          : "text-surface-800 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-brand-600"
                      }`}
                    >
                      <ChevronDown className="w-4 h-4 -rotate-90" />
                      {label}
                    </motion.a>

                    {href === "#faq" && (
                      <div className="mt-1 space-y-1">
                        <Link
                          href="/compliance"
                          id="mobile-nav-compliance-btn"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-surface-800 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-brand-600 transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                          Pharmacy Compliance
                        </Link>

                        <Link
                          href="/products"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-surface-800 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-brand-600 transition-colors"
                        >
                          <Pill className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                          Medicine Availability
                        </Link>

                        <Link
                          href="/pharmacist"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-surface-800 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-brand-600 transition-colors"
                        >
                          <UserCheck className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                          Registered Pharmacist
                        </Link>

                        <a
                          href={GREXA_WEBSITE_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          id="mobile-nav-website-btn"
                          onClick={() => setMobileOpen(false)}
                          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-surface-800 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-brand-600 transition-colors"
                        >
                          <span className="flex items-center gap-3">
                            <Globe className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                            Website
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-surface-400" />
                        </a>

                        <button
                          type="button"
                          id="mobile-nav-review-btn"
                          aria-expanded={mobileReviewOpen}
                          onClick={() => setMobileReviewOpen((prev) => !prev)}
                          className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-surface-800 dark:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-brand-600 transition-colors cursor-pointer"
                        >
                          <span className="flex items-center gap-3">
                            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                            Review Us
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${
                              mobileReviewOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        <AnimatePresence>
                          {mobileReviewOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden pl-4 space-y-1 mt-1"
                            >
                              <a
                                href={GOOGLE_REVIEW_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  setMobileReviewOpen(false);
                                  setMobileOpen(false);
                                }}
                                className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-surface-700 dark:text-surface-200 hover:bg-brand-50 dark:hover:bg-surface-800 transition-colors"
                              >
                                <span className="flex items-center gap-2.5">
                                  <svg
                                    className="w-4 h-4 shrink-0"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                  >
                                    <path
                                      fill="#4285F4"
                                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                                    />
                                    <path
                                      fill="#34A853"
                                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14A11.995 11.995 0 0 0 12 24Z"
                                    />
                                    <path
                                      fill="#FBBC05"
                                      d="M5.28 14.24A7.2 7.2 0 0 1 4.9 12c0-.78.14-1.54.38-2.24V6.62H1.29A11.995 11.995 0 0 0 0 12c0 1.92.46 3.74 1.29 5.38l3.99-3.14Z"
                                    />
                                    <path
                                      fill="#EA4335"
                                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.62l3.99 3.14C6.23 6.86 8.88 4.75 12 4.75Z"
                                    />
                                  </svg>
                                  On Google
                                </span>
                                <ExternalLink className="w-3.5 h-3.5 text-surface-400" />
                              </a>
                              <a
                                href={JUSTDIAL_REVIEW_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  setMobileReviewOpen(false);
                                  setMobileOpen(false);
                                }}
                                className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-surface-700 dark:text-surface-200 hover:bg-brand-50 dark:hover:bg-surface-800 transition-colors"
                              >
                                <span className="flex items-center gap-2.5">
                                  <span
                                    aria-hidden="true"
                                    className="w-4 h-4 rounded-sm bg-[#FF6600] text-white text-[9px] font-black flex items-center justify-center leading-none shrink-0"
                                  >
                                    Jd
                                  </span>
                                  On Just Dial
                                </span>
                                <ExternalLink className="w-3.5 h-3.5 text-surface-400" />
                              </a>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-4 border-t space-y-2.5" style={{ borderColor: "var(--card-border)" }}>
                <Link
                  href="/admin/login"
                  id="mobile-admin-login-btn"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-semibold rounded-xl border border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors"
                >
                  <Lock className="w-4 h-4" />
                  Admin Login
                </Link>
                <a
                  href="tel:+917393970252"
                  className="flex items-center justify-center gap-2 w-full px-4 py-3 text-sm font-semibold text-white rounded-xl gradient-bg shadow-md"
                >
                  <Phone className="w-4 h-4" />
                  Call Now
                </a>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
