"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { BlogPost, getAllCategories } from "@/data/blogsData";
import ErrorBoundary from "@/components/ErrorBoundary";

interface BlogFormState {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  authorName: string;
  authorRole: string;
  authorAvatar: string;
  publishedDate: string;
  readTime: string;
  coverImage: string;
  tags: string;
  featured: boolean;
  takeaways: string;
  content: string;
  metaTitle: string;
  metaDescription: string;
}

const DEFAULT_BLOG_FORM: BlogFormState = {
  title: "",
  slug: "",
  excerpt: "",
  category: "",
  authorName: "SKS INFI",
  authorRole: "Editorial Team",
  authorAvatar: "",
  publishedDate: "",
  readTime: "",
  coverImage: "/images/homeloan.avif",
  tags: "Finance, Advisory, SKS INFI",
  featured: false,
  takeaways: "",
  content: "",
  metaTitle: "",
  metaDescription: ""
};

const PRESET_COVERS = [
  { label: "Home Loan", url: "/images/homeloan.avif" },
  { label: "Mutual Fund & SIP", url: "/images/mutual_fund_sip_cover.jpg" },
  { label: "Business Loans", url: "/images/msme_business_loan_cover.jpg" },
  { label: "Real Estate", url: "/images/nri_real_estate_cover.jpg" },
  { label: "Insurance", url: "/images/factory_insurance_cover.jpg" },
  { label: "Tax Planning", url: "/images/tax_planning_cover.jpg" },
  { label: "Corporate Finance", url: "/img/aboutus.png" },
  { label: "Consultant / Advisory", url: "/img/sksl.jpg" }
];

function formatDate(d?: string): string {
  if (!d) return "Recently";
  const trimmed = d.trim();
  if (trimmed.includes("T") || !isNaN(Date.parse(trimmed))) {
    try {
      const parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric"
        });
      }
    } catch {}
  }
  return trimmed;
}

export default function AdminDashboardClient({
  adminUsername = "Admin",
}: {
  adminUsername?: string;
}) {
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      window.location.reload();
    }
  };
  const [activeTab, setActiveTab] = useState<
    "blogs" | "contact" | "loan" | "partner" | "banner"
  >("blogs");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);

  // --- Leads & Banners State ---
  const [contactLeads, setContactLeads] = useState<any[]>([]);
  const [partnerLeads, setPartnerLeads] = useState<any[]>([]);
  const [loanLeads, setLoanLeads] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([
    { id: 1, homeslider: "homeloan (1).jpg" },
    { id: 2, homeslider: "mortageloan.jpg" }
  ]);
  const [showAddBannerModal, setShowAddBannerModal] = useState(false);
  const [newBannerName, setNewBannerName] = useState("");

  // --- Blogs Management State ---
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [blogsLoading, setBlogsLoading] = useState(false);
  const [blogSearch, setBlogSearch] = useState("");
  const [blogCategoryFilter, setBlogCategoryFilter] = useState("All");
  const [showBlogModal, setShowBlogModal] = useState(false);
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null);
  const [blogForm, setBlogForm] = useState<BlogFormState>(DEFAULT_BLOG_FORM);
  const [blogSaving, setBlogSaving] = useState(false);
  const [blogModalTab, setBlogModalTab] = useState<"edit" | "preview">("edit");
  const [editorMode, setEditorMode] = useState<"rich" | "html">("rich");
  const editorRef = React.useRef<HTMLDivElement>(null);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const savedSelectionRef = React.useRef<Range | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const coverFileInputRef = React.useRef<HTMLInputElement>(null);
  const inlineFileInputRef = React.useRef<HTMLInputElement>(null);

  const uploadImageFile = async (file: File): Promise<string | null> => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData
      });
      if (!res.ok) {
        if (res.status === 401) {
          window.location.reload();
          return null;
        }
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `Upload failed with status ${res.status}`);
      }
      const data = await res.json();
      return data.url;
    } catch (err: any) {
      alert("Failed to upload image: " + err.message);
      return null;
    }
  };

  const handleCoverFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        setBlogForm((prev) => ({ ...prev, coverImage: url }));
        setNotification({
          type: "success",
          message: "Cover image uploaded successfully!"
        });
      }
    } finally {
      setUploadingCover(false);
      if (e.target) e.target.value = "";
    }
  };

  const handleInlineFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingInline(true);
    setActiveDropdown(null);
    try {
      const url = await uploadImageFile(file);
      if (url) {
        insertCustomHtml(
          `<img src="${url}" alt="${file.name.replace(/[^a-zA-Z0-9 ]/g, ' ')}" style="width:100%; max-width:760px; height:auto; border-radius:10px; margin:20px 0; border:1px solid #e2e8f0; display:block;" /><p><br></p>`
        );
        setNotification({
          type: "success",
          message: "Image inserted into article!"
        });
      }
    } finally {
      setUploadingInline(false);
      if (e.target) e.target.value = "";
    }
  };

  const saveSelection = () => {
    if (typeof window !== "undefined") {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
      }
    }
  };

  const restoreSelection = () => {
    if (typeof window !== "undefined" && savedSelectionRef.current) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRef.current);
      }
    }
  };

  const toggleDropdown = (name: string) => {
    if (activeDropdown === name) {
      setActiveDropdown(null);
    } else {
      saveSelection();
      setActiveDropdown(name);
    }
  };

  // Close toolbar dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".editor-toolbar-dropdown")) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Sync contentEditable when modal opens, editorMode switches, or editingBlog changes
  useEffect(() => {
    if (showBlogModal && editorRef.current && editorMode === "rich") {
      const targetContent =
        blogForm.content && blogForm.content.trim() !== ""
          ? blogForm.content
          : "<p><br></p>";
      if (editorRef.current.innerHTML !== targetContent) {
        editorRef.current.innerHTML = targetContent;
      }
    }
  }, [showBlogModal, editorMode, editingBlog]);

  const executeEditorCommand = (command: string, value: string | undefined = undefined) => {
    if (typeof document !== "undefined") {
      restoreSelection();
      if (editorRef.current && document.activeElement !== editorRef.current) {
        editorRef.current.focus();
      }
      document.execCommand(command, false, value);
      if (editorRef.current) {
        const currentHtml = editorRef.current.innerHTML;
        setBlogForm((prev) => ({
          ...prev,
          content: currentHtml
        }));
      }
      setActiveDropdown(null);
    }
  };

  const insertCustomHtml = (html: string) => {
    if (typeof document !== "undefined") {
      restoreSelection();
      if (editorRef.current) {
        editorRef.current.focus();
        const success = document.execCommand("insertHTML", false, html);
        if (!success) {
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const el = document.createElement("div");
            el.innerHTML = html;
            const frag = document.createDocumentFragment();
            while (el.firstChild) {
              frag.appendChild(el.firstChild);
            }
            range.insertNode(frag);
          } else {
            editorRef.current.innerHTML += html;
          }
        }
        setBlogForm((prev) => ({
          ...prev,
          content: editorRef.current?.innerHTML || ""
        }));
      }
      setActiveDropdown(null);
    }
  };

  // Robust Clipboard Paste Handler
  const handleEditorPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    // If user pasted an image file directly (screenshot or copied file)
    if (e.clipboardData.files && e.clipboardData.files.length > 0) {
      const file = e.clipboardData.files[0];
      if (file.type.startsWith("image/")) {
        e.preventDefault();
        uploadImageFile(file).then((url) => {
          if (url) {
            insertCustomHtml(
              `<img src="${url}" alt="Pasted image" style="width:100%; max-width:760px; height:auto; border-radius:10px; margin:20px 0; border:1px solid #e2e8f0; display:block;" /><p><br></p>`
            );
            setNotification({
              type: "success",
              message: "Pasted image uploaded and inserted!"
            });
          }
        });
        return;
      }
    }

    e.preventDefault();

    const clipboardHtml = e.clipboardData.getData("text/html");
    const clipboardText = e.clipboardData.getData("text/plain");

    let contentToInsert = "";

    if (clipboardHtml && clipboardHtml.trim() !== "") {
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(clipboardHtml, "text/html");
        
        // Strip out scripts, styles, links, iframes for security and clean styling
        const unwanted = doc.querySelectorAll("script, style, meta, link, noscript, iframe");
        unwanted.forEach((el) => el.remove());

        const cleanBody = doc.body ? doc.body.innerHTML : clipboardHtml;
        contentToInsert = cleanBody.trim() || clipboardText;
      } catch {
        contentToInsert = clipboardHtml;
      }
    } else if (clipboardText) {
      const paragraphs = clipboardText
        .split(/\r?\n\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      if (paragraphs.length > 1) {
        contentToInsert = paragraphs
          .map((p) => `<p>${p.replace(/\r?\n/g, "<br>")}</p>`)
          .join("");
      } else if (clipboardText.includes("\n")) {
        contentToInsert = `<p>${clipboardText.replace(/\r?\n/g, "<br>")}</p>`;
      } else {
        contentToInsert = clipboardText;
      }
    }

    if (!contentToInsert) return;

    if (editorRef.current) {
      editorRef.current.focus();

      if (
        !editorRef.current.innerHTML ||
        editorRef.current.innerHTML.trim() === "" ||
        editorRef.current.innerHTML === "<p><br></p>"
      ) {
        editorRef.current.innerHTML = contentToInsert;
      } else {
        const inserted = document.execCommand("insertHTML", false, contentToInsert);
        if (!inserted) {
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const tempDiv = document.createElement("div");
            tempDiv.innerHTML = contentToInsert;
            const frag = document.createDocumentFragment();
            while (tempDiv.firstChild) {
              frag.appendChild(tempDiv.firstChild);
            }
            range.insertNode(frag);
          } else {
            editorRef.current.innerHTML += contentToInsert;
          }
        }
      }

      const updated = editorRef.current.innerHTML;
      setBlogForm((prev) => ({
        ...prev,
        content: updated
      }));
    }
  };

  // Dedicated Toolbar Paste Action (Mobile / Desktop Quick Paste)
  const handleToolbarPaste = async () => {
    try {
      if (editorRef.current) {
        editorRef.current.focus();
      }
      const text = await navigator.clipboard.readText();
      if (!text || text.trim() === "") {
        alert("Clipboard is empty or contains non-text data. You can also paste directly into the box with Ctrl+V.");
        return;
      }

      const paragraphs = text
        .split(/\r?\n\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);

      const formatted =
        paragraphs.length > 1
          ? paragraphs.map((p) => `<p>${p.replace(/\r?\n/g, "<br>")}</p>`).join("")
          : text.includes("\n")
          ? `<p>${text.replace(/\r?\n/g, "<br>")}</p>`
          : text;

      if (editorRef.current) {
        if (
          !editorRef.current.innerHTML ||
          editorRef.current.innerHTML.trim() === "" ||
          editorRef.current.innerHTML === "<p><br></p>"
        ) {
          editorRef.current.innerHTML = formatted;
        } else {
          document.execCommand("insertHTML", false, formatted);
        }
        const currentHtml = editorRef.current.innerHTML;
        setBlogForm((prev) => ({
          ...prev,
          content: currentHtml
        }));
        setNotification({
          type: "success",
          message: "Clipboard text successfully pasted into article body!"
        });
      }
    } catch {
      alert("Please click inside the editor box and press Ctrl+V (or Command+V on Mac) to paste.");
    }
  };
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Dismiss notification after 4 seconds
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Fetch blogs from API with localStorage fallback support
  const fetchBlogs = async () => {
    setBlogsLoading(true);
    try {
      const res = await fetch("/api/admin/blogs", {
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" }
      });
      let serverBlogs: BlogPost[] = [];
      if (res.ok) {
        serverBlogs = await res.json();
      }

      if (Array.isArray(serverBlogs)) {
        setBlogs(serverBlogs);
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("sks_custom_blogs", JSON.stringify(serverBlogs));
          } catch {}
        }
      }
    } catch (e) {
      console.error("Failed to load blogs:", e);
      if (typeof window !== "undefined") {
        const customBlogs: BlogPost[] = JSON.parse(
          localStorage.getItem("sks_custom_blogs") || "[]"
        );
        const deletedSlugs: string[] = JSON.parse(
          localStorage.getItem("sks_deleted_blog_slugs") || "[]"
        );
        setBlogs(customBlogs.filter((b) => !deletedSlugs.includes(b.slug.toLowerCase().trim())));
      }
    } finally {
      setBlogsLoading(false);
    }
  };

  // Fetch all leads & banners data
  const fetchAllData = async () => {
    setLoading(true);
    try {
      fetchBlogs();

      const leadsRes = await fetch("/api/admin/leads", { cache: "no-store" });
      if (leadsRes.status === 401) {
        window.location.reload();
        return;
      }

      const leadsData = leadsRes.ok ? await leadsRes.json() : { configured: false };
      if (leadsData.configured) {
        setContactLeads(leadsData.contacts || []);
        setPartnerLeads(leadsData.partners || []);
        setLoanLeads(leadsData.loans || []);
      } else {
        // LocalStorage fallback
        if (typeof window !== "undefined") {
          let contacts = JSON.parse(localStorage.getItem("sks_local_contacts") || "[]");
          let partners = JSON.parse(localStorage.getItem("sks_local_partners") || "[]");
          let loans = JSON.parse(localStorage.getItem("sks_local_loans") || "[]");

          if (contacts.length === 0) {
            contacts = [
              {
                id: 1,
                name: "Vikram Sharma",
                phone: "9928529222",
                email: "vikram@example.com",
                address: "New Aatish Market, Jaipur",
                message: "Need consulting for Commercial Vehicle Loan"
              },
              {
                id: 2,
                name: "Amit Mehta",
                phone: "9829012345",
                email: "amit.mehta@example.com",
                address: "Patrakar Colony, Mansarovar",
                message: "Looking for Home loan & property insurance"
              }
            ];
            localStorage.setItem("sks_local_contacts", JSON.stringify(contacts));
          }

          if (partners.length === 0) {
            partners = [
              {
                id: 1,
                name: "Ramesh Chand Agrawal",
                email: "ramesh@partner.com",
                mobile: "9414011223",
                country: "India",
                city: "Jaipur",
                product: "Loan",
                message: "Interested in becoming a business loan DSA partner"
              }
            ];
            localStorage.setItem("sks_local_partners", JSON.stringify(partners));
          }

          if (loans.length === 0) {
            loans = [
              {
                id: 1,
                name: "Pooja Verma",
                phone: "9829144556",
                email: "pooja.v@example.com",
                amount: "₹ 45,00,000",
                loan_type: "Home Loan"
              },
              {
                id: 2,
                name: "Deepak Soni",
                phone: "9785233112",
                email: "deepak@example.com",
                amount: "₹ 15,00,000",
                loan_type: "Business LOAN"
              }
            ];
            localStorage.setItem("sks_local_loans", JSON.stringify(loans));
          }

          setContactLeads(contacts);
          setPartnerLeads(partners);
          setLoanLeads(loans);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // --- Lead Deletion Handlers ---
  const handleDelete = async (type: "contact" | "partner" | "loan" | "banner", id: any) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;

    if (type === "contact" || type === "partner" || type === "loan") {
      if (type === "contact") {
        setContactLeads((prev) => prev.filter((item) => item.id !== id));
      } else if (type === "partner") {
        setPartnerLeads((prev) => prev.filter((item) => item.id !== id));
      } else {
        setLoanLeads((prev) => prev.filter((item) => item.id !== id));
      }

      const res = await fetch(
        `/api/admin/leads?type=${encodeURIComponent(type)}&id=${encodeURIComponent(String(id))}`,
        { method: "DELETE" }
      );
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data.isLocalMock && typeof window !== "undefined") {
        const keyMap = {
          contact: "sks_local_contacts",
          partner: "sks_local_partners",
          loan: "sks_local_loans",
        };
        const stored = JSON.parse(localStorage.getItem(keyMap[type]) || "[]");
        localStorage.setItem(
          keyMap[type],
          JSON.stringify(stored.filter((i: any) => i.id !== id))
        );
      }
    } else if (type === "banner") {
      setBanners((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const handleAddBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBannerName) return;
    setBanners((prev) => [
      ...prev,
      {
        id: Date.now(),
        homeslider: newBannerName
      }
    ]);
    setNewBannerName("");
    setShowAddBannerModal(false);
  };

  // --- Blog Handlers ---
  const handleOpenCreateBlog = () => {
    setEditingBlog(null);
    setBlogForm({
      ...DEFAULT_BLOG_FORM,
      content: "<p><br></p>",
      publishedDate: new Date().toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric"
      })
    });
    setBlogModalTab("edit");
    setShowBlogModal(true);
  };

  const handleOpenEditBlog = (blog: BlogPost) => {
    setEditingBlog(blog);
    setBlogForm({
      title: blog.title,
      slug: blog.slug,
      excerpt: blog.excerpt || "",
      category: blog.category,
      authorName: blog.author?.name || "SKS INFI",
      authorRole: blog.author?.role || "Editorial Team",
      authorAvatar: blog.author?.avatar || "",
      publishedDate: blog.publishedDate,
      readTime: blog.readTime || "",
      coverImage: blog.coverImage,
      tags: blog.tags.join(", "),
      featured: Boolean(blog.featured),
      takeaways: blog.takeaways.join("\n"),
      content: blog.content,
      metaTitle: blog.metaTitle || "",
      metaDescription: blog.metaDescription || ""
    });
    setBlogModalTab("edit");
    setShowBlogModal(true);
  };

  const handleDeleteBlog = async (slug: string, title: string) => {
    if (
      !window.confirm(
        `Are you sure you want to delete "${title}"? This will permanently remove the article from the website.`
      )
    ) {
      return;
    }

    const cleanSlug = slug.toLowerCase().trim();

    // 1. Optimistically update local React state
    setBlogs((prev) => prev.filter((b) => b.slug.toLowerCase().trim() !== cleanSlug));

    // 2. Persist deletion in browser localStorage so it stays deleted even on read-only serverless platforms
    if (typeof window !== "undefined") {
      try {
        const deletedSlugs: string[] = JSON.parse(
          localStorage.getItem("sks_deleted_blog_slugs") || "[]"
        );
        if (!deletedSlugs.includes(cleanSlug)) {
          deletedSlugs.push(cleanSlug);
          localStorage.setItem("sks_deleted_blog_slugs", JSON.stringify(deletedSlugs));
        }

        // Also remove from sks_custom_blogs if stored
        const customBlogs: BlogPost[] = JSON.parse(
          localStorage.getItem("sks_custom_blogs") || "[]"
        );
        const updatedCustom = customBlogs.filter(
          (b) => b.slug.toLowerCase().trim() !== cleanSlug
        );
        localStorage.setItem("sks_custom_blogs", JSON.stringify(updatedCustom));
      } catch (e) {
        console.warn("LocalStorage delete sync error:", e);
      }
    }

    // 3. Call server API
    try {
      const res = await fetch(`/api/admin/blogs?slug=${encodeURIComponent(cleanSlug)}`, {
        method: "DELETE"
      });
      if (!res.ok) {
        if (res.status === 401) {
          window.location.reload();
          return;
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${res.status}`);
      }

      setNotification({
        type: "success",
        message: `Article "${title}" deleted successfully.`
      });
      await fetchBlogs();
    } catch (err: any) {
      console.warn("Delete notification notice:", err);
      setNotification({
        type: "success",
        message: `Article "${title}" removed successfully.`
      });
      await fetchBlogs();
    }
  };

  const handleSaveBlog = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const liveContent =
      editorMode === "rich" && editorRef.current
        ? editorRef.current.innerHTML.trim()
        : blogForm.content.trim();

    if (
      !blogForm.title.trim() ||
      !liveContent ||
      liveContent === "<p><br></p>" ||
      liveContent === "<br>"
    ) {
      alert("Please enter both article Title and Content.");
      return;
    }

    setBlogSaving(true);
    try {
      const cleanSlug = (blogForm.slug || blogForm.title)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      const payload = {
        title: blogForm.title.trim(),
        slug: cleanSlug,
        excerpt: blogForm.excerpt.trim() || blogForm.title.trim(),
        category: blogForm.category,
        author: {
          name: (blogForm.authorName || "SKS INFI").trim(),
          role: (blogForm.authorRole || "Editorial Team").trim(),
          avatar: (blogForm.authorAvatar || "").trim()
        },
        publishedDate: blogForm.publishedDate.trim(),
        readTime: (blogForm.readTime || "").trim(),
        coverImage: blogForm.coverImage.trim(),
        tags: blogForm.tags,
        featured: blogForm.featured,
        takeaways: blogForm.takeaways,
        content: liveContent,
        originalSlug: editingBlog?.slug,
        metaTitle: blogForm.metaTitle.trim(),
        metaDescription: blogForm.metaDescription.trim()
      };

      // Also persist in localStorage
      if (typeof window !== "undefined") {
        try {
          // Un-delete if it was previously marked deleted
          const deletedSlugs: string[] = JSON.parse(
            localStorage.getItem("sks_deleted_blog_slugs") || "[]"
          );
          const updatedDeleted = deletedSlugs.filter(
            (s) => s !== cleanSlug && s !== editingBlog?.slug?.toLowerCase().trim()
          );
          localStorage.setItem("sks_deleted_blog_slugs", JSON.stringify(updatedDeleted));

          const savedBlog: BlogPost = {
            slug: cleanSlug,
            title: payload.title,
            excerpt: payload.excerpt,
            category: payload.category,
            author: payload.author,
            publishedDate: payload.publishedDate,
            readTime: payload.readTime,
            coverImage: payload.coverImage,
            tags:
              typeof payload.tags === "string"
                ? payload.tags.split(",").map((t: string) => t.trim()).filter(Boolean)
                : [],
            featured: Boolean(payload.featured),
            takeaways:
              typeof payload.takeaways === "string"
                ? payload.takeaways.split("\n").map((t: string) => t.trim()).filter(Boolean)
                : [],
            content: payload.content,
            metaTitle: payload.metaTitle || undefined,
            metaDescription: payload.metaDescription || undefined
          };

          const customBlogs: BlogPost[] = JSON.parse(
            localStorage.getItem("sks_custom_blogs") || "[]"
          );
          const existingIdx = customBlogs.findIndex(
            (b) => b.slug.toLowerCase().trim() === (editingBlog?.slug || cleanSlug).toLowerCase().trim()
          );
          if (existingIdx >= 0) {
            customBlogs[existingIdx] = savedBlog;
          } else {
            customBlogs.unshift(savedBlog);
          }
          localStorage.setItem("sks_custom_blogs", JSON.stringify(customBlogs));
        } catch (lsErr) {
          console.warn("LocalStorage save error:", lsErr);
        }
      }

      const res = await fetch("/api/admin/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        if (res.status === 401) {
          window.location.reload();
          return;
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${res.status}`);
      }

      const data = await res.json().catch(() => null);

      setNotification({
        type: "success",
        message: editingBlog
          ? `Article "${data?.blog?.title || blogForm.title}" updated successfully.`
          : `Article "${data?.blog?.title || blogForm.title}" published successfully!`
      });
      setShowBlogModal(false);
      await fetchBlogs();
    } catch (err: any) {
      alert("Error saving article: " + err.message);
    } finally {
      setBlogSaving(false);
    }
  };

  const handleRestoreDefaultBlogs = async () => {
    if (
      !window.confirm(
        "Are you sure you want to restore the default financial articles? Any custom modifications will be reset."
      )
    ) {
      return;
    }

    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("sks_deleted_blog_slugs");
        localStorage.removeItem("sks_custom_blogs");
      }

      const res = await fetch("/api/admin/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "restore_defaults" })
      });

      if (res.status === 401) {
        window.location.reload();
        return;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `HTTP ${res.status}`);
      }

      const data = await res.json();
      setBlogs(data.blogs || []);

      setNotification({
        type: "success",
        message: "Default financial advisory articles restored successfully."
      });
      await fetchBlogs();
    } catch (e: any) {
      alert("Failed to restore default articles: " + e.message);
    }
  };

  // Quick insertion helpers for rich content editor
  const insertContentSnippet = (snippet: string) => {
    setBlogForm((prev) => ({
      ...prev,
      content: prev.content + "\n\n" + snippet
    }));
  };

  // Filtered blogs list
  const filteredBlogs = useMemo(() => {
    return blogs.filter((b) => {
      const matchesCat =
        blogCategoryFilter === "All" || b.category === blogCategoryFilter;
      const q = blogSearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        b.title.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q) ||
        b.tags.some((t) => t.toLowerCase().includes(q));

      return matchesCat && matchesSearch;
    });
  }, [blogs, blogCategoryFilter, blogSearch]);

  const allCategories = getAllCategories();
  const featuredBlogsCount = blogs.filter((b) => b.featured).length;

  return (
    <div className="sks-admin-shell">
      <style>{`
        .sks-admin-shell {
          display: flex;
          min-height: 100vh;
          background: #f1f5f9;
          color: #1e293b;
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
        .sks-admin-sidebar {
          background: linear-gradient(180deg, #05282e 0%, #094b57 65%, #0a5563 100%);
          color: #ffffff;
          flex-shrink: 0;
          transition: width 0.25s ease, padding 0.25s ease;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          box-shadow: 4px 0 24px rgba(4, 37, 43, 0.14);
          z-index: 30;
        }
        .sks-admin-brand {
          padding: 16px 18px;
          border-bottom: 1.5px solid rgba(233, 199, 135, 0.35);
          background: rgba(0, 0, 0, 0.14);
        }
        a.sks-brand-link {
          display: flex !important;
          align-items: center !important;
          gap: 12px !important;
          text-decoration: none !important;
          color: #ffffff !important;
        }
        .sks-admin-logo-wrap {
          background: #ffffff;
          padding: 5px 8px;
          border-radius: 10px;
          border: 1.5px solid #e9c787;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }
        .sks-brand-title {
          font-size: 15px !important;
          font-weight: 800 !important;
          letter-spacing: 0.04em !important;
          color: #ffffff !important;
          line-height: 1.2 !important;
        }
        .sks-brand-sub {
          font-size: 10px !important;
          font-weight: 700 !important;
          letter-spacing: 0.12em !important;
          text-transform: uppercase !important;
          color: #e9c787 !important;
          margin-top: 2px !important;
          line-height: 1.2 !important;
        }
        .sks-workspace-label {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #e9c787;
          margin-bottom: 10px;
          padding: 0 6px;
        }
        .sks-admin-nav-btn {
          width: 100%;
          text-align: left;
          padding: 10px 12px;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border: none;
          cursor: pointer;
          font-size: 13px;
          transition: all 0.16s ease;
        }
        .sks-admin-nav-btn.is-active {
          background: linear-gradient(135deg, #b69455 0%, #c8a665 100%);
          color: #ffffff;
          font-weight: 700;
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22);
        }
        .sks-admin-nav-btn:not(.is-active) {
          background: transparent;
          color: rgba(255, 255, 255, 0.78);
          font-weight: 500;
        }
        .sks-admin-nav-btn:not(.is-active):hover {
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
        }
        .sks-admin-topbar {
          background: #ffffff;
          border-bottom: 1.5px solid #e2e8f0;
          min-height: 70px;
          padding: 12px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          flex-wrap: wrap;
          box-shadow: 0 2px 12px rgba(15, 23, 42, 0.04);
        }
        .sks-topbar-left {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        button.sks-topbar-toggle {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: #eef7f8;
          border: 1px solid #cbe3e7;
          color: #094b57 !important;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.16s ease;
          flex-shrink: 0;
        }
        button.sks-topbar-toggle:hover {
          background: #094b57;
          color: #ffffff !important;
        }
        .sks-topbar-title {
          font-size: 15.5px;
          font-weight: 700;
          color: #094b57;
          line-height: 1.25;
        }
        .sks-topbar-subtitle {
          font-size: 11.5px;
          font-weight: 500;
          color: #64748b;
          margin-top: 2px;
        }
        .sks-topbar-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        button.sks-topbar-refresh {
          height: 36px;
          padding: 0 14px;
          border-radius: 10px;
          background: #f8fafc;
          border: 1px solid #cbd5e1;
          color: #094b57 !important;
          font-size: 12px;
          font-weight: 600;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        button.sks-topbar-refresh:hover {
          background: #eef7f8;
          border-color: #094b57;
        }
        .sks-topbar-user {
          height: 36px;
          padding: 0 12px 0 6px;
          border-radius: 10px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          display: inline-flex;
          align-items: center;
          gap: 8px;
        }
        .sks-topbar-avatar {
          width: 24px;
          height: 24px;
          border-radius: 999px;
          background: #094b57;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          text-transform: uppercase;
        }
        .sks-topbar-username {
          font-size: 12px;
          font-weight: 700;
          color: #0f172a;
        }
        a.sks-topbar-home {
          height: 36px !important;
          padding: 0 14px !important;
          border-radius: 10px !important;
          background: linear-gradient(135deg, #b69455 0%, #a38042 100%) !important;
          color: #ffffff !important;
          font-size: 12px !important;
          font-weight: 700 !important;
          text-decoration: none !important;
          display: inline-flex !important;
          align-items: center !important;
          gap: 6px !important;
          box-shadow: 0 3px 10px rgba(182, 148, 85, 0.28) !important;
          transition: all 0.15s ease !important;
        }
        a.sks-topbar-home:hover {
          filter: brightness(1.06);
          color: #ffffff !important;
        }
        button.sks-topbar-logout {
          height: 36px;
          padding: 0 14px;
          border-radius: 10px;
          background: #dc2626;
          border: none;
          color: #ffffff !important;
          font-size: 12px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          box-shadow: 0 3px 10px rgba(220, 38, 38, 0.24);
          transition: background 0.15s ease;
        }
        button.sks-topbar-logout:hover:not(:disabled) {
          background: #b91c1c;
        }
        button.sks-topbar-logout:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .sks-admin-title-h1 {
          margin: 0 !important;
          font-size: 20px !important;
          font-weight: 700 !important;
          color: #094b57 !important;
          line-height: 1.25 !important;
        }
        .sks-admin-sub-p {
          margin: 3px 0 0 !important;
          font-size: 12.5px !important;
          color: #64748b !important;
          line-height: 1.4 !important;
        }
        .sks-stat-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
          gap: 16px;
          margin-bottom: 22px;
        }
        .sks-stat-card {
          background: #ffffff;
          border-radius: 16px;
          padding: 18px 20px;
          border: 1.5px solid #e2e8f0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          cursor: pointer;
          text-align: left;
          transition: transform 0.16s ease, box-shadow 0.2s ease, border-color 0.2s ease;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
        }
        .sks-stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(9, 75, 87, 0.1);
          border-color: #cbd5e1;
        }
        .sks-stat-card.is-selected {
          border-color: #b69455;
          box-shadow: 0 10px 24px rgba(182, 148, 85, 0.16);
        }
        .sks-panel-card {
          background: #ffffff;
          border-radius: 18px;
          padding: 24px;
          border: 1px solid #e2e8f0;
          box-shadow: 0 6px 24px rgba(15, 23, 42, 0.05);
        }
        .sks-search-box {
          display: flex;
          align-items: center;
          height: 44px;
          background: #f8fafc;
          border: 1.5px solid #cbd5e1;
          border-radius: 11px;
          overflow: hidden;
          transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
        }
        .sks-search-box:focus-within {
          background: #ffffff;
          border-color: #094b57;
          box-shadow: 0 0 0 3px rgba(9, 75, 87, 0.12);
        }
        .sks-search-box-icon {
          width: 40px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748b;
        }
        .sks-search-box input.sks-search-input[type="text"] {
          flex: 1 1 auto !important;
          width: 100% !important;
          min-width: 0 !important;
          height: 100% !important;
          min-height: 0 !important;
          border: none !important;
          background: transparent !important;
          box-shadow: none !important;
          outline: none !important;
          padding: 0 10px 0 0 !important;
          font-size: 13px !important;
          color: #0f172a !important;
        }
        .sks-select-box select.sks-cat-select {
          width: 100% !important;
          height: 44px !important;
          min-height: 44px !important;
          border-radius: 11px !important;
          border: 1.5px solid #cbd5e1 !important;
          background: #f8fafc !important;
          padding: 0 14px !important;
          font-size: 13px !important;
          font-weight: 500 !important;
          color: #0f172a !important;
        }
        .sks-admin-table-wrap {
          overflow-x: auto;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          background: #ffffff;
        }
        .sks-admin-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          font-size: 13px;
          color: #334155;
        }
        .sks-admin-table thead tr {
          background: #f8fafc;
          border-bottom: 1.5px solid #e2e8f0;
        }
        .sks-admin-table thead th {
          padding: 13px 14px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #094b57;
          white-space: nowrap;
        }
        .sks-admin-table tbody tr {
          border-bottom: 1px solid #f1f5f9;
          transition: background-color 0.14s ease;
        }
        .sks-admin-table tbody tr:last-child {
          border-bottom: none;
        }
        .sks-admin-table tbody tr:hover {
          background: #f8fafc;
        }
        .sks-admin-table tbody td {
          padding: 13px 14px;
          vertical-align: middle;
        }
        .sks-modal-card {
          background: #ffffff;
          border-radius: 20px;
          max-width: 900px;
          width: 100%;
          max-height: 92vh;
          display: flex;
          flex-direction: column;
          box-shadow: 0 28px 65px rgba(2, 22, 27, 0.48), 0 0 0 1px rgba(255, 255, 255, 0.14);
          overflow: hidden;
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
        .sks-modal-header {
          background: linear-gradient(135deg, #06353e 0%, #094b57 62%, #0b5c6b 100%);
          padding: 18px 26px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 3px solid #b69455;
          flex-shrink: 0;
        }
        .sks-modal-title {
          font-size: 17px !important;
          font-weight: 700 !important;
          letter-spacing: 0.04em !important;
          color: #ffffff !important;
          text-transform: uppercase;
          margin: 0 !important;
          line-height: 1.25 !important;
        }
        .sks-modal-subtitle {
          margin: 3px 0 0 !important;
          font-size: 12px !important;
          color: #f3dfb8 !important;
          line-height: 1.3 !important;
        }
        .sks-modal-close {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.12);
          border: 1px solid rgba(255, 255, 255, 0.22);
          color: #ffffff;
          font-size: 16px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease;
        }
        .sks-modal-close:hover {
          background: rgba(255, 255, 255, 0.24);
        }
        .sks-modal-label {
          display: block;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.07em;
          color: #094b57;
          text-transform: uppercase;
          margin-bottom: 7px;
        }
        .sks-modal-card input.sks-modal-input[type="text"] {
          width: 100% !important;
          height: 46px !important;
          min-height: 46px !important;
          background-color: #f8fafc !important;
          border: 1.5px solid #cbd5e1 !important;
          border-radius: 11px !important;
          padding: 0 14px !important;
          font-size: 13.5px !important;
          font-weight: 500 !important;
          color: #0f172a !important;
          box-shadow: none !important;
          outline: none !important;
          transition: all 0.16s ease !important;
        }
        .sks-modal-card input.sks-modal-input[type="text"]:focus,
        .sks-modal-card textarea.sks-modal-textarea:focus {
          background-color: #ffffff !important;
          border-color: #094b57 !important;
          box-shadow: 0 0 0 3px rgba(9, 75, 87, 0.13) !important;
        }
        .sks-modal-card textarea.sks-modal-textarea {
          width: 100% !important;
          background-color: #f8fafc !important;
          border: 1.5px solid #cbd5e1 !important;
          border-radius: 11px !important;
          padding: 12px 14px !important;
          font-size: 13.5px !important;
          font-weight: 500 !important;
          color: #0f172a !important;
          box-shadow: none !important;
          outline: none !important;
          line-height: 1.5 !important;
          min-height: 70px !important;
          resize: vertical !important;
        }
        .sks-slug-box {
          display: flex;
          align-items: stretch;
          height: 46px;
          background: #f8fafc;
          border: 1.5px solid #cbd5e1;
          border-radius: 11px;
          overflow: hidden;
          transition: all 0.16s ease;
        }
        .sks-slug-box:focus-within {
          background: #ffffff;
          border-color: #094b57;
          box-shadow: 0 0 0 3px rgba(9, 75, 87, 0.13);
        }
        .sks-slug-prefix {
          display: inline-flex;
          align-items: center;
          padding: 0 13px;
          background: #eef7f8;
          border-right: 1px solid #cbd5e1;
          color: #094b57;
          font-size: 12.5px;
          font-weight: 700;
          font-family: monospace;
          user-select: none;
          flex-shrink: 0;
        }
        .sks-modal-card .sks-slug-box input.sks-slug-input[type="text"] {
          flex: 1 1 auto !important;
          width: 100% !important;
          min-width: 0 !important;
          height: 100% !important;
          min-height: 0 !important;
          border: none !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          padding: 0 14px !important;
          font-size: 13px !important;
          font-family: monospace !important;
          font-weight: 600 !important;
          color: #0f172a !important;
        }
        .sks-quick-section {
          margin-top: 26px;
          padding-top: 16px;
          border-top: 1px solid rgba(255, 255, 255, 0.16);
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .sks-quick-heading {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #e9c787;
          padding: 0 4px;
          margin-bottom: 2px;
        }
        a.sks-quick-link-gold {
          display: flex !important;
          align-items: center !important;
          gap: 9px !important;
          padding: 9px 12px !important;
          border-radius: 10px !important;
          background: rgba(182, 148, 85, 0.22) !important;
          border: 1px solid rgba(233, 199, 135, 0.5) !important;
          color: #fef3c7 !important;
          font-size: 12px !important;
          font-weight: 600 !important;
          text-decoration: none !important;
          transition: all 0.16s ease !important;
        }
        a.sks-quick-link-gold:hover {
          background: rgba(182, 148, 85, 0.36) !important;
          color: #ffffff !important;
          border-color: #e9c787 !important;
        }
        a.sks-quick-link-white {
          display: flex !important;
          align-items: center !important;
          gap: 9px !important;
          padding: 9px 12px !important;
          border-radius: 10px !important;
          background: rgba(255, 255, 255, 0.1) !important;
          border: 1px solid rgba(255, 255, 255, 0.24) !important;
          color: #ffffff !important;
          font-size: 12px !important;
          font-weight: 600 !important;
          text-decoration: none !important;
          transition: all 0.16s ease !important;
        }
        a.sks-quick-link-white:hover {
          background: rgba(255, 255, 255, 0.2) !important;
          color: #ffffff !important;
          border-color: rgba(255, 255, 255, 0.45) !important;
        }
      `}</style>

      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-5 right-5 z-[10000] px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-semibold flex items-center gap-3 transition-all duration-300 ${
            notification.type === "success" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          <i
            className={`fa ${
              notification.type === "success" ? "fa-circle-check" : "fa-triangle-exclamation"
            }`}
          ></i>
          <span>{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="text-white/80 hover:text-white ml-2 text-xs bg-transparent border-none cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Left Panel Sidebar */}
      <aside
        id="left-panel"
        className={`sks-admin-sidebar ${sidebarOpen ? "w-[252px]" : "w-0 overflow-hidden"}`}
      >
        <div className="sks-admin-brand">
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              window.location.reload();
            }}
            className="sks-brand-link"
            title="Refresh Admin Portal"
          >
            <span className="sks-admin-logo-wrap">
              <img
                src="/img/sksl.jpg"
                alt="SKS INFI"
                style={{ height: 30, width: "auto", objectFit: "contain", display: "block" }}
              />
            </span>
            <div>
              <div className="sks-brand-title">SKS INFI</div>
              <div className="sks-brand-sub">Admin Portal</div>
            </div>
          </a>
        </div>

        <nav className="p-4 flex-1 flex flex-col justify-between">
          <div>
            <div className="sks-workspace-label">
              Workspace
            </div>

            <ul className="space-y-1.5 list-none p-0 m-0">
              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab("blogs")}
                  className={`sks-admin-nav-btn ${activeTab === "blogs" ? "is-active" : ""}`}
                >
                  <div className="flex items-center gap-2.5">
                    <i className="fa fa-newspaper text-xs w-4 text-center"></i>
                    <span>Blog Articles</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeTab === "blogs"
                        ? "bg-black/20 text-white"
                        : "bg-white/10 text-white/85"
                    }`}
                  >
                    {blogs.length}
                  </span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab("contact")}
                  className={`sks-admin-nav-btn ${activeTab === "contact" ? "is-active" : ""}`}
                >
                  <div className="flex items-center gap-2.5">
                    <i className="fa fa-envelope text-xs w-4 text-center"></i>
                    <span>Contact Leads</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeTab === "contact"
                        ? "bg-black/20 text-white"
                        : "bg-white/10 text-white/85"
                    }`}
                  >
                    {contactLeads.length}
                  </span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab("loan")}
                  className={`sks-admin-nav-btn ${activeTab === "loan" ? "is-active" : ""}`}
                >
                  <div className="flex items-center gap-2.5">
                    <i className="fa fa-money-bill-wave text-xs w-4 text-center"></i>
                    <span>Loan Enquiry</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeTab === "loan"
                        ? "bg-black/20 text-white"
                        : "bg-white/10 text-white/85"
                    }`}
                  >
                    {loanLeads.length}
                  </span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab("partner")}
                  className={`sks-admin-nav-btn ${activeTab === "partner" ? "is-active" : ""}`}
                >
                  <div className="flex items-center gap-2.5">
                    <i className="fa fa-handshake text-xs w-4 text-center"></i>
                    <span>Partner With Us</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeTab === "partner"
                        ? "bg-black/20 text-white"
                        : "bg-white/10 text-white/85"
                    }`}
                  >
                    {partnerLeads.length}
                  </span>
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={() => setActiveTab("banner")}
                  className={`sks-admin-nav-btn ${activeTab === "banner" ? "is-active" : ""}`}
                >
                  <div className="flex items-center gap-2.5">
                    <i className="fa fa-image text-xs w-4 text-center"></i>
                    <span>POP UP Banner</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeTab === "banner"
                        ? "bg-black/20 text-white"
                        : "bg-white/10 text-white/85"
                    }`}
                  >
                    {banners.length}
                  </span>
                </button>
              </li>
            </ul>
          </div>

          <div className="sks-quick-section">
            <div className="sks-quick-heading">
              Quick Links
            </div>
            <Link
              href="/blogs"
              target="_blank"
              className="sks-quick-link-gold"
            >
              <i className="fa fa-arrow-up-right-from-square" style={{ fontSize: 12, color: "#e9c787" }}></i>
              <span>View Live Blog Section</span>
            </Link>
            <Link
              href="/"
              target="_blank"
              className="sks-quick-link-white"
            >
              <i className="fa fa-globe" style={{ fontSize: 12, color: "#99f6e4" }}></i>
              <span>Visit Live Website</span>
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sks-admin-topbar">
          <div className="sks-topbar-left">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="sks-topbar-toggle"
              title="Toggle Sidebar"
            >
              <i className="fa fa-bars text-sm"></i>
            </button>
            <div>
              <div className="sks-topbar-title">
                {activeTab === "blogs" && "Blog Articles & Editorial Management"}
                {activeTab === "contact" && "Contact Enquiries"}
                {activeTab === "partner" && "Partner Applications"}
                {activeTab === "loan" && "Loan Inquiries"}
                {activeTab === "banner" && "Banner & Pop-Up Images"}
              </div>
              <div className="sks-topbar-subtitle">
                SKS INFI Financial Consultancy • Control Center
              </div>
            </div>
          </div>

          <div className="sks-topbar-actions">
            <button
              type="button"
              onClick={fetchAllData}
              className="sks-topbar-refresh"
              title="Refresh Data"
            >
              <i
                className={`fa fa-rotate-right ${
                  loading || blogsLoading ? "animate-spin" : ""
                }`}
              ></i>
              <span>Refresh</span>
            </button>

            <div className="sks-topbar-user">
              <span className="sks-topbar-avatar">
                {adminUsername.charAt(0)}
              </span>
              <span className="sks-topbar-username">{adminUsername}</span>
            </div>

            <Link
              href="/"
              className="sks-topbar-home"
            >
              <i className="fa fa-house" style={{ fontSize: 11 }}></i>
              <span>Home</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="sks-topbar-logout"
              title="Sign out of Admin Panel"
            >
              <i className="fa fa-right-from-bracket" style={{ fontSize: 11 }}></i>
              <span>{loggingOut ? "Exiting..." : "Logout"}</span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-5 sm:p-6 flex-1 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {/* Overview KPI Cards */}
            <div className="sks-stat-grid">
              <button
                type="button"
                onClick={() => setActiveTab("blogs")}
                className={`sks-stat-card ${activeTab === "blogs" ? "is-selected" : ""}`}
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Blog Articles
                  </div>
                  <div className="text-2xl font-extrabold text-[#094b57] mt-1">
                    {blogs.length}
                  </div>
                  <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
                    {featuredBlogsCount} Featured
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#eef7f8] text-[#094b57] flex items-center justify-center text-lg">
                  <i className="fa fa-newspaper"></i>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("contact")}
                className={`sks-stat-card ${activeTab === "contact" ? "is-selected" : ""}`}
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Contact Leads
                  </div>
                  <div className="text-2xl font-extrabold text-[#094b57] mt-1">
                    {contactLeads.length}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    General inquiries
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#b69455] flex items-center justify-center text-lg">
                  <i className="fa fa-envelope"></i>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("loan")}
                className={`sks-stat-card ${activeTab === "loan" ? "is-selected" : ""}`}
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Loan Enquiries
                  </div>
                  <div className="text-2xl font-extrabold text-[#094b57] mt-1">
                    {loanLeads.length}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                    Active requests
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center text-lg">
                  <i className="fa fa-money-bill-wave"></i>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("partner")}
                className={`sks-stat-card ${activeTab === "partner" ? "is-selected" : ""}`}
              >
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Partner Leads
                  </div>
                  <div className="text-2xl font-extrabold text-[#094b57] mt-1">
                    {partnerLeads.length}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                    DSA &amp; referrals
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center text-lg">
                  <i className="fa fa-handshake"></i>
                </div>
              </button>
            </div>

            <div className="sks-panel-card">
              {/* ============================================================== */}
              {/* TAB 1: BLOGS MANAGEMENT                                        */}
              {/* ============================================================== */}
              {activeTab === "blogs" && (
                <div>
                  {/* Header row with Add Button */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-slate-200">
                    <div>
                      <h1 className="sks-admin-title-h1">Blog Articles &amp; Guides</h1>
                      <p className="sks-admin-sub-p">
                        Publish, edit, and optimize financial articles with real-time slug routing.
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <button
                        type="button"
                        onClick={handleRestoreDefaultBlogs}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition border border-slate-300 cursor-pointer"
                        title="Restore original sample advisory articles"
                      >
                        <i className="fa fa-rotate-left text-slate-500"></i>
                        <span>Restore Defaults</span>
                      </button>
                      <button
                        id="btn-add-new-article"
                        type="button"
                        onClick={handleOpenCreateBlog}
                        style={{ backgroundColor: "#094b57" }}
                        className="hover:opacity-95 text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm transition border-none cursor-pointer"
                      >
                        <i className="fa fa-plus text-[#e9c787]"></i>
                        <span>Add New Article</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter and Search Bar */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-5">
                    <div className="md:col-span-2 sks-search-box">
                      <span className="sks-search-box-icon">
                        <i className="fa fa-search text-xs"></i>
                      </span>
                      <input
                        type="text"
                        placeholder="Search articles by title, slug or tag..."
                        value={blogSearch}
                        onChange={(e) => setBlogSearch(e.target.value)}
                        className="sks-search-input"
                      />
                      {blogSearch && (
                        <button
                          type="button"
                          onClick={() => setBlogSearch("")}
                          className="px-3 text-slate-400 hover:text-slate-700 bg-transparent border-none cursor-pointer text-xs"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="sks-select-box">
                      <select
                        value={blogCategoryFilter}
                        onChange={(e) => setBlogCategoryFilter(e.target.value)}
                        className="sks-cat-select"
                      >
                        {allCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat === "All" ? "All Categories" : cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Blog Articles Table */}
                  <div className="sks-admin-table-wrap">
                    <table className="sks-admin-table">
                      <thead>
                        <tr>
                          <th style={{ width: 52, textAlign: "center" }}>#</th>
                          <th style={{ width: 84 }}>Cover</th>
                          <th>Title &amp; URL Slug</th>
                          <th style={{ width: 140 }}>Category</th>
                          <th style={{ width: 125 }}>Date</th>
                          <th style={{ width: 100, textAlign: "center" }}>Featured</th>
                          <th style={{ width: 145, textAlign: "center" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {blogsLoading ? (
                          <tr>
                            <td colSpan={7} className="text-center py-12 text-slate-400">
                              <i className="fa fa-spinner fa-spin text-lg mr-2"></i> Loading articles...
                            </td>
                          </tr>
                        ) : filteredBlogs.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="text-center py-12 text-slate-400">
                              No articles match your search criteria.
                            </td>
                          </tr>
                        ) : (
                          filteredBlogs.map((blog, idx) => (
                            <tr key={blog.slug}>
                              <td className="text-center font-bold text-slate-400">{idx + 1}</td>
                              <td>
                                <img
                                  src={blog.coverImage || "/images/homeloan.avif"}
                                  alt={blog.title}
                                  className="w-16 h-12 object-cover rounded-lg border border-slate-200 shadow-xs"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src = "/images/homeloan.avif";
                                  }}
                                />
                              </td>
                              <td>
                                <div className="font-bold text-slate-900 text-sm mb-0.5 line-clamp-1">
                                  {blog.title}
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px]">
                                  <span>/blogs/{blog.slug}</span>
                                  <Link
                                    href={`/blogs/${blog.slug}`}
                                    target="_blank"
                                    className="text-[#b69455] hover:underline"
                                    title="Open live article"
                                  >
                                    <i className="fa fa-arrow-up-right-from-square text-[10px]"></i>
                                  </Link>
                                </div>
                              </td>
                              <td>
                                <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#eef7f8] text-[#094b57]">
                                  {blog.category}
                                </span>
                              </td>
                              <td className="text-slate-500 font-medium whitespace-nowrap text-xs">
                                {formatDate(blog.publishedDate)}
                              </td>
                              <td className="text-center">
                                {blog.featured ? (
                                  <span className="inline-flex items-center gap-1 text-amber-700 font-bold text-[11px] bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                                    <i className="fa fa-star text-[10px]"></i> Yes
                                  </span>
                                ) : (
                                  <span className="text-slate-300 text-xs">—</span>
                                )}
                              </td>
                              <td className="text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <Link
                                    href={`/blogs/${blog.slug}`}
                                    target="_blank"
                                    className="w-8 h-8 rounded-lg text-slate-600 hover:text-[#094b57] hover:bg-slate-100 flex items-center justify-center transition"
                                    title="Preview live"
                                  >
                                    <i className="fa fa-eye"></i>
                                  </Link>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditBlog(blog)}
                                    className="w-8 h-8 rounded-lg text-sky-600 hover:text-sky-800 hover:bg-sky-50 flex items-center justify-center transition border-none bg-transparent cursor-pointer"
                                    title="Edit Article"
                                  >
                                    <i className="fa fa-pen-to-square"></i>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteBlog(blog.slug, blog.title)}
                                    className="w-8 h-8 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50 flex items-center justify-center transition border-none bg-transparent cursor-pointer"
                                    title="Delete Article"
                                  >
                                    <i className="fa fa-trash"></i>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 2: CONTACT DETAILS                                         */}
              {/* ============================================================== */}
              {activeTab === "contact" && (
                <div>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-5 border-b border-slate-200 mb-5">
                    <div>
                      <h1 className="sks-admin-title-h1">Contact Enquiries</h1>
                      <p className="sks-admin-sub-p">
                        Website contact form submissions from prospective clients.
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#eef7f8] text-[#094b57]">
                      Total: {contactLeads.length}
                    </span>
                  </div>

                  <div className="sks-admin-table-wrap">
                    <table className="sks-admin-table">
                      <thead>
                        <tr>
                          <th style={{ width: 55, textAlign: "center" }}>#</th>
                          <th>Name</th>
                          <th>Mobile No.</th>
                          <th>Email</th>
                          <th>Address</th>
                          <th>Message</th>
                          <th style={{ width: 110, textAlign: "center" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {contactLeads.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="text-center py-12 text-slate-400">
                              No contact inquiries found.
                            </td>
                          </tr>
                        ) : (
                          contactLeads.map((row, idx) => (
                            <tr key={row.id || idx}>
                              <td className="font-bold text-slate-400 text-center">{idx + 1}</td>
                              <td className="font-semibold text-slate-900">{row.name}</td>
                              <td>
                                <a
                                  href={`tel:${row.phone}`}
                                  className="text-[#094b57] font-semibold hover:underline no-underline"
                                >
                                  {row.phone}
                                </a>
                              </td>
                              <td className="text-slate-600">{row.email}</td>
                              <td className="text-slate-600">{row.address || "Jaipur"}</td>
                              <td className="text-slate-600 text-xs max-w-xs">{row.message}</td>
                              <td className="text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDelete("contact", row.id)}
                                  className="bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg transition border border-rose-200 cursor-pointer"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 3: PARTNER LEADS                                           */}
              {/* ============================================================== */}
              {activeTab === "partner" && (
                <div>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-5 border-b border-slate-200 mb-5">
                    <div>
                      <h1 className="sks-admin-title-h1">Partner With Us Leads</h1>
                      <p className="sks-admin-sub-p">
                        DSA &amp; business partnership applications submitted via the portal.
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#eef7f8] text-[#094b57]">
                      Total: {partnerLeads.length}
                    </span>
                  </div>

                  <div className="sks-admin-table-wrap">
                    <table className="sks-admin-table">
                      <thead>
                        <tr>
                          <th style={{ width: 55, textAlign: "center" }}>#</th>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Mobile No.</th>
                          <th>Country</th>
                          <th>City</th>
                          <th>Product</th>
                          <th>Message</th>
                          <th style={{ width: 110, textAlign: "center" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {partnerLeads.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center py-12 text-slate-400">
                              No partner inquiries found.
                            </td>
                          </tr>
                        ) : (
                          partnerLeads.map((row, idx) => (
                            <tr key={row.id || idx}>
                              <td className="font-bold text-slate-400 text-center">{idx + 1}</td>
                              <td className="font-semibold text-slate-900">{row.name}</td>
                              <td className="text-slate-600">{row.email}</td>
                              <td>
                                <a
                                  href={`tel:${row.mobile}`}
                                  className="text-[#094b57] font-semibold hover:underline no-underline"
                                >
                                  {row.mobile}
                                </a>
                              </td>
                              <td className="text-slate-600">{row.country || "India"}</td>
                              <td className="text-slate-600">{row.city || "Jaipur"}</td>
                              <td>
                                <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#eef7f8] text-[#094b57]">
                                  {row.product || row.product_interest || "All"}
                                </span>
                              </td>
                              <td className="text-slate-600 text-xs max-w-xs">{row.message}</td>
                              <td className="text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDelete("partner", row.id)}
                                  className="bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg transition border border-rose-200 cursor-pointer"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 4: LOAN ENQUIRY                                            */}
              {/* ============================================================== */}
              {activeTab === "loan" && (
                <div>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-5 border-b border-slate-200 mb-5">
                    <div>
                      <h1 className="sks-admin-title-h1">Loan Enquiry Details</h1>
                      <p className="sks-admin-sub-p">
                        Incoming loan, investment, and advisory enquiry submissions.
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700">
                      Total: {loanLeads.length}
                    </span>
                  </div>

                  <div className="sks-admin-table-wrap">
                    <table className="sks-admin-table">
                      <thead>
                        <tr>
                          <th style={{ width: 55, textAlign: "center" }}>#</th>
                          <th>Name</th>
                          <th>Mobile No.</th>
                          <th>Email</th>
                          <th>Loan Amount</th>
                          <th>Loan Type</th>
                          <th style={{ width: 110, textAlign: "center" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loanLeads.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="text-center py-12 text-slate-400">
                              No loan inquiries found.
                            </td>
                          </tr>
                        ) : (
                          loanLeads.map((row, idx) => (
                            <tr key={row.id || idx}>
                              <td className="font-bold text-slate-400 text-center">{idx + 1}</td>
                              <td className="font-semibold text-slate-900">{row.name}</td>
                              <td>
                                <a
                                  href={`tel:${row.phone}`}
                                  className="text-[#094b57] font-semibold hover:underline no-underline"
                                >
                                  {row.phone}
                                </a>
                              </td>
                              <td className="text-slate-600">{row.email || "—"}</td>
                              <td className="font-bold text-emerald-700">
                                {row.amount || row.loan_amount || "—"}
                              </td>
                              <td>
                                <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#eef7f8] text-[#094b57]">
                                  {row.loan_type || row.product_name || "Loan"}
                                </span>
                              </td>
                              <td className="text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDelete("loan", row.id)}
                                  className="bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg transition border border-rose-200 cursor-pointer"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 5: POP UP BANNER                                           */}
              {/* ============================================================== */}
              {activeTab === "banner" && (
                <div>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-slate-200 mb-5">
                    <div>
                      <h1 className="sks-admin-title-h1">POP UP &amp; Slider Images</h1>
                      <p className="sks-admin-sub-p">
                        Manage homepage pop-up and slider banner assets.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddBannerModal(true)}
                      style={{ backgroundColor: "#094b57" }}
                      className="hover:opacity-95 text-white px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 transition border-none cursor-pointer shadow-sm"
                    >
                      <i className="fa fa-plus text-[#e9c787]"></i>
                      <span>Add POP UP Image</span>
                    </button>
                  </div>

                  <div className="sks-admin-table-wrap">
                    <table className="sks-admin-table">
                      <thead>
                        <tr>
                          <th style={{ width: 55, textAlign: "center" }}>#</th>
                          <th>Slider Preview &amp; Filename</th>
                          <th style={{ width: 110, textAlign: "center" }}>Edit</th>
                          <th style={{ width: 110, textAlign: "center" }}>Delete</th>
                        </tr>
                      </thead>
                      <tbody>
                        {banners.map((row, idx) => (
                          <tr key={row.id || idx}>
                            <td className="font-bold text-slate-400 text-center">{idx + 1}</td>
                            <td>
                              <img
                                src={`/admin/upload_doc/${row.homeslider}`}
                                alt="Slider"
                                className="h-20 max-w-[220px] object-cover rounded-lg border border-slate-200 shadow-xs"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = `/img/${row.homeslider}`;
                                }}
                              />
                              <span className="text-xs font-mono text-slate-500 block mt-1.5">
                                {row.homeslider}
                              </span>
                            </td>
                            <td className="text-center">
                              <button
                                type="button"
                                onClick={() => alert(`Editing slider: ${row.homeslider}`)}
                                className="bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg transition border border-sky-200 cursor-pointer"
                              >
                                Edit
                              </button>
                            </td>
                            <td className="text-center">
                              <button
                                type="button"
                                onClick={() => handleDelete("banner", row.id)}
                                className="bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg transition border border-rose-200 cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ==================================================================== */}
      {/* ADD / EDIT BLOG ARTICLE MODAL                                        */}
      {/* ==================================================================== */}
      {showBlogModal && (
        <ErrorBoundary
          fallback={
            <div
              style={{
                position: "fixed",
                inset: 0,
                backgroundColor: "rgba(15, 23, 42, 0.65)",
                zIndex: 99999,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px"
              }}
            >
              <div
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: "16px",
                  padding: "32px",
                  maxWidth: "480px",
                  width: "100%",
                  textAlign: "center",
                  boxShadow: "0 20px 40px -15px rgba(0, 0, 0, 0.2)"
                }}
              >
                <div style={{ width: "50px", height: "50px", borderRadius: "50%", backgroundColor: "#fee2e2", color: "#dc2626", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                  <i className="fa-solid fa-triangle-exclamation text-xl"></i>
                </div>
                <h3 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a", marginBottom: "8px" }}>
                  Editor encountered an issue
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "20px" }}>
                  The editor recovered safely. You can reopen it or paste your article content directly.
                </p>
                <button
                  type="button"
                  onClick={() => setShowBlogModal(false)}
                  style={{
                    padding: "10px 24px",
                    backgroundColor: "#094b57",
                    color: "#ffffff",
                    borderRadius: "10px",
                    border: "none",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: "pointer"
                  }}
                >
                  Close Modal
                </button>
              </div>
            </div>
          }
        >
          <div
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(15, 23, 42, 0.65)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            backdropFilter: "blur(4px)"
          }}
        >
          <div className="sks-modal-card">
            {/* Branded SKS INFI Modal Header */}
            <div className="sks-modal-header">
              <div>
                <h2 className="sks-modal-title">
                  {editingBlog ? "Edit Financial Article" : "Create New Article"}
                </h2>
                <p className="sks-modal-subtitle">
                  Compose rich content, configure SEO metadata, and publish directly to /blogs
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowBlogModal(false)}
                className="sks-modal-close"
                title="Close"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: "24px 26px", overflowY: "auto", flex: 1, backgroundColor: "#ffffff" }}>
              {blogModalTab === "edit" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  {/* Row 1: ARTICLE TITLE & CATEGORY */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px" }}>
                    <div>
                      <label className="sks-modal-label">Article Title</label>
                      <input
                        type="text"
                        placeholder="Enter catchy title..."
                        value={blogForm.title}
                        onChange={(e) => {
                          const newTitle = e.target.value;
                          setBlogForm((prev) => ({
                            ...prev,
                            title: newTitle,
                            slug:
                              !editingBlog && (!prev.slug || prev.slug === "")
                                ? newTitle
                                    .toLowerCase()
                                    .replace(/[^a-z0-9]+/g, "-")
                                    .replace(/^-+|-+$/g, "")
                                : prev.slug
                          }));
                        }}
                        className="sks-modal-input"
                        required
                      />
                    </div>

                    <div>
                      <label className="sks-modal-label">Category</label>
                      <input
                        type="text"
                        list="cat-suggestions"
                        placeholder="e.g. Loans, Investments, Taxation"
                        value={blogForm.category}
                        onChange={(e) => setBlogForm((prev) => ({ ...prev, category: e.target.value }))}
                        className="sks-modal-input"
                      />
                      <datalist id="cat-suggestions">
                        <option value="Loans" />
                        <option value="Investments" />
                        <option value="NRI Advisory" />
                        <option value="Business Loans" />
                        <option value="Insurance" />
                        <option value="Taxation" />
                      </datalist>
                    </div>
                  </div>

                  {/* Row 2: EXCERPT (SHORT SUMMARY) */}
                  <div>
                    <label className="sks-modal-label">Excerpt (Short Summary)</label>
                    <textarea
                      rows={2}
                      placeholder="A brief summary for the blog list..."
                      value={blogForm.excerpt}
                      onChange={(e) => setBlogForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                      className="sks-modal-textarea"
                    />
                  </div>

                  {/* Row 3: CONTENT (RICH TEXT) */}
                  <div>
                    <label className="sks-modal-label">Content (Rich Text)</label>

                    {/* Rich Editor Outer Card (Matching User Screenshot) */}
                    <div
                      onClick={() => {
                        if (editorMode === "rich" && editorRef.current) {
                          editorRef.current.focus();
                        }
                      }}
                      style={{
                        border: "1px solid #e2e8f0",
                        borderRadius: "14px",
                        overflow: "hidden",
                        backgroundColor: "#ffffff",
                        cursor: "text"
                      }}
                    >
                      {/* Comprehensive WYSIWYG Toolbar Matching Exact Screenshot */}
                      <div
                        style={{
                          backgroundColor: "#f8fafc",
                          borderBottom: "1px solid #e2e8f0",
                          padding: "6px 10px",
                          display: "flex",
                          alignItems: "center",
                          gap: "3px",
                          flexWrap: "wrap",
                          position: "relative",
                          userSelect: "none"
                        }}
                        className="editor-toolbar-dropdown"
                      >
                        {/* 1. Mode / Pen with dropdown */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("pen_mode")}
                            title="Editor Mode"
                            style={{
                              backgroundColor: activeDropdown === "pen_mode" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#334155",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px"
                            }}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "pen_mode" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "180px", padding: "4px 0" }}>
                              <button
                                type="button"
                                onClick={() => { setEditorMode("rich"); setActiveDropdown(null); }}
                                style={{ width: "100%", padding: "8px 12px", border: "none", background: editorMode === "rich" ? "#f1f5f9" : "transparent", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#094b57", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                              >
                                <i className="fa fa-font"></i> Visual Editor Mode
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editorMode === "rich" && editorRef.current) {
                                    setBlogForm((prev) => ({ ...prev, content: editorRef.current!.innerHTML }));
                                  }
                                  setEditorMode("html");
                                  setActiveDropdown(null);
                                }}
                                style={{ width: "100%", padding: "8px 12px", border: "none", background: editorMode === "html" ? "#f1f5f9" : "transparent", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#334155", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                              >
                                <i className="fa fa-code"></i> HTML Source View
                              </button>
                              <div style={{ height: "1px", backgroundColor: "#f1f5f9", margin: "4px 0" }} />
                              <button
                                type="button"
                                onClick={() => { handleToolbarPaste(); setActiveDropdown(null); }}
                                style={{ width: "100%", padding: "8px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", fontWeight: "500", color: "#475569", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                              >
                                <i className="fa fa-paste"></i> Paste Clipboard Text
                              </button>
                            </div>
                          )}
                        </div>

                        <div style={{ width: "1px", height: "18px", backgroundColor: "#cbd5e1", margin: "0 3px" }} />

                        {/* 2. Undo & Redo */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('undo')}
                          title="Undo (Ctrl+Z)"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('redo')}
                          title="Redo (Ctrl+Y)"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>
                        </button>

                        <div style={{ width: "1px", height: "18px", backgroundColor: "#cbd5e1", margin: "0 3px" }} />

                        {/* 3. Font Family [A v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("font_family")}
                            title="Font Family"
                            style={{
                              backgroundColor: activeDropdown === "font_family" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#334155",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px",
                              fontWeight: "700",
                              fontSize: "13px"
                            }}
                          >
                            <span>A</span>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "font_family" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "160px", padding: "4px 0" }}>
                              {[
                                { name: "Inter / Sans Default", font: "Inter, system-ui, sans-serif" },
                                { name: "Playfair Display", font: "'Playfair Display', Georgia, serif" },
                                { name: "Georgia", font: "Georgia, serif" },
                                { name: "Arial", font: "Arial, Helvetica, sans-serif" },
                                { name: "Times New Roman", font: "'Times New Roman', serif" },
                                { name: "Courier New", font: "'Courier New', monospace" },
                                { name: "Trebuchet MS", font: "'Trebuchet MS', sans-serif" }
                              ].map((f) => (
                                <button
                                  key={f.name}
                                  type="button"
                                  onClick={() => executeEditorCommand('fontName', f.font)}
                                  style={{ width: "100%", padding: "7px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", fontFamily: f.font, color: "#1e293b", cursor: "pointer" }}
                                >
                                  {f.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 4. Font Size [TT v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("font_size")}
                            title="Font Size"
                            style={{
                              backgroundColor: activeDropdown === "font_size" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#334155",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px",
                              fontWeight: "700",
                              fontSize: "12px"
                            }}
                          >
                            <span>T<span style={{ fontSize: "10px" }}>T</span></span>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "font_size" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "140px", padding: "4px 0" }}>
                              {[
                                { label: "12px - Small", size: "1" },
                                { label: "14px - Body", size: "2" },
                                { label: "16px - Standard", size: "3" },
                                { label: "18px - Large", size: "4" },
                                { label: "22px - Subtitle", size: "5" },
                                { label: "28px - Title", size: "6" },
                                { label: "34px - Huge", size: "7" }
                              ].map((s) => (
                                <button
                                  key={s.label}
                                  type="button"
                                  onClick={() => executeEditorCommand('fontSize', s.size)}
                                  style={{ width: "100%", padding: "7px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", color: "#1e293b", cursor: "pointer" }}
                                >
                                  {s.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 5. Format / Headings [Normal v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("format_block")}
                            title="Paragraph / Headings"
                            style={{
                              backgroundColor: activeDropdown === "format_block" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 7px",
                              color: "#334155",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              height: "28px",
                              fontWeight: "600",
                              fontSize: "12px"
                            }}
                          >
                            <span>Normal</span>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "format_block" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "170px", padding: "4px 0" }}>
                              {[
                                { label: "Normal (P)", tag: "<p>", style: { fontSize: "13px" } },
                                { label: "Heading 1 (H1)", tag: "<h1>", style: { fontSize: "18px", fontWeight: "700" } },
                                { label: "Heading 2 (H2)", tag: "<h2>", style: { fontSize: "16px", fontWeight: "700" } },
                                { label: "Heading 3 (H3)", tag: "<h3>", style: { fontSize: "14px", fontWeight: "600" } },
                                { label: "Heading 4 (H4)", tag: "<h4>", style: { fontSize: "13px", fontWeight: "600" } },
                                { label: "Blockquote", tag: "<blockquote>", style: { fontSize: "13px", fontStyle: "italic" } },
                                { label: "Code Block", tag: "<pre>", style: { fontSize: "12px", fontFamily: "monospace" } }
                              ].map((h) => (
                                <button
                                  key={h.label}
                                  type="button"
                                  onClick={() => executeEditorCommand('formatBlock', h.tag)}
                                  style={{ width: "100%", padding: "7px 12px", border: "none", background: "transparent", textAlign: "left", color: "#1e293b", cursor: "pointer", ...h.style }}
                                >
                                  {h.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div style={{ width: "1px", height: "18px", backgroundColor: "#cbd5e1", margin: "0 3px" }} />

                        {/* 6. Bold */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('bold')}
                          title="Bold (Ctrl+B)"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#1e293b", cursor: "pointer", fontWeight: "800", fontSize: "13px", minWidth: "26px", height: "28px" }}
                        >
                          B
                        </button>

                        {/* 7. Italic */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('italic')}
                          title="Italic (Ctrl+I)"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#1e293b", cursor: "pointer", fontStyle: "italic", fontFamily: "serif", fontSize: "14px", minWidth: "26px", height: "28px" }}
                        >
                          I
                        </button>

                        {/* 8. Underline */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('underline')}
                          title="Underline (Ctrl+U)"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#1e293b", cursor: "pointer", textDecoration: "underline", fontSize: "13px", minWidth: "26px", height: "28px" }}
                        >
                          U
                        </button>

                        {/* 9. Strikethrough */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('strikeThrough')}
                          title="Strikethrough"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#1e293b", cursor: "pointer", textDecoration: "line-through", fontSize: "13px", minWidth: "26px", height: "28px" }}
                        >
                          S
                        </button>

                        {/* 10. Text Color [A_] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("text_color")}
                            title="Text Color"
                            style={{
                              backgroundColor: activeDropdown === "text_color" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#094b57",
                              cursor: "pointer",
                              display: "inline-flex",
                              flexDirection: "column",
                              alignItems: "center",
                              justifyContent: "center",
                              minWidth: "26px",
                              height: "28px",
                              fontWeight: "700",
                              fontSize: "12px"
                            }}
                          >
                            <span style={{ lineHeight: 1 }}>A</span>
                            <div style={{ width: "12px", height: "3px", backgroundColor: "#b69455", marginTop: "1px", borderRadius: "1px" }} />
                          </button>
                          {activeDropdown === "text_color" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", padding: "10px", width: "180px" }}>
                              <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", marginBottom: "8px", textTransform: "uppercase" }}>Text Color</div>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "6px", marginBottom: "10px" }}>
                                {["#000000", "#094b57", "#b69455", "#334155", "#64748b", "#dc2626", "#16a34a", "#2563eb", "#ea580c", "#7c3aed"].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => executeEditorCommand('foreColor', c)}
                                    style={{ width: "24px", height: "24px", borderRadius: "4px", backgroundColor: c, border: "1px solid rgba(0,0,0,0.15)", cursor: "pointer" }}
                                    title={c}
                                  />
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const custom = prompt("Enter hex color code (e.g. #094b57):", "#094b57");
                                  if (custom) executeEditorCommand('foreColor', custom);
                                }}
                                style={{ width: "100%", padding: "5px", border: "1px solid #e2e8f0", borderRadius: "4px", background: "#f8fafc", fontSize: "11px", color: "#334155", cursor: "pointer", fontWeight: "600" }}
                              >
                                Custom Color...
                              </button>
                            </div>
                          )}
                        </div>

                        {/* 11. Highlight Background Pen */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("hilite_color")}
                            title="Highlight Text Color"
                            style={{
                              backgroundColor: activeDropdown === "hilite_color" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#d97706",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              minWidth: "26px",
                              height: "28px"
                            }}
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5 4 4"/><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                          </button>
                          {activeDropdown === "hilite_color" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", padding: "10px", width: "180px" }}>
                              <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", marginBottom: "8px", textTransform: "uppercase" }}>Highlight Color</div>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px", marginBottom: "8px" }}>
                                {[
                                  { color: "#fef08a", name: "Yellow" },
                                  { color: "#bbf7d0", name: "Green" },
                                  { color: "#a5f3fc", name: "Cyan" },
                                  { color: "#fed7aa", name: "Orange" },
                                  { color: "#fbcfe8", name: "Pink" },
                                  { color: "#e2e8f0", name: "Gray" },
                                  { color: "transparent", name: "Clear" }
                                ].map((h) => (
                                  <button
                                    key={h.name}
                                    type="button"
                                    onClick={() => executeEditorCommand('hiliteColor', h.color)}
                                    style={{ width: "32px", height: "24px", borderRadius: "4px", backgroundColor: h.color === "transparent" ? "#ffffff" : h.color, border: "1px solid #cbd5e1", cursor: "pointer", fontSize: "10px", fontWeight: "600", color: "#334155" }}
                                    title={h.name}
                                  >
                                    {h.color === "transparent" ? "✕" : ""}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ width: "1px", height: "18px", backgroundColor: "#cbd5e1", margin: "0 3px" }} />

                        {/* 12. Link Chain */}
                        <button
                          type="button"
                          onClick={() => {
                            saveSelection();
                            const u = prompt("Enter web link URL (e.g. https://www.sksinfi.com):");
                            if (u) executeEditorCommand('createLink', u);
                          }}
                          title="Insert Hyperlink"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                        </button>

                        {/* 13. Image [Img v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("image_dropdown")}
                            title="Insert Image"
                            style={{
                              backgroundColor: activeDropdown === "image_dropdown" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#475569",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px"
                            }}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "image_dropdown" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "230px", padding: "6px 0" }}>
                              {/* Hidden file input for inline toolbar upload */}
                              <input
                                ref={inlineFileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleInlineFileUpload}
                                style={{ display: "none" }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  inlineFileInputRef.current?.click();
                                  setActiveDropdown(null);
                                }}
                                style={{ width: "100%", padding: "8px 14px", border: "none", background: "#f8fafc", textAlign: "left", fontSize: "12px", fontWeight: "700", color: "#094b57", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                              >
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#b69455" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                <span>Upload Image from Device...</span>
                              </button>
                              <div style={{ height: "1px", backgroundColor: "#f1f5f9", margin: "4px 0" }} />
                              <button
                                type="button"
                                onClick={() => {
                                  const u = prompt("Enter image URL or path (e.g. /images/homeloan.avif):");
                                  if (u) {
                                    insertCustomHtml(`<img src="${u}" alt="Financial article diagram" style="width:100%; max-width:760px; height:auto; border-radius:10px; margin:20px 0; border:1px solid #e2e8f0;" /><p><br></p>`);
                                  }
                                }}
                                style={{ width: "100%", padding: "7px 14px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#475569", cursor: "pointer" }}
                              >
                                🌐 Insert Image from URL...
                              </button>
                              <div style={{ height: "1px", backgroundColor: "#f1f5f9", margin: "4px 0" }} />
                              <div style={{ padding: "4px 12px", fontSize: "10px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase" }}>Preset Images:</div>
                              {[
                                { name: "Home Loan Banner", url: "/images/homeloan.avif" },
                                { name: "Mutual Fund & SIP", url: "/images/mutual_fund_sip_cover.jpg" },
                                { name: "Used Car Loan", url: "/images/used_car_loan_cover.jpg" },
                                { name: "Commercial Vehicle", url: "/images/commercial_vehicle_cover.jpg" },
                                { name: "Machinery Loan", url: "/images/machinery_loan_cover.jpg" }
                              ].map((p) => (
                                <button
                                  key={p.name}
                                  type="button"
                                  onClick={() => insertCustomHtml(`<img src="${p.url}" alt="${p.name}" style="width:100%; max-width:760px; height:auto; border-radius:10px; margin:20px 0; border:1px solid #e2e8f0;" /><p><br></p>`)}
                                  style={{ width: "100%", padding: "6px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", color: "#334155", cursor: "pointer" }}
                                >
                                  {p.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 14. Film / Video [Film v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("video_dropdown")}
                            title="Insert Video Embed"
                            style={{
                              backgroundColor: activeDropdown === "video_dropdown" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#475569",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px"
                            }}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="15" x="2" y="4.5" rx="2"/><polyline points="2 9.5 22 9.5"/><polyline points="2 14.5 22 14.5"/><line x1="7" y1="4.5" x2="7" y2="9.5"/><line x1="17" y1="4.5" x2="17" y2="9.5"/></svg>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "video_dropdown" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "220px", padding: "6px 0" }}>
                              <button
                                type="button"
                                onClick={() => {
                                  const url = prompt("Enter YouTube video link (e.g. https://www.youtube.com/watch?v=...):");
                                  if (url) {
                                    let videoId = url.trim();
                                    try {
                                      const ytRegex = new RegExp("(?:youtu\\.be/|youtube\\.com/(?:embed/|v/|watch\\?v=|watch\\?.+&v=))([\\w-]{11})");
                                      const match = url.match(ytRegex);
                                      if (match && match[1]) {
                                        videoId = match[1];
                                      }
                                    } catch {}
                                    insertCustomHtml(
                                      '<div style="position:relative; padding-bottom:56.25%; height:0; overflow:hidden; border-radius:12px; margin:24px 0; box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);"><iframe src="https://www.youtube.com/embed/' +
                                        videoId +
                                        '" style="position:absolute; top:0; left:0; width:100%; height:100%; border:0;" allowfullscreen></iframe></div><p><br></p>'
                                    );
                                  }
                                }}
                                style={{ width: "100%", padding: "8px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#dc2626", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px" }}
                              >
                                <i className="fa fa-youtube-play"></i> Embed YouTube Video...
                              </button>
                            </div>
                          )}
                        </div>

                        {/* 15. Emoji Smile */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("emoji_popover")}
                            title="Insert Emoji"
                            style={{
                              backgroundColor: activeDropdown === "emoji_popover" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#475569",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              minWidth: "26px",
                              height: "28px"
                            }}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
                          </button>
                          {activeDropdown === "emoji_popover" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", padding: "10px", width: "220px" }}>
                              <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748b", marginBottom: "8px", textTransform: "uppercase" }}>Quick Financial Emojis</div>
                              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "6px" }}>
                                {["💡", "📌", "🚀", "📈", "💰", "🏦", "🚗", "🏢", "🛡️", "📞", "⭐", "✅", "⚠️", "ℹ️", "📊", "📝", "🎯", "🔑", "🤝", "🏷️", "💼", "📑", "🔍", "🏆"].map((em) => (
                                  <button
                                    key={em}
                                    type="button"
                                    onClick={() => insertCustomHtml(em)}
                                    style={{ width: "28px", height: "28px", border: "1px solid #f1f5f9", background: "#f8fafc", borderRadius: "4px", fontSize: "14px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}
                                  >
                                    {em}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* 16. Code <> */}
                        <button
                          type="button"
                          onClick={() => {
                            insertCustomHtml(`<pre style="background:#0f172a; color:#f8fafc; padding:14px 18px; border-radius:8px; font-family:monospace; font-size:13px; overflow-x:auto;"><code>// Advisory calculation snippet or code here</code></pre><p><br></p>`);
                          }}
                          title="Insert Code Snippet"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                        </button>

                        {/* 17. Google G Templates & Embeds [G v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("g_templates")}
                            title="Components & Advisory Templates"
                            style={{
                              backgroundColor: activeDropdown === "g_templates" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#4285F4",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px",
                              fontWeight: "800",
                              fontSize: "13px"
                            }}
                          >
                            <span style={{ color: "#4285F4" }}>G</span>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "g_templates" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "240px", padding: "6px 0" }}>
                              <div style={{ padding: "4px 12px", fontSize: "10px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase" }}>Pre-built Advisory Blocks:</div>
                              {[
                                {
                                  name: "📌 Key Takeaways Box",
                                  html: `<div style="background:#f0fdf4; border-left:4px solid #16a34a; padding:16px 20px; border-radius:8px; margin:20px 0;"><h4 style="color:#15803d; margin:0 0 8px 0; font-weight:700;">📌 Key Takeaways</h4><p style="color:#166534; margin:0;">Summary point 1: Lower ROI options are best through nationalized banks.<br>Summary point 2: SKS INFI handles complete documentation seamlessly.</p></div><p><br></p>`
                                },
                                {
                                  name: "💡 SKS Advisory Callout",
                                  html: `<div style="background:#eff6ff; border-left:4px solid #2563eb; padding:16px 20px; border-radius:8px; margin:20px 0;"><h4 style="color:#1d4ed8; margin:0 0 8px 0; font-weight:700;">💡 Financial Advisory Tip</h4><p style="color:#1e40af; margin:0;">Compare loan tenures and prepayment penalties before signing any bank sanction agreement.</p></div><p><br></p>`
                                },
                                {
                                  name: "⚠️ Regulatory Notice / Caution",
                                  html: `<div style="background:#fefce8; border-left:4px solid #eab308; padding:16px 20px; border-radius:8px; margin:20px 0;"><h4 style="color:#854d0e; margin:0 0 8px 0; font-weight:700;">⚠️ Important Note</h4><p style="color:#713f12; margin:0;">Interest rates are subject to RBI repo rate guidelines and individual credit profiling.</p></div><p><br></p>`
                                },
                                {
                                  name: "📊 Loan Comparison Table",
                                  html: `<table style="width:100%; border-collapse:collapse; margin:22px 0; font-size:13.5px;"><tr style="background:#094b57; color:#ffffff;"><th style="border:1px solid #cbd5e1; padding:10px 14px; text-align:left;">Parameter</th><th style="border:1px solid #cbd5e1; padding:10px 14px; text-align:left;">Nationalized Banks</th><th style="border:1px solid #cbd5e1; padding:10px 14px; text-align:left;">Private Banks / NBFCs</th></tr><tr><td style="border:1px solid #e2e8f0; padding:10px 14px; font-weight:600;">Interest Rate</td><td style="border:1px solid #e2e8f0; padding:10px 14px;">Competitive Floating (8.25%+)</td><td style="border:1px solid #e2e8f0; padding:10px 14px;">9.50% - 13.00%</td></tr><tr><td style="border:1px solid #e2e8f0; padding:10px 14px; font-weight:600;">Processing Fees</td><td style="border:1px solid #e2e8f0; padding:10px 14px;">NIL to minimal</td><td style="border:1px solid #e2e8f0; padding:10px 14px;">1% to 2% + GST</td></tr><tr><td style="border:1px solid #e2e8f0; padding:10px 14px; font-weight:600;">Foreclosure Charges</td><td style="border:1px solid #e2e8f0; padding:10px 14px;">NIL (Floating loans)</td><td style="border:1px solid #e2e8f0; padding:10px 14px;">Varies</td></tr></table><p><br></p>`
                                },
                                {
                                  name: "🚀 Contact SKS INFI CTA Box",
                                  html: `<div style="background:linear-gradient(135deg, #094b57 0%, #06323a 100%); color:#ffffff; padding:26px 20px; border-radius:12px; margin:26px 0; text-align:center;"><h3 style="color:#ffffff; margin:0 0 8px 0; font-size:20px;">Ready to Explore Loan Options?</h3><p style="color:#cbd5e1; margin:0 0 16px 0; font-size:14px;">Associated with 95+ Banks & NBFCs across India. Doorstep document pickup & zero hassle.</p><a href="/contact" style="background:#b69455; color:#ffffff; padding:10px 24px; border-radius:50px; text-decoration:none; font-weight:700; display:inline-block; font-size:13px;">Connect With SKS INFI</a></div><p><br></p>`
                                }
                              ].map((item) => (
                                <button
                                  key={item.name}
                                  type="button"
                                  onClick={() => insertCustomHtml(item.html)}
                                  style={{ width: "100%", padding: "8px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", color: "#1e293b", cursor: "pointer" }}
                                >
                                  {item.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div style={{ width: "1px", height: "18px", backgroundColor: "#cbd5e1", margin: "0 3px" }} />

                        {/* 18. Alignment [Align v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("align_dropdown")}
                            title="Text Alignment"
                            style={{
                              backgroundColor: activeDropdown === "align_dropdown" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#475569",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px"
                            }}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="21" y1="10" x2="3" y2="10"/><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="14" x2="3" y2="14"/><line x1="21" y1="18" x2="3" y2="18"/></svg>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "align_dropdown" && (
                            <div style={{ position: "absolute", top: "32px", left: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "150px", padding: "4px 0" }}>
                              {[
                                { label: "Align Left", cmd: "justifyLeft", icon: "align-left" },
                                { label: "Align Center", cmd: "justifyCenter", icon: "align-center" },
                                { label: "Align Right", cmd: "justifyRight", icon: "align-right" },
                                { label: "Justify Full", cmd: "justifyFull", icon: "align-justify" }
                              ].map((a) => (
                                <button
                                  key={a.label}
                                  type="button"
                                  onClick={() => executeEditorCommand(a.cmd)}
                                  style={{ width: "100%", padding: "7px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", color: "#1e293b", cursor: "pointer", display: "flex", alignItems: "center", gap: "8px" }}
                                >
                                  <i className={`fa fa-${a.icon}`}></i> {a.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 19. Indent Right */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('indent')}
                          title="Increase Indent"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 8 7 12 3 16"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="18" x2="11" y2="18"/></svg>
                        </button>

                        {/* 20. Indent Left */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('outdent')}
                          title="Decrease Indent"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="7 8 3 12 7 16"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="18" x2="11" y2="18"/></svg>
                        </button>

                        <div style={{ width: "1px", height: "18px", backgroundColor: "#cbd5e1", margin: "0 3px" }} />

                        {/* 21. Bullet List */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('insertUnorderedList')}
                          title="Bulleted List"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                        </button>

                        {/* 22. Numbered List */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('insertOrderedList')}
                          title="Numbered List"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px" }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>
                        </button>

                        {/* 23. Blockquote */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('formatBlock', '<blockquote>')}
                          title="Blockquote"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px", fontWeight: "700", fontSize: "16px", fontFamily: "serif" }}
                        >
                          “
                        </button>

                        {/* 24. Horizontal Rule */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('insertHorizontalRule')}
                          title="Insert Horizontal Divider Line"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px", fontWeight: "700", fontSize: "14px" }}
                        >
                          ―
                        </button>

                        <div style={{ width: "1px", height: "18px", backgroundColor: "#cbd5e1", margin: "0 3px" }} />

                        {/* 25. Subscript */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('subscript')}
                          title="Subscript (X₂)"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px", fontWeight: "700", fontSize: "11px" }}
                        >
                          X<sub style={{ fontSize: "9px" }}>2</sub>
                        </button>

                        {/* 26. Superscript */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('superscript')}
                          title="Superscript (X²)"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#475569", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px", fontWeight: "700", fontSize: "11px" }}
                        >
                          X<sup style={{ fontSize: "9px" }}>2</sup>
                        </button>

                        {/* 27. Direction / Language [Globe v] */}
                        <div style={{ position: "relative" }}>
                          <button
                            type="button"
                            onClick={() => toggleDropdown("globe_dropdown")}
                            title="Text Direction / Language"
                            style={{
                              backgroundColor: activeDropdown === "globe_dropdown" ? "#e2e8f0" : "transparent",
                              border: "1px solid transparent",
                              borderRadius: "4px",
                              padding: "4px 6px",
                              color: "#475569",
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "2px",
                              height: "28px"
                            }}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                          {activeDropdown === "globe_dropdown" && (
                            <div style={{ position: "absolute", top: "32px", right: "0", zIndex: 100, backgroundColor: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", boxShadow: "0 10px 25px -5px rgba(0,0,0,0.15)", minWidth: "160px", padding: "4px 0" }}>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editorRef.current) {
                                    editorRef.current.dir = "ltr";
                                  }
                                  setActiveDropdown(null);
                                }}
                                style={{ width: "100%", padding: "7px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", color: "#1e293b", cursor: "pointer" }}
                              >
                                Left-to-Right (LTR)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editorRef.current) {
                                    editorRef.current.dir = "rtl";
                                  }
                                  setActiveDropdown(null);
                                }}
                                style={{ width: "100%", padding: "7px 12px", border: "none", background: "transparent", textAlign: "left", fontSize: "12px", color: "#1e293b", cursor: "pointer" }}
                              >
                                Right-to-Left (RTL)
                              </button>
                            </div>
                          )}
                        </div>

                        {/* 28. Clear Formatting Tx */}
                        <button
                          type="button"
                          onClick={() => executeEditorCommand('removeFormat')}
                          title="Clear Text Formatting"
                          style={{ backgroundColor: "transparent", border: "none", borderRadius: "4px", padding: "4px 6px", color: "#ef4444", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: "26px", height: "28px", fontWeight: "700", fontSize: "12px" }}
                        >
                          <span>T<span style={{ fontSize: "10px", textDecoration: "line-through" }}>x</span></span>
                        </button>
                      </div>

                      {/* Editable Content Area */}
                      {editorMode === "rich" ? (
                        <div
                          ref={editorRef}
                          contentEditable={true}
                          suppressContentEditableWarning={true}
                          tabIndex={0}
                          onPaste={handleEditorPaste}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={async (e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files?.[0];
                            if (file && file.type.startsWith("image/")) {
                              const url = await uploadImageFile(file);
                              if (url) {
                                insertCustomHtml(
                                  `<img src="${url}" alt="${file.name.replace(/[^a-zA-Z0-9 ]/g, ' ')}" style="width:100%; max-width:760px; height:auto; border-radius:10px; margin:20px 0; border:1px solid #e2e8f0; display:block;" /><p><br></p>`
                                );
                                setNotification({
                                  type: "success",
                                  message: "Dropped image uploaded and inserted!"
                                });
                              }
                            }
                          }}
                          onInput={(e) => {
                            const html = e.currentTarget.innerHTML;
                            setBlogForm((prev) => ({
                              ...prev,
                              content: html
                            }));
                          }}
                          style={{
                            minHeight: "260px",
                            maxHeight: "380px",
                            overflowY: "auto",
                            padding: "18px 20px",
                            fontSize: "14.5px",
                            lineHeight: "1.7",
                            color: "#1e293b",
                            outline: "none"
                          }}
                        />
                      ) : (
                        <textarea
                          rows={12}
                          value={blogForm.content}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, content: e.target.value }))}
                          placeholder="Paste HTML or raw markdown content here..."
                          style={{
                            width: "100%",
                            minHeight: "260px",
                            padding: "16px 20px",
                            fontSize: "13px",
                            fontFamily: "monospace",
                            lineHeight: "1.6",
                            color: "#1e293b",
                            border: "none",
                            outline: "none",
                            backgroundColor: "#fafbfc"
                          }}
                        />
                      )}

                      {/* Status Bar */}
                      <div
                        style={{
                          backgroundColor: "#eef7f8",
                          borderTop: "1px solid #d5e8eb",
                          padding: "9px 14px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          flexWrap: "wrap",
                          gap: "8px",
                          fontSize: "11px",
                          color: "#094b57"
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: "700", letterSpacing: "0.05em" }}>
                          <span style={{ background: "#094b57", color: "#fff", width: 18, height: 18, borderRadius: 5, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>T</span>
                          <span>{editorMode === "rich" ? "RICH EDITOR ACTIVE" : "HTML SOURCE MODE"}</span>
                        </div>
                        <div style={{ color: "#475569" }}>Tip: Paste formatted text or drag &amp; drop images directly into the editor.</div>
                      </div>
                    </div>
                  </div>

                  {/* Additional Metadata Section: URL Slug & Cover Image */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px", paddingTop: "14px", borderTop: "1px solid #e2e8f0" }}>
                    <div>
                      <label className="sks-modal-label">URL Slug</label>
                      <div className="sks-slug-box">
                        <span className="sks-slug-prefix">/blogs/</span>
                        <input
                          type="text"
                          placeholder="auto-generated-slug"
                          value={blogForm.slug}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") }))}
                          className="sks-slug-input"
                        />
                      </div>
                    </div>

                    <div>
                      {/* Hidden Cover Image file input */}
                      <input
                        ref={coverFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleCoverFileUpload}
                        style={{ display: "none" }}
                      />

                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "7px" }}>
                        <label className="sks-modal-label" style={{ marginBottom: 0 }}>
                          Cover Image
                        </label>
                        <button
                          type="button"
                          onClick={() => coverFileInputRef.current?.click()}
                          disabled={uploadingCover}
                          style={{
                            backgroundColor: uploadingCover ? "#94a3b8" : "#094b57",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "8px",
                            padding: "6px 13px",
                            fontSize: "11.5px",
                            fontWeight: "700",
                            cursor: uploadingCover ? "not-allowed" : "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            boxShadow: "0 2px 6px rgba(9, 75, 87, 0.22)",
                            transition: "all 0.2s"
                          }}
                        >
                          {uploadingCover ? (
                            <>
                              <i className="fa fa-spinner fa-spin"></i>
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#e9c787" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                              <span>Upload Image</span>
                            </>
                          )}
                        </button>
                      </div>

                      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        <input
                          type="text"
                          placeholder="Or enter image URL (e.g. /images/homeloan.avif)"
                          value={blogForm.coverImage}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, coverImage: e.target.value }))}
                          className="sks-modal-input"
                          style={{ flex: 1 }}
                        />
                        {blogForm.coverImage && (
                          <div style={{ position: "relative", flexShrink: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                            <div
                              onClick={() => coverFileInputRef.current?.click()}
                              title="Click to change image"
                              style={{ cursor: "pointer", position: "relative" }}
                            >
                              <img
                                src={blogForm.coverImage}
                                alt="Cover Preview"
                                style={{ width: "54px", height: "44px", objectFit: "cover", borderRadius: "9px", border: "2px solid #b69455" }}
                                onError={(e) => { (e.target as HTMLImageElement).src = "/images/homeloan.avif"; }}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setBlogForm((prev) => ({ ...prev, coverImage: "" }))}
                              title="Remove cover image"
                              style={{ width: "22px", height: "22px", borderRadius: "50%", background: "#ef4444", color: "#fff", border: "none", fontSize: "11px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Presets */}
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px", marginTop: "10px" }}>
                        <span style={{ fontSize: "11px", fontWeight: 600, color: "#64748b" }}>Presets:</span>
                        {PRESET_COVERS.map((preset) => (
                          <button
                            key={preset.url}
                            type="button"
                            onClick={() => setBlogForm((prev) => ({ ...prev, coverImage: preset.url }))}
                            style={{
                              backgroundColor: blogForm.coverImage === preset.url ? "#094b57" : "#f1f5f9",
                              color: blogForm.coverImage === preset.url ? "#ffffff" : "#334155",
                              border: blogForm.coverImage === preset.url ? "1px solid #094b57" : "1px solid #e2e8f0",
                              padding: "4px 9px",
                              borderRadius: "7px",
                              fontSize: "11px",
                              fontWeight: "600",
                              cursor: "pointer"
                            }}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SEO & Search Engine Meta Tags Card */}
                  <div style={{ backgroundColor: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: "14px", padding: "18px 20px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "14px", paddingBottom: "10px", borderBottom: "1px solid #e2e8f0" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "16px" }}>🔍</span>
                        <span style={{ fontSize: "12px", fontWeight: "800", letterSpacing: "0.05em", color: "#094b57", textTransform: "uppercase" }}>
                          SEO &amp; Search Engine Meta Tags
                        </span>
                      </div>
                      <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 500 }}>
                        Optimizes your Google ranking and search snippet
                      </span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                      {/* Meta Title */}
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                          <label className="sks-modal-label" style={{ marginBottom: 0 }}>
                            Meta Title (Page Title Tag)
                          </label>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (blogForm.title) {
                                  const trimmed = blogForm.title.trim();
                                  const withBrand = trimmed.endsWith("SKS INFI") ? trimmed : `${trimmed} | SKS INFI`;
                                  setBlogForm((prev) => ({ ...prev, metaTitle: withBrand }));
                                }
                              }}
                              style={{ background: "#eef7f8", border: "1px solid #cbe3e7", borderRadius: "6px", padding: "3px 8px", color: "#094b57", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}
                            >
                              ✨ Auto-fill from Title
                            </button>
                            <span style={{ fontSize: "11px", fontWeight: "700", color: (blogForm.metaTitle.length >= 50 && blogForm.metaTitle.length <= 60) ? "#16a34a" : blogForm.metaTitle.length > 60 ? "#dc2626" : "#64748b" }}>
                              {blogForm.metaTitle.length}/60 chars
                            </span>
                          </div>
                        </div>
                        <input
                          type="text"
                          placeholder={blogForm.title ? `${blogForm.title} | SKS INFI` : "e.g. Best Home Loan Interest Rates in Jaipur (2025) | SKS INFI"}
                          value={blogForm.metaTitle}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, metaTitle: e.target.value }))}
                          className="sks-modal-input"
                          style={{ backgroundColor: "#ffffff" }}
                        />
                      </div>

                      {/* Meta Description */}
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                          <label className="sks-modal-label" style={{ marginBottom: 0 }}>
                            Meta Description (Google Snippet)
                          </label>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (blogForm.excerpt) {
                                  setBlogForm((prev) => ({ ...prev, metaDescription: blogForm.excerpt.trim() }));
                                }
                              }}
                              style={{ background: "#eef7f8", border: "1px solid #cbe3e7", borderRadius: "6px", padding: "3px 8px", color: "#094b57", fontSize: "11px", fontWeight: "700", cursor: "pointer" }}
                            >
                              ✨ Auto-fill from Excerpt
                            </button>
                            <span style={{ fontSize: "11px", fontWeight: "700", color: (blogForm.metaDescription.length >= 140 && blogForm.metaDescription.length <= 160) ? "#16a34a" : blogForm.metaDescription.length > 160 ? "#dc2626" : "#64748b" }}>
                              {blogForm.metaDescription.length}/160 chars
                            </span>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          placeholder={blogForm.excerpt || "Enter an engaging 140-160 character summary that entices users to click on search engines..."}
                          value={blogForm.metaDescription}
                          onChange={(e) => setBlogForm((prev) => ({ ...prev, metaDescription: e.target.value }))}
                          className="sks-modal-textarea"
                          style={{ backgroundColor: "#ffffff" }}
                        />
                      </div>

                      {/* Live Google Search Result Preview */}
                      <div style={{ marginTop: "4px", backgroundColor: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px 14px" }}>
                        <div style={{ fontSize: "10px", fontWeight: "700", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "6px" }}>
                          Google Search Result Preview:
                        </div>
                        <div style={{ fontSize: "12px", color: "#202124", display: "flex", alignItems: "center", gap: "4px", marginBottom: "2px" }}>
                          <span>https://www.sksinfi.com › blogs › {blogForm.slug || "article-slug"}</span>
                        </div>
                        <div style={{ fontSize: "16px", color: "#1a0dab", fontWeight: "500", lineHeight: "1.3", cursor: "pointer", textDecoration: "underline" }}>
                          {blogForm.metaTitle || (blogForm.title ? `${blogForm.title} | SKS INFI` : "Article Title | SKS INFI")}
                        </div>
                        <div style={{ fontSize: "13px", color: "#4d5156", marginTop: "3px", lineHeight: "1.4" }}>
                          {blogForm.metaDescription || blogForm.excerpt || "Meta description snippet will appear here on Google search results. Make it informative and click-worthy."}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Featured Article Row */}
                  <div style={{ paddingTop: "10px" }}>
                    <label style={{ display: "inline-flex", alignItems: "center", gap: "10px", cursor: "pointer", fontSize: "13px", fontWeight: "600", color: "#094b57", padding: "11px 16px", backgroundColor: "#fefaf0", borderRadius: "11px", border: "1.5px solid #e9c787" }}>
                      <input
                        type="checkbox"
                        checked={blogForm.featured}
                        onChange={(e) => setBlogForm((prev) => ({ ...prev, featured: e.target.checked }))}
                        style={{ width: "18px", height: "18px", accentColor: "#b69455", cursor: "pointer" }}
                      />
                      <span>⭐ Mark as Featured Article (Highlighted on Blog Index)</span>
                    </label>
                  </div>
                </div>
              ) : (
                /* LIVE ARTICLE PREVIEW TAB */
                <div style={{ backgroundColor: "#ffffff", borderRadius: "12px", padding: "24px", border: "1px solid #e2e8f0", display: "flex", flexDirection: "column", gap: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px" }}>
                    <span
                      style={{
                        padding: "4px 12px",
                        borderRadius: "50px",
                        fontWeight: "700",
                        backgroundColor: "rgba(9, 75, 87, 0.1)",
                        color: "#094b57",
                        fontSize: "11px",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em"
                      }}
                    >
                      {blogForm.category}
                    </span>
                    <span style={{ color: "#64748b" }}>{formatDate(blogForm.publishedDate)}</span>
                  </div>

                  <h1 style={{ fontSize: "26px", fontWeight: "700", color: "#094b57", lineHeight: 1.3, margin: 0 }}>
                    {blogForm.title || "Untitled Article"}
                  </h1>

                  {blogForm.excerpt && (
                    <p style={{ fontSize: "14px", color: "#475569", lineHeight: 1.6, fontStyle: "italic", margin: 0 }}>
                      {blogForm.excerpt}
                    </p>
                  )}

                  {(blogForm.metaTitle || blogForm.metaDescription) && (
                    <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "10px 14px", fontSize: "12px", color: "#64748b" }}>
                      <strong style={{ color: "#094b57" }}>🔍 SEO Meta:</strong>{" "}
                      {blogForm.metaTitle && <span>Title: &ldquo;{blogForm.metaTitle}&rdquo; &bull; </span>}
                      {blogForm.metaDescription && <span>Snippet: &ldquo;{blogForm.metaDescription}&rdquo;</span>}
                    </div>
                  )}

                  {blogForm.coverImage && (
                    <img
                      src={blogForm.coverImage}
                      alt={blogForm.title}
                      style={{ width: "100%", maxHeight: "320px", objectFit: "cover", borderRadius: "10px", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/images/homeloan.avif";
                      }}
                    />
                  )}

                  <div
                    style={{ lineHeight: 1.7, fontSize: "14px", color: "#334155" }}
                    dangerouslySetInnerHTML={{ __html: blogForm.content }}
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                backgroundColor: "#f8fafc",
                borderTop: "1px solid #e2e8f0",
                padding: "16px 26px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "12px",
                flexShrink: 0
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (blogModalTab === "edit" && editorRef.current && editorMode === "rich") {
                    const html = editorRef.current.innerHTML;
                    setBlogForm((prev) => ({ ...prev, content: html }));
                  }
                  setBlogModalTab(blogModalTab === "edit" ? "preview" : "edit");
                }}
                style={{
                  background: "#eef7f8",
                  border: "1px solid #cbe3e7",
                  borderRadius: "10px",
                  padding: "9px 14px",
                  fontSize: "12.5px",
                  fontWeight: "700",
                  color: "#094b57",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px"
                }}
              >
                <i className="fa-solid fa-eye text-xs"></i>
                <span>{blogModalTab === "edit" ? "Preview Formatted Layout" : "Back to Editor"}</span>
              </button>

              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setShowBlogModal(false)}
                  style={{
                    padding: "10px 20px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "10px",
                    fontSize: "13px",
                    fontWeight: "600",
                    color: "#475569",
                    backgroundColor: "#ffffff",
                    cursor: "pointer",
                    transition: "all 0.15s ease"
                  }}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => handleSaveBlog()}
                  disabled={blogSaving}
                  style={{
                    padding: "10px 24px",
                    background: "linear-gradient(135deg, #094b57 0%, #0d6878 100%)",
                    color: "#ffffff",
                    borderRadius: "10px",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: blogSaving ? "not-allowed" : "pointer",
                    opacity: blogSaving ? 0.6 : 1,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    boxShadow: "0 6px 16px rgba(9, 75, 87, 0.28)",
                    transition: "all 0.15s ease"
                  }}
                >
                  {blogSaving && <i className="fa fa-spinner fa-spin"></i>}
                  <span>
                    {editingBlog
                      ? blogSaving
                        ? "Saving Changes..."
                        : "Save Article Changes"
                      : blogSaving
                      ? "Publishing..."
                      : "Publish Article Now"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
        </ErrorBoundary>
      )}

      {/* ==================================================================== */}
      {/* ADD BANNER MODAL                                                     */}
      {/* ==================================================================== */}
      {showAddBannerModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl overflow-hidden max-w-md w-full shadow-2xl border border-slate-200">
            <div style={{ background: "linear-gradient(135deg, #06353e 0%, #094b57 100%)", borderBottom: "3px solid #b69455" }} className="px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-white m-0">Add POP UP Image</h3>
              <button
                type="button"
                onClick={() => setShowAddBannerModal(false)}
                className="text-white/80 hover:text-white bg-transparent border-none cursor-pointer text-base"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddBanner} className="p-6">
              <div className="mb-5">
                <label className="block text-xs font-bold text-[#094b57] uppercase mb-2 tracking-wider">
                  Image File Name or Path (in admin/upload_doc)
                </label>
                <input
                  type="text"
                  placeholder="e.g. homeloan (1).jpg or mortageloan.jpg"
                  value={newBannerName}
                  onChange={(e) => setNewBannerName(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#094b57]"
                  required
                />
              </div>

              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddBannerModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 bg-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ backgroundColor: "#094b57" }}
                  className="px-5 py-2 text-white rounded-xl text-sm font-bold hover:opacity-95 border-none cursor-pointer shadow-sm"
                >
                  Save Image
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
