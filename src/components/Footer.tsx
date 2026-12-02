"use client";

import React, { useEffect } from "react";
import { authenticFooterHtml } from "@/data/authenticFooter";

export default function Footer() {
  useEffect(() => {
    // Scroll-to-top handler
    const scrollUpBtn = document.querySelector(".scroll-up");
    const handleScrollClick = (e: Event) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    if (scrollUpBtn) {
      scrollUpBtn.addEventListener("click", handleScrollClick);
    }

    // Footer logo click -> full page refresh to home
    const footerLogo = document.getElementById("footer-brand-logo");
    const handleLogoClick = (e: Event) => {
      e.preventDefault();
      if (window.location.pathname === "/") {
        window.location.reload();
      } else {
        window.location.assign("/");
      }
    };
    if (footerLogo) {
      footerLogo.addEventListener("click", handleLogoClick);
    }

    return () => {
      if (scrollUpBtn) {
        scrollUpBtn.removeEventListener("click", handleScrollClick);
      }
      if (footerLogo) {
        footerLogo.removeEventListener("click", handleLogoClick);
      }
    };
  }, []);

  const normalizedFooterHtml = authenticFooterHtml.replace(/\r\n/g, "\n");

  return (
    <div
      id="site-footer-wrapper"
      className="w-full relative z-[500]"
      dangerouslySetInnerHTML={{ __html: normalizedFooterHtml }}
      suppressHydrationWarning
    />
  );
}
