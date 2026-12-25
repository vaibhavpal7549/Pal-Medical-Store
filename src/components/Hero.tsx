"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import {
  Phone,
  MapPin,
  ArrowDown,
  ShieldCheck,
  Clock,
  Truck,
  Star,
  ChevronDown,
  ExternalLink,
  Globe,
} from "lucide-react";
import { WhatsAppIcon } from "./WhatsAppIcon";

const badges = [
  { icon: ShieldCheck, label: "100% Genuine" },
  { icon: Clock, label: "Open Daily" },
  { icon: Truck, label: "Home Delivery" },
];

const GOOGLE_REVIEW_URL = "https://gbp.grexa.ai/google-review-qr/16936";
const JUSTDIAL_REVIEW_URL = "https://jsdl.in/DT-99WFS9JXWGD_BIZQR";
const GREXA_WEBSITE_URL = "https://pal-medical-store.grexa.site/";

export default function Hero() {
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const reviewMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        reviewMenuRef.current &&
        !reviewMenuRef.current.contains(event.target as Node)
      ) {
        setIsReviewOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsReviewOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <section
      id="home"
      className="relative min-h-[calc(100svh-6rem)] lg:min-h-[calc(100svh-6.5rem)] flex items-center overflow-hidden"
    >
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/pharmacy-hero.png"
          alt="Pal Medical Store — Modern pharmacy interior"
          fill
          className="object-cover"
          priority
          quality={90}
          sizes="100vw"
        />
        <div
          className="absolute inset-0"
          style={{ background: "var(--hero-overlay)" }}
        />
        {/* Decorative pattern overlay */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 sm:py-24 lg:py-32 w-full">
        <div className="max-w-5xl">
          {/* Trust Badges */}
          <div className="flex flex-wrap gap-2 sm:gap-3 mb-6 sm:mb-8">
            {badges.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-medium"
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {label}
              </div>
            ))}
          </div>

          {/* Heading */}
          <h1 className="max-w-3xl text-3xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-white leading-[1.12] tracking-tight">
            Your Trusted{" "}
            <span className="relative">
              <span className="relative z-10">Pharmacy</span>
              <span className="absolute bottom-1 sm:bottom-2 left-0 right-0 h-2.5 sm:h-3 bg-white/20 rounded-sm -z-0" />
            </span>{" "}
            Partner
          </h1>

          {/* Subheading */}
          <p className="mt-4 sm:mt-6 text-base sm:text-xl text-white/85 max-w-2xl leading-relaxed">
            Providing Genuine Medicines &amp; Healthcare Products with Care and
            Trust. Your health is our priority at Pal Medical Store, Jaunpur.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 sm:mt-10 flex flex-wrap gap-3 sm:gap-4">
            <a
              href="tel:+917393970252"
              id="hero-call-btn"
              className="inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 bg-white text-brand-700 font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all duration-300 text-sm sm:text-base whitespace-nowrap"
            >
              <Phone className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              Call Now
            </a>
            <a
              href="https://wa.me/917393970252?text=Hi%20Pal%20Medical%20Store%2C%20I%20need%20some%20medicines."
              target="_blank"
              rel="noopener noreferrer"
              id="hero-whatsapp-btn"
              className="inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 bg-[#25D366] text-white font-bold rounded-2xl shadow-xl hover:shadow-2xl hover:bg-[#20ba59] hover:scale-[1.02] transition-all duration-300 text-sm sm:text-base border border-white/20 whitespace-nowrap"
            >
              <WhatsAppIcon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              WhatsApp Us
            </a>
            {/* Review Us Dropdown */}
            <div className="relative" ref={reviewMenuRef}>
              <button
                type="button"
                id="hero-review-btn"
                aria-haspopup="menu"
                aria-expanded={isReviewOpen}
                onClick={() => setIsReviewOpen((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 bg-white/15 text-white font-bold rounded-2xl backdrop-blur-md border border-amber-300/60 hover:bg-white/25 hover:border-amber-300 hover:scale-[1.02] transition-all duration-300 text-sm sm:text-base shadow-lg cursor-pointer whitespace-nowrap"
              >
                <Star className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 fill-amber-300 shrink-0" />
                Review Us
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${
                    isReviewOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isReviewOpen && (
                  <motion.div
                    role="menu"
                    aria-label="Review options"
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute left-0 mt-2.5 w-56 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-700 shadow-2xl p-1.5 z-30"
                  >
                    <a
                      href={GOOGLE_REVIEW_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      role="menuitem"
                      id="hero-review-google-link"
                      onClick={() => setIsReviewOpen(false)}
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
                      id="hero-review-justdial-link"
                      onClick={() => setIsReviewOpen(false)}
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

            <a
              href={GREXA_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              id="hero-website-btn"
              className="inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 bg-white/15 text-white font-bold rounded-2xl backdrop-blur-md border border-white/30 hover:bg-white/25 hover:scale-[1.02] transition-all duration-300 text-sm sm:text-base shadow-lg whitespace-nowrap"
            >
              <Globe className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              Website
            </a>
            <a
              href="https://www.google.com/maps/place/Pal+Medical+Store/@26.0374607,82.5171226,17z/data=!3m1!4b1!4m6!3m5!1s0x399067c1e5d490af:0x34bd9d6d7ca43a89!8m2!3d26.0374608!4d82.5219935!16s%2Fg%2F11h4_zzhpk?entry=ttu&g_ep=EgoyMDI2MDYxMC4wIKXMDSoASAFQAw%3D%3D"
              target="_blank"
              rel="noopener noreferrer"
              id="hero-directions-btn"
              className="inline-flex items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 bg-white/15 text-white font-bold rounded-2xl backdrop-blur-md border border-white/30 hover:bg-white/25 hover:scale-[1.02] transition-all duration-300 text-sm sm:text-base shadow-lg whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              Get Directions
            </a>
          </div>

          {/* Stats */}
          <div className="mt-10 sm:mt-14 grid grid-cols-3 gap-3 sm:gap-6 max-w-md">
            {[
              { value: "15+", label: "Years Experience" },
              { value: "10K+", label: "Happy Customers" },
              { value: "5K+", label: "Medicines Available" },
            ].map(({ value, label }) => (
              <div key={label} className="text-center">
                <div className="text-2xl sm:text-3xl font-extrabold text-white">
                  {value}
                </div>
                <div className="text-[11px] sm:text-sm text-white/80 font-medium mt-1 leading-tight">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Soft gradient fade into the next section */}
      <div
        className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
        style={{
          background: "linear-gradient(to top, var(--section-alt-bg), transparent)",
        }}
      />

      {/* Scroll indicator */}
      <div className="hidden sm:block absolute bottom-6 lg:bottom-8 left-1/2 -translate-x-1/2 z-10">
        <motion.a
          href="#about"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("about")?.scrollIntoView({ behavior: "smooth" });
          }}
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex flex-col items-center gap-2 text-white/70 hover:text-white transition-colors"
        >
          <span className="text-xs font-semibold tracking-wider uppercase">
            Scroll Down
          </span>
          <ArrowDown className="w-4 h-4" />
        </motion.a>
      </div>
    </section>
  );
}
