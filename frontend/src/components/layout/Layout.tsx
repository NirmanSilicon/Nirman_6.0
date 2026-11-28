import { useState, type ReactNode } from "react";
import type { PageKey } from "../../types";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export function Layout({
  page,
  pending,
  search,
  onSearch,
  onNavigate,
  children,
}: {
  page: PageKey;
  pending: number;
  search: string;
  onSearch: (value: string) => void;
  onNavigate: (page: PageKey) => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="app">
      <Sidebar
        page={page}
        pending={pending}
        onNavigate={onNavigate}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />
      <main className="main">
        <Header
          page={page}
          pending={pending}
          search={search}
          onSearch={onSearch}
          onMenu={() => setMobileOpen(true)}
          onNotifications={() => onNavigate("Approval Center")}
        />
        <div className="content">{children}</div>
      </main>
    </div>
  );
}
