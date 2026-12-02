"use client";

import React, { useState, useEffect } from "react";
import { X, CheckCircle2, ShieldCheck, Sparkles, Send, Loader2 } from "lucide-react";
import { submitLoanEnquiry } from "@/lib/supabase";

interface EnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: string;
  initialProduct?: string;
}

const categoryProductsMap: Record<string, string[]> = {
  "Retail Loan": [
    "Home Loan",
    "Loan Against Property",
    "Personal Loan",
    "Business Loan",
    "New Car Loan",
    "Used Car Loan",
    "Education Loan",
    "Commercial Vehicle Loan",
    "Commercial Equipment Loan",
    "Machinery Loan"
  ],
  "Loans": [
    "Home Loan",
    "Loan Against Property",
    "Personal Loan",
    "Business Loan",
    "New Car Loan",
    "Used Car Loan",
    "Education Loan",
    "Commercial Vehicle Loan",
    "Commercial Equipment Loan",
    "Machinery Loan"
  ],
  "Loan": [
    "Home Loan",
    "Loan Against Property",
    "Personal Loan",
    "Business Loan",
    "New Car Loan",
    "Used Car Loan",
    "Education Loan",
    "Commercial Vehicle Loan",
    "Commercial Equipment Loan",
    "Machinery Loan"
  ],
  "MSME": [
    "MSME Subsidy & Incentive",
    "MSME Loan & Financial Solutions",
    "MSME IPO & Listing",
    "MSME Growth & Business Solutions",
    "MSME Set-up & Registration",
    "Advisory on Venture Capital & Private Equity",
    "Invoice Discounting (TReDS Set-ups)"
  ],
  "MSME Advisory": [
    "MSME Subsidy & Incentive",
    "MSME Loan & Financial Solutions",
    "MSME IPO & Listing",
    "MSME Growth & Business Solutions",
    "MSME Set-up & Registration",
    "Advisory on Venture Capital & Private Equity",
    "Invoice Discounting (TReDS Set-ups)"
  ],
  "Investment": [
    "Mutual Funds & SIP",
    "Bonds & Debentures",
    "Non Convertible Debentures (NCDs)",
    "Govt. Securities (G-Sec)",
    "Unlisted Shares",
    "Fixed Deposit",
    "Equity & Demat"
  ],
  "Investments": [
    "Mutual Funds & SIP",
    "Bonds & Debentures",
    "Non Convertible Debentures (NCDs)",
    "Govt. Securities (G-Sec)",
    "Unlisted Shares",
    "Fixed Deposit",
    "Equity & Demat"
  ],
  "Insurance": [
    "Health Insurance",
    "Term & Life Insurance",
    "General Insurance",
    "Factory Insurance",
    "Property Insurance",
    "Stock Insurance",
    "Workmen Insurance"
  ],
  "Tax & Compliances": [
    "ITR & Audit",
    "GST Registration",
    "Firm & Company Set-up",
    "Statutory Compliances",
    "Insolvency Audit",
    "Insolvency Compliances"
  ],
  "Taxation": [
    "ITR & Audit",
    "GST Registration",
    "Firm & Company Set-up",
    "Statutory Compliances",
    "Insolvency Audit",
    "Insolvency Compliances"
  ],
  "Real Estate": [
    "Residential (Plots, Villa & Flats)",
    "Commercial Offices",
    "Industrial Properties & Warehouses",
    "Farm Houses & Out Houses",
    "Approved Open Land"
  ]
};

export default function EnquiryModal({
  isOpen,
  onClose,
  initialCategory = "Retail Loan",
  initialProduct = "Home Loan"
}: EnquiryModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Jaipur");
  const [category, setCategory] = useState(initialCategory);
  const [product, setProduct] = useState(initialProduct);
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{ name: string; phone: string }>({ name: "", phone: "" });
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (initialCategory) setCategory(initialCategory);
    if (initialProduct) setProduct(initialProduct);
  }, [initialCategory, initialProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setErrorMsg("Please enter your name and contact phone number.");
      return;
    }

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setErrorMsg("Please enter a valid 10-digit contact phone number.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      await submitLoanEnquiry({
        name,
        phone,
        email: email || undefined,
        service_category: category,
        product_name: product,
        loan_amount: amount ? Number(amount.replace(/[^0-9]/g, "")) : undefined,
        city,
        message: message || undefined
      });

      const serviceDisplay = product ? `${category} - ${product}` : category;
      const web3Key = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY || "d18ec79a-acd1-49fd-91aa-e1c3c0f73983";

      // 1. Direct Web3Forms submission from client browser for instant email delivery
      try {
        fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            access_key: web3Key,
            subject: `New Lead Enquiry: ${serviceDisplay} from ${name}`,
            from_name: "SKS INFI Fast-Track Desk",
            name,
            phone,
            email: email || "Not provided",
            service: serviceDisplay,
            location: city || "Jaipur, India",
            message: message ? `${message} | Amount: ₹${amount || "N/A"}` : `Loan Amount: ₹${amount || "N/A"}`
          })
        }).catch((w3Err) => console.warn("Web3Forms modal dispatch notice:", w3Err));
      } catch (wErr) {
        console.warn("Web3Forms modal error:", wErr);
      }

      // 2. Dispatch SMS notification to SKS INFI admin (+91 99285 93122)
      try {
        fetch("/api/send-sms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            phone,
            email,
            service: category,
            subService: product,
            city,
            message: amount ? `Amount: ₹${amount}. ${message}` : message
          })
        }).catch((err) => console.warn("SMS modal notification error:", err));
      } catch (smsErr) {
        console.warn("SMS dispatch notice:", smsErr);
      }

      // 3. Dispatch Server Email notification
      try {
        fetch("/api/send-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            phone,
            email,
            service: category,
            subService: product,
            city,
            message: amount ? `Amount: ₹${amount}. ${message}` : message
          })
        }).catch((err) => console.warn("Email modal notification error:", err));
      } catch (emailErr) {
        console.warn("Email dispatch notice:", emailErr);
      }

      setSubmittedInfo({ name: name.trim(), phone: phone.trim() });
      setSuccess(true);
      setName("");
      setPhone("");
      setEmail("");
      setAmount("");
      setMessage("");
    } catch (err: any) {
      console.error(err);
      setErrorMsg("Failed to submit inquiry. Please try again or call +91 99285 93122 directly.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="enquiry-modal-card relative w-full max-w-[560px] max-h-[92vh] flex flex-col bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-slate-200/90 my-auto">
        {/* Header Bar */}
        <div className="enquiry-modal-header shrink-0 bg-gradient-to-r from-[#052b32] via-[#094b57] to-[#0d5e6d] px-5 py-4 sm:px-6 sm:py-5 text-white flex justify-between items-start gap-4 border-b-2 border-[#b69455]/40">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-[#f9f0df] uppercase tracking-wider bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15">
              <Sparkles size={11} className="text-[#e9c787] shrink-0" />
              <span>SKS INFI Fast-Track Desk</span>
            </div>
            <h3 id="enquiry-modal-title" className="text-lg sm:text-xl font-extrabold text-white leading-snug">
              Get Free Instant Eligibility & Quote
            </h3>
            <p className="text-xs text-white/80 m-0 leading-relaxed">
              Personalised bank quotes &amp; rate comparison within 30 minutes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white transition cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {success ? (
            <div className="py-6 sm:py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 size={36} />
              </div>
              <h4 className="text-xl sm:text-2xl font-extrabold text-[#094b57] !mb-1">
                Application Received Successfully!
              </h4>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                Thank you, <strong>{submittedInfo.name || "Valued Client"}</strong>. Our senior loan &amp; investment advisor will contact you on <strong>{submittedInfo.phone}</strong> within 30 minutes with tailored bank rates.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSuccess(false);
                    onClose();
                  }}
                  className="btn-gold px-7 py-2.5 rounded-full font-bold text-sm shadow hover:shadow-lg transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="enquiry-modal-form space-y-3.5">
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="enquiry-name">
                    Your Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    type="text"
                    required
                    placeholder="e.g. Ramesh Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="enquiry-phone">
                    Phone Number (WhatsApp) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="enquiry-phone"
                    type="tel"
                    required
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="enquiry-email">
                    Email Address <span className="text-slate-400 font-normal">(Optional)</span>
                  </label>
                  <input
                    id="enquiry-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label htmlFor="enquiry-city">City / Location</label>
                  <input
                    id="enquiry-city"
                    type="text"
                    placeholder="e.g. Jaipur, Rajasthan"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="enquiry-category">Category</label>
                  <select
                    id="enquiry-category"
                    value={category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setCategory(newCat);
                      const prods = categoryProductsMap[newCat] || categoryProductsMap["Retail Loan"];
                      setProduct(prods[0]);
                    }}
                  >
                    <option value="Retail Loan">Retail Loan</option>
                    <option value="MSME">MSME</option>
                    <option value="Investment">Investment</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Tax & Compliances">Tax &amp; Compliances</option>
                    <option value="Real Estate">Real Estate</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="enquiry-product">Product / Loan Type</label>
                  <select
                    id="enquiry-product"
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                  >
                    {(categoryProductsMap[category] || categoryProductsMap["Retail Loan"]).map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="enquiry-amount">Expected Loan / Investment Amount (₹)</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">
                    ₹
                  </span>
                  <input
                    id="enquiry-amount"
                    type="text"
                    placeholder="e.g. 25,00,000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="enquiry-amount-input"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="enquiry-message">Any Specific Requirement or Query</label>
                <textarea
                  id="enquiry-message"
                  rows={2}
                  placeholder="Tell us about your property, requirement or urgency..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-[#094b57] via-[#0c6170] to-[#094b57] hover:from-[#06333b] hover:to-[#094b57] text-white py-3 rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer border-0"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <>
                      <Send size={15} />
                      <span>Submit Application (Free &amp; Instant)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 text-center pt-0.5">
                <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                <span>Your information is 100% confidential. No spam guaranteed.</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
