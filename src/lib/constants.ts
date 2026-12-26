export const STORE_DEFAULTS = {
  storeName: "Pal Medical Store",
  tagline: "Your Health, Our Priority.",
  address:
    "Pal Medical Store, Shahganj Road, Patti Narendrapur, Jaunpur, Uttar Pradesh, 223102, India",
  phone: "+91 73939 70252",
  phoneRaw: "+917393970252",
  email: "palmedicalstore98390gh@gmail.com",
  openingHours: "Mon – Sun: 06:00 AM – 10:00 PM",
  websiteUrl:
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://pal-medical-store.vercel.app",
  googleReviewUrl: "https://gbp.grexa.ai/google-review-qr/16936",
  justDialReviewUrl: "https://jsdl.in/DT-99WFS9JXWGD_BIZQR",
  grexaWebsiteUrl: "https://pal-medical-store.grexa.site/",
  googleMapsUrl:
    "https://www.google.com/maps/place/Pal+Medical+Store/@26.0374607,82.5171226,17z/data=!3m1!4b1!4m6!3m5!1s0x399067c1e5d490af:0x34bd9d6d7ca43a89!8m2!3d26.0374608!4d82.5219935!16s%2Fg%2F11h4_zzhpk?entry=ttu&g_ep=EgoyMDI2MDYxMC4wIKXMDSoASAFQAw%3D%3D",
  availabilityNotice:
    "Medicine availability is subject to confirmation at the store. Please contact Pal Medical Store before visiting.",
} as const;

export const ADMIN_ROLES = [
  "SUPERADMIN",
  "INVENTORY_MANAGER",
  "CONTENT_MANAGER",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const MEDICINE_CATEGORIES = [
  "Prescription Medicines",
  "OTC Medicines",
  "Vitamins & Supplements",
  "Personal Care",
  "Baby Care",
  "Diabetes Care",
  "Cardiac Care",
  "Gastrointestinal",
  "Antibiotics",
  "First Aid & Wound Care",
  "Healthcare Devices",
  "Ayurvedic & Herbal",
  "Other",
] as const;

export const DOSAGE_FORMS = [
  "Tablet",
  "Capsule",
  "Syrup",
  "Suspension",
  "Injection",
  "Drops",
  "Ointment",
  "Cream",
  "Gel",
  "Powder",
  "Sachet",
  "Inhaler",
  "Spray",
  "Device",
  "Other",
] as const;

export const LICENCE_FORM_TYPES = [
  "Form 20 (Retail Drug Licence - Non-Biological)",
  "Form 21 (Retail Drug Licence - Biological)",
  "Form 20B (Wholesale - Non-Biological)",
  "Form 21B (Wholesale - Biological)",
  "Form 20C (Homoeopathic)",
  "Form 20F (Schedule X)",
  "Other Applicable Form",
] as const;

export const COMPLIANCE_CLAIMS_TO_VERIFY = [
  {
    claim: "15+ Years Experience / Since 2009 vs Since 2010",
    location: "Hero.tsx, layout.tsx metadata, About.tsx, Footer.tsx",
    note: "Metadata says 'since 2009', while About & Footer say 'since 2010'. Confirm exact establishment year from drug licence / registration certificate.",
  },
  {
    claim: "Opening Hours: 06:00 AM–10:00 PM vs 08:00–22:00",
    location: "TopBar/Contact vs layout.tsx JSON-LD",
    note: "JSON-LD structured data lists 08:00–22:00 and postal code 222001, whereas visible UI lists 06:00 AM–10:00 PM and 223102. Reconcile structured data after confirmation.",
  },
  {
    claim: "10K+ Happy Customers & 5K+ Medicines Available",
    location: "Hero.tsx, Products.tsx",
    note: "Verify actual SKU counts against published inventory database and confirm historical customer estimates before citing as factual claims.",
  },
  {
    claim: "100% Genuine / Certified & Licensed",
    location: "Hero.tsx, About.tsx, WhyChooseUs.tsx, FAQ.tsx",
    note: "Back these statements with verified Form 20/21 drug licence details and registered pharmacist registration entered in Admin → Licences & Pharmacist.",
  },
  {
    claim: "Free Home Delivery above ₹500 & Same-Day Delivery",
    location: "WhyChooseUs.tsx, FAQ.tsx, Services.tsx",
    note: "Confirm local delivery compliance under the Drugs and Cosmetics Act, 1940 & Rules, 1945 (prescription verification before dispensing) and UP FSDA guidance. No online checkout has been added.",
  },
  {
    claim: "Pharmacist Consultation & WhatsApp Medicine Inquiry",
    location: "WhyChooseUs.tsx, Contact.tsx, Hero.tsx",
    note: "Ensure Schedule H / H1 / X prescription drugs are only dispensed in-person or strictly upon valid prescription verification by a registered pharmacist.",
  },
  {
    claim: "Customer Testimonials (Elfsight Widget)",
    location: "Reviews.tsx",
    note: "Confirm reviews pulled via third-party widget correspond to the genuine Google Business Profile of Pal Medical Store.",
  },
] as const;

export const ALLOWED_PHOTO_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export const MAX_PHOTO_BYTES = 1 * 1024 * 1024; // 1 MB
export const MAX_DOCUMENT_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_UPLOAD_ROWS = 5000;
export const COOKIE_NAME = "pms_admin_token";
