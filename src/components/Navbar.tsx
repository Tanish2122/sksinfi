"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  Phone,
  Menu as MenuIcon,
  X as CloseIcon,
  ArrowRight
} from "lucide-react";

interface NavbarProps {
  onOpenEnquiry?: (category?: string, product?: string) => void;
}

interface NavItem {
  label: string;
  href: string;
  disableParentNav?: boolean;
  columns?: number;
  dropdownWidth?: string;
  dropdownAlign?: "left" | "right";
  bannerBadge?: string;
  subtitle?: string;
  children?: { label: string; href: string }[];
}

const NAV_ITEMS: NavItem[] = [
  {
    label: "ABOUT US",
    href: "/about"
  },
  {
    label: "MSME",
    href: "/msme",
    columns: 2,
    dropdownWidth: "580px",
    subtitle: "MSME Capital & Growth Solutions",
    bannerBadge: "Strategic Advisory",
    children: [
      { label: "MSME For India", href: "/msme" },
      { label: "Why SKS INFI", href: "/#why-sks-infi" },
      { label: "MSME Financial Solutions", href: "/msme/financial-solutions" },
      { label: "MSME Registration", href: "/msme/registration" },
      { label: "MSME Subsidy and Intertive Schemes", href: "/msme/subsidy-schemes" },
      { label: "MSME IPO & Listing", href: "/msme/ipo-listing" },
      { label: "Invoice Discounting", href: "/msme/invoice-discounting" },
      { label: "MSME Growth & Bussiness Solutions", href: "/msme/growth-solutions" },
      { label: "MSME Venture Capital & Private Equity", href: "/msme/venture-capital" },
      { label: "CGTSME & MSME", href: "/msme/cgtmse" }
    ]
  },
  {
    label: "NRI DESK",
    href: "/sksinfi_nri",
    subtitle: "Global NRI Advisory Services",
    children: [
      { label: "SKS INFI & NRI", href: "/sksinfi_nri" },
      { label: "Home Loan", href: "/home_loan" },
      { label: "Mutual Funds", href: "/mutual_funds" },
      { label: "Bonds and G-Sec", href: "/govt-securities" },
      { label: "Term Insurance", href: "/term" },
      { label: "Health Insurance", href: "/health" }
    ]
  },
  {
    label: "LOAN",
    href: "/loan",
    columns: 2,
    dropdownWidth: "565px",
    subtitle: "Loan (Associated with 95+ Banks)",
    children: [
      { label: "SKSINFI & Loan", href: "/loan" },
      { label: "Home Loan", href: "/home_loan" },
      { label: "Loan Against Property", href: "/lap" },
      { label: "Personal Loan", href: "/personal-loan" },
      { label: "Business Loan", href: "/business-loan" },
      { label: "Machinery Loan", href: "/machinery-loan" },
      { label: "Education Loan", href: "/education" },
      { label: "New Car Loan", href: "/car" },
      { label: "Used Car Loan", href: "/used-car-loan" },
      { label: "Commercial Vehicle", href: "/commercial_vehicle" },
      { label: "Commercial Equipment Loan", href: "/commercial-equipment-loan" }
    ]
  },
  {
    label: "REAL ESTATE",
    href: "/real_estate",
    subtitle: "Premium Jaipur & Rajasthan Properties",
    children: [
      { label: "Why Jaipur", href: "/why-jaipur" },
      { label: "SKS INFI & Real Estate", href: "/sksinfi-real-estate" },
      { label: "Residential", href: "/residential" },
      { label: "Commercial", href: "/commercial" },
      { label: "Industrial", href: "/industrial" },
      { label: "Farm House", href: "/farm_house" },
      { label: "Open Land", href: "/open_land" }
    ]
  },
  {
    label: "INVESTMENT",
    href: "/why_investment",
    disableParentNav: true,
    dropdownWidth: "325px",
    subtitle: "Wealth Creation & Portfolio Management",
    children: [
      { label: "Why Investment", href: "/why_investment" },
      { label: "Mutual Fund & SIP", href: "/mutual_funds" },
      { label: "G-Secs & Bonds", href: "/govt-securities" },
      { label: "NCD & Fixed Deposit", href: "/ncd" },
      { label: "Unlisted Shares", href: "/unlisted_shares" },
      { label: "Equity", href: "/equity_demat" }
    ]
  },
  {
    label: "INSURANCE",
    href: "/insurance",
    columns: 2,
    dropdownWidth: "560px",
    subtitle: "Comprehensive Risk Protection",
    children: [
      { label: "Why Insurance", href: "/why_insurance" },
      { label: "Health Insurance", href: "/health" },
      { label: "Life Insurance", href: "/life" },
      { label: "Term Insurance", href: "/term" },
      { label: "Travel Insurance", href: "/travel" },
      { label: "General Insurance", href: "/general-insurance" },
      { label: "Factory Insurance", href: "/factory" },
      { label: "Property Insurance", href: "/property" },
      { label: "Stock Insurance", href: "/stock-insurance" },
      { label: "Workmen Insurance", href: "/workmen-insurance" }
    ]
  },
  {
    label: "Tax & Compliances",
    href: "/accountstax",
    columns: 2,
    dropdownWidth: "560px",
    dropdownAlign: "right",
    subtitle: "Tax Planning, Corporate Setup & Compliances",
    children: [
      { label: "Accounts", href: "/accounts" },
      { label: "Taxation", href: "/taxation" },
      { label: "GST Registration", href: "/gst" },
      { label: "ITR & Audit", href: "/itr" },
      { label: "Litigation", href: "/litigation" },
      { label: "Firm & Company Set-up", href: "/firm-company-setup" },
      { label: "Statutory Compliances", href: "/statutory-compliances" },
      { label: "Insolvency Audit", href: "/insolvency-audit" },
      { label: "Insolvency Compliances", href: "/insolvency-compliances" }
    ]
  },
  {
    label: "CONTACT US",
    href: "/contact"
  }
];

export default function Navbar({ onOpenEnquiry }: NavbarProps = {}) {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mobileExpanded, setMobileExpanded] = useState<Record<string, boolean>>({});

  const dropdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Detect scroll for subtle elevation shadow
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 25) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setActiveDropdown(null);
  }, [pathname]);

  const handleMouseEnter = (label: string) => {
    if (dropdownTimerRef.current) {
      clearTimeout(dropdownTimerRef.current);
    }
    setActiveDropdown(label);
  };

  const handleMouseLeave = () => {
    dropdownTimerRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 120);
  };

  const toggleMobileAccordion = (label: string) => {
    setMobileExpanded((prev) => ({
      ...prev,
      [label]: !prev[label]
    }));
  };

  const isItemActive = (item: NavItem) => {
    if (pathname === item.href) return true;
    if (item.children) {
      return item.children.some(
        (child) => pathname === child.href || pathname === child.href.split("#")[0]
      );
    }
    return false;
  };

  return (
    <>
      <div
        id="sks-navbar-wrapper"
        style={{
          position: "sticky",
          top: 0,
          zIndex: 1000
        }}
        className="w-full"
      >
        {/* ================= 1. TOP ANNOUNCEMENT & UTILITY BAR ================= */}
        <div
          id="sks-top-bar"
        style={{
          backgroundColor: "#003840",
          borderBottom: "1px solid rgba(255, 255, 255, 0.08)"
        }}
        className="w-full relative z-30 text-white font-sans text-xs overflow-hidden"
      >
        {/* Decorative Golden Swoosh Curves (Left Edge - hidden on small mobile to avoid text collision) */}
        <div className="hidden sm:block absolute left-0 top-0 bottom-0 w-[110px] pointer-events-none overflow-hidden select-none z-0">
          <svg
            viewBox="0 0 110 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full object-cover"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="goldLeftRibbon" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#e2ab39" />
                <stop offset="35%" stopColor="#f5cb68" />
                <stop offset="70%" stopColor="#d69a25" />
                <stop offset="100%" stopColor="#b88320" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="goldLeftGlow" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffd885" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#d69a25" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M -5 45 C 20 38, 50 18, 105 -8 C 75 12, 35 35, -5 45 Z" fill="url(#goldLeftRibbon)" />
            <path d="M -5 42 C 22 34, 55 16, 100 -6" stroke="url(#goldLeftGlow)" strokeWidth="1.6" />
            <path d="M -5 36 C 25 30, 60 12, 90 -6" stroke="#f5cb68" strokeWidth="1" strokeOpacity="0.75" />
            <path d="M 5 44 C 30 35, 65 20, 85 2" stroke="#e2ab39" strokeWidth="0.75" strokeOpacity="0.6" />
          </svg>
        </div>

        {/* Decorative Golden Swoosh Curves (Right Edge - hidden on small mobile) */}
        <div className="hidden sm:block absolute right-0 top-0 bottom-0 w-[110px] pointer-events-none overflow-hidden select-none z-0">
          <svg
            viewBox="0 0 110 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full object-cover"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="goldRightRibbon" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#e2ab39" />
                <stop offset="35%" stopColor="#f5cb68" />
                <stop offset="70%" stopColor="#d69a25" />
                <stop offset="100%" stopColor="#b88320" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="goldRightGlow" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ffd885" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#d69a25" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M 115 -5 C 90 2, 60 22, 5 48 C 35 28, 75 5, 115 -5 Z" fill="url(#goldRightRibbon)" />
            <path d="M 115 -2 C 88 6, 55 24, 10 46" stroke="url(#goldRightGlow)" strokeWidth="1.6" />
            <path d="M 115 4 C 85 10, 50 28, 20 46" stroke="#f5cb68" strokeWidth="1" strokeOpacity="0.75" />
            <path d="M 105 -4 C 80 5, 45 20, 25 38" stroke="#e2ab39" strokeWidth="0.75" strokeOpacity="0.6" />
          </svg>
        </div>

        <div
          style={{ maxWidth: "1380px", minHeight: "38px" }}
          className="w-full mx-auto px-3 sm:px-6 lg:px-8 sm:pl-10 lg:pl-12 flex items-center justify-between gap-2 sm:gap-3 relative z-10 py-1 sm:py-1.5"
        >
          {/* Left: NRI 24/7 Helpline & Mobile/Tablet Auspicious Emblems */}
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="flex lg:hidden items-center gap-1 mr-1 shrink-0" title="परस्परोपग्रहो जीवानाम् • जय जिनेंद्र">
              <div className="bg-white px-1 py-0.5 rounded shadow-xs flex items-center">
                <img
                  src="/img/jain-symbol.jpg"
                  style={{ height: "18px", width: "auto", objectFit: "contain" }}
                  height={18}
                  alt="परस्परोपग्रहो जीवानाम्"
                />
              </div>
              <div className="bg-white p-[1px] rounded-full flex items-center shadow-xs">
                <img
                  src="/img/jai-jinendra-round.png"
                  style={{ height: "18px", width: "18px", objectFit: "cover", borderRadius: "9999px" }}
                  height={18}
                  width={18}
                  alt="जय जिनेंद्र"
                />
              </div>
            </div>
            <span
              style={{ color: "#ffffff" }}
              className="text-[11px] sm:text-[12.5px] font-normal whitespace-nowrap"
            >
              <span className="hidden xl:inline">24/7 Service Available to NRI:</span>
              <span className="hidden min-[430px]:inline xl:hidden">24/7 NRI:</span>
            </span>
            <a
              href="tel:+919928593122"
              style={{ color: "#ffffff", textDecoration: "none" }}
              className="hover:text-[#f5cb68] font-bold text-[11.5px] sm:text-[12.5px] inline-flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap ml-0.5"
            >
              <Phone className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#e2ab39] shrink-0" />
              <span>+91 99285 93122</span>
            </a>
            <span className="text-white/35 ml-4 lg:ml-7 hidden md:inline select-none font-light">|</span>
          </div>

          {/* Center: Auspicious Jain Emblems (Desktop >= 1024px) */}
          <div className="hidden lg:flex items-center justify-center shrink-0">
            <div
              title="परस्परोपग्रहो जीवानाम् • जय जिनेंद्र"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.08)",
                border: "1px solid rgba(255, 216, 133, 0.35)",
                boxShadow: "0 1px 4px rgba(0, 0, 0, 0.2)"
              }}
              className="px-2.5 py-0.5 rounded-full inline-flex items-center gap-2 transition-all hover:bg-white/12"
            >
              <div className="bg-white px-1 py-0.5 rounded flex items-center shadow-xs" title="परस्परोपग्रहो जीवानाम्">
                <img
                  src="/img/jain-symbol.jpg"
                  style={{ height: "22px", width: "auto", objectFit: "contain" }}
                  height={22}
                  alt="परस्परोपग्रहो जीवानाम्"
                />
              </div>
              <span
                style={{
                  color: "#ffd885",
                  textShadow: "0 1px 2px rgba(0, 0, 0, 0.5)"
                }}
                className="text-[11px] lg:text-[11.5px] font-bold tracking-wide select-none"
              >
                परस्परोपग्रहो जीवानाम्
              </span>
              <div className="bg-white p-[1px] rounded-full flex items-center shadow-xs ml-0.5" title="जय जिनेंद्र">
                <img
                  src="/img/jai-jinendra-round.png"
                  style={{ height: "22px", width: "22px", objectFit: "cover", borderRadius: "9999px" }}
                  height={22}
                  width={22}
                  alt="जय जिनेंद्र"
                />
              </div>
            </div>
          </div>

          {/* Right Mobile Shortcut: Direct WhatsApp Pill */}
          <a
            href="https://wa.me/919928529222?text=Hello%20SKS%20INFI%2C%20I%20would%20like%20to%20inquire%20about%20financial%20services"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            style={{ textDecoration: "none" }}
            className="flex sm:hidden items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-[#25D366] text-[#25D366] hover:text-white transition-all text-[11px] font-bold border border-white/15 shrink-0"
          >
            <i className="fab fa-whatsapp text-xs text-[#25D366]"></i>
            <span className="text-white/95 font-medium text-[10.5px]">WhatsApp</span>
          </a>

          {/* Right Desktop: Secondary Links & Flat Social Media Icons */}
          <div className="hidden sm:flex items-center gap-3 sm:gap-4 shrink-0">
            <div className="sks-top-nav hidden lg:flex items-center gap-2.5 lg:gap-3 text-[11.5px] sm:text-xs">
              <Link
                href="/partner-with-us"
                style={{ color: "#ffffff", textDecoration: "none" }}
                className="hover:text-[#f5cb68] font-semibold transition-colors duration-200 whitespace-nowrap"
              >
                BECOME OUR PARTNER
              </Link>
              <span className="text-white/35 select-none font-light">|</span>
              <Link
                href="/blogs"
                style={{ color: "#e2ab39", textDecoration: "none" }}
                className="hover:text-white font-bold transition-colors duration-200 whitespace-nowrap"
              >
                Blog
              </Link>
              <span className="text-white/35 select-none font-light">|</span>
            </div>

            {/* Flat Social Icons */}
            <div className="flex items-center gap-3.5 text-white">
              <a
                href="https://www.facebook.com/profile.php?id=61580467109664"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                style={{ color: "#ffffff", textDecoration: "none" }}
                className="hover:text-[#f5cb68] transition-colors duration-150 text-[12.5px] flex items-center justify-center"
              >
                <i className="fab fa-facebook-f"></i>
              </a>
              <a
                href="https://www.instagram.com/sksinfi"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                style={{ color: "#ffffff", textDecoration: "none" }}
                className="hover:text-[#f5cb68] transition-colors duration-150 text-[12.5px] flex items-center justify-center"
              >
                <i className="fab fa-instagram"></i>
              </a>
              <a
                href="https://www.youtube.com/@sksinfi"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                style={{ color: "#ffffff", textDecoration: "none" }}
                className="hover:text-[#f5cb68] transition-colors duration-150 text-[12.5px] flex items-center justify-center"
              >
                <i className="fab fa-youtube"></i>
              </a>
              <a
                href="https://www.linkedin.com/in/sksinfi/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                style={{ color: "#ffffff", textDecoration: "none" }}
                className="hover:text-[#f5cb68] transition-colors duration-150 text-[12.5px] flex items-center justify-center"
              >
                <i className="fab fa-linkedin-in"></i>
              </a>
              <a
                href="https://x.com/infi_sks"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X Twitter"
                style={{ color: "#ffffff", textDecoration: "none" }}
                className="hover:text-[#f5cb68] transition-colors duration-150 text-[12.5px] flex items-center justify-center"
              >
                <i className="fa-brands fa-x-twitter"></i>
              </a>
              <a
                href="https://www.google.com/search?sca_esv=1a73dd2439b22e8b&sxsrf=AKL5yDiSx1k2AP034JvjVFlEc5Iyhmba6w:1794722001009&q=sks+infi+jaipur+reviews&si=AE1YtOqu-FqC0k5URYML-DLmSNmCJ-h2DaZ4dTodKoIRJsEpjBWvGqnoNtedPtCb_y7nS3P4DsU_xiwXD9O5EXjjjAfIMUqYKiiVQqmgDAL-KEU_TdPG30XDoYTqjp08l9pmilsE30YX&sa=X&ved=2ahUKEwi6rty6pImYAxWibWwGHUAuCoQQyNoBKAB6BAg1EAA&ictx=1&biw=1920&bih=957&dpr=1"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Google Reviews"
                title="Google Reviews"
                style={{ color: "#ffffff", textDecoration: "none" }}
                className="hover:text-[#f5cb68] transition-colors duration-150 text-[12.5px] flex items-center justify-center"
              >
                <i className="fab fa-google"></i>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 2. MAIN NAVIGATION (OVAL PILL JUST LIKE APNARUPEE) ================= */}
      <header
        id="sks-main-header"
        style={{
          backgroundColor: "transparent",
          padding: isScrolled ? "8px 16px" : "12px 20px",
          transition: "padding 0.25s ease"
        }}
        className="w-full font-sans transition-all duration-200"
      >
        <div
          id="sks-navbar-oval-container"
          style={{
            maxWidth: "1220px",
            backgroundColor: "#ffffff",
            borderRadius: "60px",
            boxShadow: isScrolled
              ? "0 12px 35px rgba(0, 56, 64, 0.16), 0 3px 8px rgba(0, 0, 0, 0.05)"
              : "0 8px 28px rgba(0, 56, 64, 0.11), 0 2px 6px rgba(0, 0, 0, 0.03)",
            border: "1.5px solid rgba(9, 75, 87, 0.14)",
            padding: isScrolled ? "0 22px 0 24px" : "0 26px 0 28px",
            transition: "all 0.25s ease"
          }}
          className="w-full mx-auto"
        >
          <div
            style={{
              height: isScrolled ? "54px" : "60px",
              minHeight: isScrolled ? "54px" : "60px",
              transition: "height 0.25s ease, min-height 0.25s ease"
            }}
            className="flex items-center justify-between gap-2 sm:gap-3 xl:gap-3.5"
          >
            {/* Left: Brand Logo & Tagline with subtle vertical divider */}
            <div className="flex items-center shrink-0">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  if (window.location.pathname === "/") {
                    window.location.reload();
                  } else {
                    window.location.assign("/");
                  }
                }}
                className="inline-flex items-center shrink-0 no-underline cursor-pointer"
              >
                <img
                  src="/img/sksl.jpg"
                  alt="SKS INFI - MSME | LOAN | INVESTMENT"
                  style={{
                    height: isScrolled ? "38px" : "44px",
                    maxHeight: "48px",
                    width: "auto",
                    objectFit: "contain",
                    transition: "height 0.25s ease"
                  }}
                  className="block max-w-[135px] sm:max-w-[165px] xl:max-w-[185px]"
                />
              </a>
              {/* Vertical gold divider after logo (Desktop xl only) */}
              <div
                style={{
                  width: "1.5px",
                  height: "24px",
                  backgroundColor: "#b7832f",
                  marginLeft: "12px",
                  marginRight: "12px"
                }}
                className="hidden xl:block shrink-0"
              />
            </div>

            {/* Desktop Navigation Links (Evenly distributed with generous spacing) */}
            <nav
              className="sks-desktop-nav hidden xl:flex items-center justify-between flex-1 gap-2 xl:gap-2.5 2xl:gap-4 flex-nowrap pl-2"
              style={{
                alignItems: "center",
                flexWrap: "nowrap"
              }}
            >
              {NAV_ITEMS.map((item) => {
                const isContact = item.label === "CONTACT US";
                const hasChildren = item.children && item.children.length > 0;
                const isTwoCols = item.columns === 2;
                const isOpen = activeDropdown === item.label;

                if (isContact) {
                  return (
                    <div key={item.label} className="relative py-1 shrink-0 flex items-center">
                      <Link
                        href={item.href}
                        style={{
                          backgroundColor: "#003840",
                          color: "#ffffff",
                          textDecoration: "none",
                          whiteSpace: "nowrap",
                          boxShadow: "0 2px 8px rgba(0, 56, 64, 0.25)",
                          fontSize: "12.5px",
                          letterSpacing: "0.03em",
                          fontWeight: 600,
                          padding: "6px 18px",
                          borderRadius: "9999px"
                        }}
                        className="sks-main-nav-link relative inline-flex items-center justify-center uppercase hover:bg-[#b7832f] active:scale-95 transition-all duration-200"
                      >
                        <span>CONTACT US</span>
                      </Link>
                    </div>
                  );
                }

                return (
                  <div
                    key={item.label}
                    className="relative group py-1 shrink-0 flex items-center"
                    onMouseEnter={() => hasChildren && handleMouseEnter(item.label)}
                    onMouseLeave={() => hasChildren && handleMouseLeave()}
                  >
                    {item.disableParentNav ? (
                      <button
                        type="button"
                        onClick={() => hasChildren && setActiveDropdown(isOpen ? null : item.label)}
                        style={{
                          color: "#003840",
                          textDecoration: "none",
                          whiteSpace: "nowrap",
                          fontSize: "12.5px",
                          letterSpacing: "0.02em",
                          fontWeight: 600,
                          padding: "6px 6px",
                          background: "transparent",
                          border: "none",
                          cursor: "pointer"
                        }}
                        className="sks-main-nav-link relative inline-flex items-center gap-1 uppercase hover:text-[#b7832f] transition-colors duration-150"
                      >
                        <span style={{ whiteSpace: "nowrap" }}>{item.label}</span>
                        {hasChildren && (
                          <ChevronDown
                            className={`w-3 h-3 transition-transform duration-200 shrink-0 stroke-[2.2] ${
                              isOpen
                                ? "rotate-180 text-[#b7832f]"
                                : "text-[#003840] group-hover:text-[#b7832f]"
                            }`}
                          />
                        )}
                      </button>
                    ) : (
                      <Link
                        href={item.href}
                        style={{
                          color: "#003840",
                          textDecoration: "none",
                          whiteSpace: "nowrap",
                          fontSize: "12.5px",
                          letterSpacing: "0.02em",
                          fontWeight: 600,
                          padding: "6px 6px"
                        }}
                        className="sks-main-nav-link relative inline-flex items-center gap-1 uppercase hover:text-[#b7832f] transition-colors duration-150"
                      >
                        <span style={{ whiteSpace: "nowrap" }}>{item.label}</span>
                        {hasChildren && (
                          <ChevronDown
                            className={`w-3 h-3 transition-transform duration-200 shrink-0 stroke-[2.2] ${
                              isOpen
                                ? "rotate-180 text-[#b7832f]"
                                : "text-[#003840] group-hover:text-[#b7832f]"
                            }`}
                          />
                        )}
                      </Link>
                    )}

                    {/* Premium Mega & Standard Dropdown Card */}
                    {hasChildren && (
                      <div
                        style={{
                          position: "absolute",
                          top: "100%",
                          left: item.dropdownAlign === "right" ? "auto" : (isTwoCols ? "-70px" : "-12px"),
                          right: item.dropdownAlign === "right" ? "-8px" : "auto",
                          paddingTop: "16px",
                          zIndex: 9999
                        }}
                        className={`transition-all duration-200 ${
                          isOpen
                            ? "opacity-100 visible translate-y-0 pointer-events-auto"
                            : "opacity-0 invisible translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:pointer-events-auto"
                        }`}
                      >
                        <div
                          style={{
                            width: item.dropdownWidth || (isTwoCols ? "560px" : "325px"),
                            boxShadow: "0 24px 54px -10px rgba(0, 56, 64, 0.22), 0 4px 14px rgba(0, 0, 0, 0.06)"
                          }}
                          className="bg-white rounded-2xl border border-slate-200/80 border-t-[3px] border-t-[#b69455] overflow-hidden"
                        >
                          {/* Dropdown Header Banner */}
                          <div className="px-5 py-3 bg-gradient-to-r from-[#004B50]/[0.06] via-[#004B50]/[0.02] to-transparent border-b border-slate-100 flex items-center justify-between gap-3">
                            <span className="text-[11px] font-bold text-[#004B50] uppercase tracking-wider">
                              {item.label === "LOAN" ? (
                                <>
                                  LOAN <span className="text-[#b69455] font-semibold">(ASSOCIATED WITH 95+ BANKS)</span>
                                </>
                              ) : (
                                item.subtitle || item.label
                              )}
                            </span>
                            {isTwoCols && item.bannerBadge && (
                              <span className="text-[10.5px] font-bold text-[#b69455] uppercase tracking-wider shrink-0">
                                {item.bannerBadge}
                              </span>
                            )}
                          </div>

                          {/* Dropdown Grid/List (Generous spacing & breathing room) */}
                          <div
                            style={
                              isTwoCols
                                ? {
                                    display: "grid",
                                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                    columnGap: "14px",
                                    rowGap: "8px",
                                    padding: "16px"
                                  }
                                : {
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "6px",
                                    padding: "14px"
                                  }
                            }
                          >
                            {item.children!.map((sub) => {
                              const isSubActive = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href + sub.label}
                                  href={sub.href}
                                  onClick={() => setActiveDropdown(null)}
                                  style={{
                                    color: isSubActive ? "#9a7432" : "#1e293b",
                                    textDecoration: "none",
                                    padding: "10px 14px",
                                    borderRadius: "11px",
                                    fontSize: "13px",
                                    lineHeight: "1.35"
                                  }}
                                  className={`group/sub font-medium transition-all flex items-center justify-between border ${
                                    isSubActive
                                      ? "bg-[#faf1e0] border-[#e9c787]/60 font-semibold"
                                      : "border-transparent hover:border-[#004B50]/10 hover:text-[#004B50] hover:bg-[#f1f7f8]"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                      className={`w-2 h-2 rounded-full transition-all shrink-0 ${
                                        isSubActive
                                          ? "bg-[#b69455] scale-110"
                                          : "bg-[#b69455]/75 group-hover/sub:bg-[#004B50] group-hover/sub:scale-110"
                                      }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </div>
                                  <ChevronRight className="w-3.5 h-3.5 text-[#b69455] opacity-0 -translate-x-1 group-hover/sub:opacity-100 group-hover/sub:translate-x-0 transition-all shrink-0 ml-2" />
                                </Link>
                              );
                            })}
                          </div>

                          {/* Dropdown Footer Link */}
                          <div
                            style={{
                              padding: "12px 18px",
                              backgroundColor: "#f8fafc",
                              borderTop: "1px solid #e2e8f0",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "12px"
                            }}
                          >
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: 500,
                                color: "#475569"
                              }}
                            >
                              Need personalized advisory?
                            </span>
                            <Link
                              href={item.href}
                              onClick={() => setActiveDropdown(null)}
                              style={{
                                background: "linear-gradient(135deg, #094b57 0%, #0d6676 100%)",
                                color: "#ffffff",
                                textDecoration: "none",
                                padding: "6px 14px",
                                borderRadius: "9999px",
                                fontSize: "11.5px",
                                fontWeight: 700,
                                letterSpacing: "0.02em",
                                boxShadow: "0 3px 10px rgba(9, 75, 87, 0.22)",
                                whiteSpace: "nowrap"
                              }}
                              className="inline-flex items-center gap-1.5 hover:brightness-110 active:scale-95 transition-all shrink-0"
                            >
                              <span>Explore All</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#e9c787]" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Mobile / Tablet Actions (< 1280px) */}
            <div className="sks-mobile-toggle flex xl:hidden items-center gap-2 sm:gap-2.5 shrink-0 ml-auto">
              {/* Quick Call Icon Button */}
              <a
                href="tel:+919928593122"
                aria-label="Call SKS INFI"
                style={{
                  backgroundColor: "rgba(0, 56, 64, 0.06)",
                  color: "#003840",
                  textDecoration: "none"
                }}
                className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-[#003840]/10 active:scale-95 transition-all shrink-0"
              >
                <Phone className="w-4 h-4 text-[#b7832f]" />
              </a>

              {/* Hamburger Menu Toggle Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                style={{
                  backgroundColor: "#003840",
                  color: "#ffffff"
                }}
                className="h-11 min-w-[44px] px-3.5 rounded-xl flex items-center justify-center gap-1.5 border-none cursor-pointer hover:bg-[#002b31] active:scale-95 transition-all shadow-xs shrink-0"
              >
                {mobileMenuOpen ? (
                  <CloseIcon className="w-5 h-5 text-white" />
                ) : (
                  <>
                    <MenuIcon className="w-5 h-5 text-white" />
                    <span className="text-[11.5px] font-bold uppercase tracking-wider text-white hidden xs:inline">Menu</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ================= 3. MOBILE MODERN SLIDE DRAWER ================= */}
        {mobileMenuOpen && (
          <div className="sks-mobile-drawer fixed inset-0 z-[10000]">
            {/* Backdrop with blur */}
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
              onClick={() => setMobileMenuOpen(false)}
            />

            {/* Slide-in Panel from Right */}
            <div
              style={{
                width: "88vw",
                maxWidth: "360px",
                backgroundColor: "#ffffff"
              }}
              className="fixed top-0 right-0 bottom-0 z-[10001] shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
            >
              {/* Drawer Top Bar */}
              <div className="p-3.5 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileMenuOpen(false);
                    if (window.location.pathname === "/") {
                      window.location.reload();
                    } else {
                      window.location.assign("/");
                    }
                  }}
                  style={{ textDecoration: "none" }}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <img
                    src="/img/sksl.jpg"
                    alt="SKS INFI"
                    style={{
                      height: "42px",
                      maxHeight: "44px",
                      width: "auto",
                      maxWidth: "155px",
                      objectFit: "contain"
                    }}
                  />
                </a>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close drawer"
                  className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center border-none cursor-pointer transition-colors"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Quick Action Pills */}
              <div className="p-3 bg-gray-50/90 border-b border-gray-100 grid grid-cols-2 gap-2 text-xs font-semibold shrink-0">
                <Link
                  href="/partner-with-us"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    color: "#003840",
                    backgroundColor: "#ffffff",
                    textDecoration: "none"
                  }}
                  className="p-2 rounded-xl text-center font-bold border border-gray-200/80 shadow-xs hover:border-[#b7832f] transition-colors text-[11px]"
                >
                  Partner With Us
                </Link>
                <Link
                  href="/blogs"
                  onClick={() => setMobileMenuOpen(false)}
                  style={{
                    color: "#003840",
                    backgroundColor: "#faf5eb",
                    textDecoration: "none"
                  }}
                  className="p-2 rounded-xl text-center font-bold border border-[#b7832f]/40 shadow-xs text-[#b7832f] transition-colors text-[11px]"
                >
                  Blog
                </Link>
              </div>

              {/* Drawer Scrollable Navigation */}
              <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const hasChildren = item.children && item.children.length > 0;
                  const isExpanded = !!mobileExpanded[item.label];
                  const active = isItemActive(item);

                  return (
                    <div
                      key={item.label}
                      className="border-b border-gray-100/70 last:border-none pb-1 mb-1"
                    >
                      {hasChildren ? (
                        <div>
                          <button
                            onClick={() => toggleMobileAccordion(item.label)}
                            style={{
                              color: isExpanded ? "#003840" : active ? "#b7832f" : "#003840"
                            }}
                            className={`w-full flex items-center justify-between py-2.5 px-3 text-sm font-bold text-left bg-transparent border-none cursor-pointer rounded-xl transition-all ${
                              isExpanded
                                ? "bg-[#003840]/[0.05] border-l-2 border-[#b7832f]"
                                : active
                                ? "bg-[#faf1e0]/50"
                                : "hover:bg-gray-50"
                            }`}
                          >
                            <span className="uppercase tracking-wider text-[12.5px]">{item.label}</span>
                            <div className="flex items-center gap-1.5">
                              <ChevronDown
                                className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                                  isExpanded ? "rotate-180 text-[#b7832f]" : ""
                                }`}
                              />
                            </div>
                          </button>

                          {isExpanded && (
                            <div className="bg-[#f8fafc] rounded-xl p-2 my-1.5 flex flex-col gap-1 border border-gray-100 animate-in fade-in duration-200">
                              {/* Direct Parent Link */}
                              {!item.disableParentNav && (
                                <Link
                                  href={item.href}
                                  onClick={() => setMobileMenuOpen(false)}
                                  style={{
                                    color: "#003840",
                                    textDecoration: "none"
                                  }}
                                  className="text-[11.5px] py-1.5 px-3 rounded-lg font-bold text-[#003840] hover:bg-white flex items-center justify-between bg-white/60 border border-gray-200/50 mb-0.5"
                                >
                                  <span>Overview: {item.label}</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-[#b7832f]" />
                                </Link>
                              )}

                              {item.children!.map((sub) => {
                                const isSubActive = pathname === sub.href;
                                return (
                                  <Link
                                    key={sub.href + sub.label}
                                    href={sub.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    style={{
                                      color: isSubActive ? "#b69455" : "#334155",
                                      textDecoration: "none"
                                    }}
                                    className={`text-xs py-2 px-3 rounded-lg transition-all flex items-start justify-between gap-2 ${
                                      isSubActive
                                        ? "bg-white font-bold shadow-xs border border-[#b69455]/30 text-[#003840]"
                                        : "hover:bg-white hover:text-[#003840] font-medium"
                                    }`}
                                  >
                                    <div className="flex items-start gap-2 min-w-0">
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 mt-1.5 ${
                                          isSubActive ? "bg-[#b7832f]" : "bg-[#b7832f]/50"
                                        }`}
                                      />
                                      <span className="leading-snug break-words text-[11.5px]">{sub.label}</span>
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <Link
                          href={item.href}
                          onClick={() => setMobileMenuOpen(false)}
                          style={{
                            color: active ? "#b7832f" : "#003840",
                            textDecoration: "none"
                          }}
                          className={`flex items-center justify-between py-2.5 px-3 text-sm font-bold uppercase tracking-wider rounded-xl transition-colors ${
                            active
                              ? "bg-[#faf1e0]/50"
                              : "hover:text-[#b7832f] hover:bg-gray-50"
                          }`}
                        >
                          <span className="text-[12.5px]">{item.label}</span>
                          <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Drawer Fixed Bottom Call & Contacts */}
              <div className="p-4 pb-6 border-t border-gray-100 bg-[#fbfcfd] space-y-2 shrink-0">
                <a
                  href="tel:+919928593122"
                  style={{
                    backgroundColor: "#003840",
                    color: "#ffffff",
                    textDecoration: "none"
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs hover:bg-[#002b31] shadow-xs active:scale-[0.99] transition-all"
                >
                  <Phone className="w-4 h-4 text-[#f5cb68]" />
                  <span style={{ color: "#ffffff" }}>Call 24/7 NRI: +91 99285 93122</span>
                </a>

                <a
                  href="https://wa.me/919928529222?text=Hello%20SKS%20INFI%2C%20I%20would%20like%20to%20inquire%20about%20financial%20services"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: "#25D366",
                    color: "#ffffff",
                    textDecoration: "none"
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs hover:bg-[#20bd5a] shadow-xs active:scale-[0.99] transition-all"
                >
                  <i className="fab fa-whatsapp text-sm"></i>
                  <span style={{ color: "#ffffff" }}>Chat on WhatsApp</span>
                </a>

                {/* Social icons in drawer bottom */}
                <div className="pt-2 flex items-center justify-center gap-3">
                  <a
                    href="https://www.facebook.com/profile.php?id=61580467109664"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    style={{ textDecoration: "none" }}
                    className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-[#003840] hover:border-[#003840] flex items-center justify-center transition-colors text-xs"
                  >
                    <i className="fab fa-facebook-f"></i>
                  </a>
                  <a
                    href="https://www.instagram.com/sksinfi"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    style={{ textDecoration: "none" }}
                    className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-[#003840] hover:border-[#003840] flex items-center justify-center transition-colors text-xs"
                  >
                    <i className="fab fa-instagram"></i>
                  </a>
                  <a
                    href="https://www.youtube.com/@sksinfi"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="YouTube"
                    style={{ textDecoration: "none" }}
                    className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-[#003840] hover:border-[#003840] flex items-center justify-center transition-colors text-xs"
                  >
                    <i className="fab fa-youtube"></i>
                  </a>
                  <a
                    href="https://www.linkedin.com/in/sksinfi/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    style={{ textDecoration: "none" }}
                    className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-[#003840] hover:border-[#003840] flex items-center justify-center transition-colors text-xs"
                  >
                    <i className="fab fa-linkedin-in"></i>
                  </a>
                  <a
                    href="https://x.com/infi_sks"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X Twitter"
                    style={{ textDecoration: "none" }}
                    className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-[#003840] hover:border-[#003840] flex items-center justify-center transition-colors text-xs"
                  >
                    <i className="fa-brands fa-x-twitter"></i>
                  </a>
                  <a
                    href="https://www.google.com/search?sca_esv=1a73dd2439b22e8b&sxsrf=AKL5yDiSx1k2AP034JvjVFlEc5Iyhmba6w:1794722001009&q=sks+infi+jaipur+reviews&si=AE1YtOqu-FqC0k5URYML-DLmSNmCJ-h2DaZ4dTodKoIRJsEpjBWvGqnoNtedPtCb_y7nS3P4DsU_xiwXD9O5EXjjjAfIMUqYKiiVQqmgDAL-KEU_TdPG30XDoYTqjp08l9pmilsE30YX&sa=X&ved=2ahUKEwi6rty6pImYAxWibWwGHUAuCoQQyNoBKAB6BAg1EAA&ictx=1&biw=1920&bih=957&dpr=1"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Google Reviews"
                    title="Google Reviews"
                    style={{ textDecoration: "none" }}
                    className="w-8 h-8 rounded-full bg-white border border-gray-200 text-gray-600 hover:text-[#003840] hover:border-[#003840] flex items-center justify-center transition-colors text-xs"
                  >
                    <i className="fab fa-google"></i>
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>
    </div>

      {/* ================= 4. FLOATING WHATSAPP BUTTON ================= */}
      <aside
        aria-label="WhatsApp quick chat"
        style={{
          position: "fixed",
          right: "20px",
          bottom: "20px",
          zIndex: 99999,
          pointerEvents: mobileMenuOpen ? "none" : "auto"
        }}
        className={`transition-all duration-200 ${
          mobileMenuOpen ? "opacity-0 scale-75" : "opacity-100 scale-100"
        }`}
      >
        <a
          href="https://wa.me/919928529222?text=Hello%20SKS%20INFI%2C%20I%20would%20like%20to%20inquire%20about%20financial%20services"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp with SKS INFI"
          style={{
            backgroundColor: "#25D366",
            color: "#ffffff",
            width: "52px",
            height: "52px",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 6px 20px rgba(37, 211, 102, 0.45)",
            transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
            textDecoration: "none",
            cursor: "pointer",
            position: "relative",
            overflow: "hidden"
          }}
          className="hover:scale-105 active:scale-95 group"
        >
          <i className="fab fa-whatsapp text-2xl relative z-10"></i>
          {/* Subtle inner glow ring (stays within bounds on mobile) */}
          <span
            style={{
              position: "absolute",
              inset: "3px",
              borderRadius: "50%",
              border: "2px solid rgba(255, 255, 255, 0.45)"
            }}
            className="animate-pulse pointer-events-none"
          />
        </a>
      </aside>
    </>
  );
}
