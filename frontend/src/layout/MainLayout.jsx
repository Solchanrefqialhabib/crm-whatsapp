import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Upload,
  MessageSquareText,
  Send,
  Megaphone,
  HandCoins,
  Smartphone,
  History,
  UserCog,
  Activity,
  CalendarClock,
  ShieldBan,
  Menu,
  LogOut,
  RefreshCcw,
} from "lucide-react";

const menuItems = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Nasabah", path: "/nasabah", icon: Users },
  { label: "Upload Excel", path: "/upload-excel", icon: Upload },
  { label: "Template Pesan", path: "/templates", icon: MessageSquareText },
  { label: "Kirim Pesan", path: "/kirim-pesan", icon: Send },
  { label: "Blast Pesan", path: "/blast-pesan", icon: Megaphone },
  { label: "Scheduler", path: "/scheduler", icon: CalendarClock },
  { label: "Janji Bayar", path: "/janji-bayar", icon: HandCoins },
  { label: "DNC / Opt-out", path: "/dnc", icon: ShieldBan },
  { label: "WhatsApp Engine", path: "/whatsapp-engine", adminOnly: true, icon: Smartphone },
  { label: "Log Pengiriman", path: "/log-pengiriman", icon: History },
  { label: "Manajemen User", path: "/users", adminOnly: true, icon: UserCog },
  { label: "Monitoring", path: "/monitoring", adminOnly: true, icon: Activity },
];

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "{}");
  } catch {
    return {};
  }
}

export default function MainLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = useMemo(() => getStoredUser(), []);

  const visibleMenus = useMemo(
    () => menuItems.filter((item) => !item.adminOnly || user.role === "admin"),
    [user.role]
  );

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  const isMenuActive = (path) => {
    if (path === "/dashboard") return location.pathname === "/dashboard";
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <div className="min-h-screen text-slate-900">

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/20 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex min-h-screen">

        {/* SIDEBAR */}

        <aside
          className={`
            fixed inset-y-0 left-0 z-50
            w-[270px] flex flex-col
            sidebar-surface
            transition-transform duration-300
            ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
            md:translate-x-0
          `}
        >
          {/* BRAND */}

          <div className="sidebar-brand px-5 py-5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--brand)] flex items-center justify-center text-white shadow-sm">
              <MessageSquareText size={20} strokeWidth={2.2} />
            </div>

            <div>
              <h1 className="text-sm font-semibold tracking-wide">
                CRM WhatsApp
              </h1>
              <p className="text-xs text-[var(--sidebar-muted)]">
                Collection System
              </p>
            </div>
          </div>

          {/* MENU */}

          <nav className="sidebar-nav flex-1 px-3 py-4 space-y-1.5">

            {visibleMenus.map((item) => {

              const isActive = isMenuActive(item.path);
              const Icon = item.icon;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`sidebar-link ${isActive ? "active" : ""}`}
                >

                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-[var(--brand)] rounded-full"/>
                  )}

                  <span className="sidebar-icon-box">
                    <Icon size={16} strokeWidth={2} />
                  </span>

                  <span className="truncate">{item.label}</span>

                </Link>
              );

            })}

          </nav>

          {/* FOOTER */}

          <div className="sidebar-footer p-4">
            <button onClick={handleLogout} className="sidebar-logout">
              <LogOut size={16} />
              Logout
            </button>
          </div>

        </aside>

        {/* CONTENT AREA */}

        <div className="flex min-w-0 flex-1 flex-col md:pl-[270px]">

          {/* HEADER */}

          <header className="app-header sticky top-0 z-30 flex items-center justify-between px-5 py-4">

            <div className="flex items-center gap-3">

              <button
                onClick={() => setSidebarOpen(true)}
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 md:hidden"
              >
                <Menu size={18}/>
              </button>

              <div>
                <h2 className="text-base font-semibold md:text-lg">
                  WhatsApp Collection CRM
                </h2>

                <p className="text-xs text-slate-500 md:text-sm">
                  Kelola nasabah dan operasional WhatsApp blast
                </p>
              </div>

            </div>

            {/* HEADER ACTIONS */}

            <div className="flex items-center gap-3">

              <button
                onClick={() => window.location.reload()}
                className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center bg-white hover:bg-slate-50 transition"
              >
                <RefreshCcw size={16}/>
              </button>

              <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-semibold text-slate-700">
                {user.username?.[0]?.toUpperCase() || "A"}
              </div>

              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold">
                  {user.username || "Admin"}
                </p>

                <p className="text-xs text-slate-500 capitalize">
                  {user.role || "staff"}
                </p>
              </div>

            </div>

          </header>

          {/* PAGE CONTENT */}

          <main className="flex-1 p-4 md:p-6">
            {children}
          </main>

        </div>

      </div>
    </div>
  );
}