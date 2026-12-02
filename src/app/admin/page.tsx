import React from "react";
import type { Metadata } from "next";
import AdminLogin from "@/components/AdminLogin";
import AdminDashboardClient from "./AdminDashboardClient";
import { getServerAdminSession, isAdminAuthConfigured } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Panel | SKS INFI",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const session = await getServerAdminSession();

  if (!session) {
    return <AdminLogin isConfigured={isAdminAuthConfigured()} />;
  }

  return <AdminDashboardClient adminUsername={session.username} />;
}
