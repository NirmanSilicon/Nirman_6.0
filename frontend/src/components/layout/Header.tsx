import { Bell, ChevronRight, Menu, Search } from "lucide-react";
import type { PageKey } from "../../types";

export function Header({
  page,
  pending,
  search,
  onSearch,
  onMenu,
  onNotifications,
}: {
  page: PageKey;
  pending: number;
  search: string;
  onSearch: (value: string) => void;
  onMenu: () => void;
  onNotifications: () => void;
}) {
  return (
    <header className="topbar">
      <button
        className="iconbtn mobile-menu"
        onClick={onMenu}
        aria-label="Open navigation"
      >
        <Menu />
      </button>
      <div className="crumb">
        Workspace <ChevronRight size={14} />
        <b>{page}</b>
      </div>
      <div className="top-actions">
        <div className="search">
          <Search size={16} />
          <input
            placeholder="Search anything..."
            value={search}
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
        <button
          className="iconbtn"
          onClick={onNotifications}
          title="Open approvals"
        >
          <Bell size={17} />
          {pending > 0 && <i />}
        </button>
        <span className="divider" />
        <div className="status-pill">
          <span className="live-dot" />
          Secure
        </div>
      </div>
    </header>
  );
}
