import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Shield, LayoutDashboard, Calendar, Swords, BookOpen, BarChart3, Zap, LogOut, AlertTriangle, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import LogoutModal from "@/components/LogoutModal";

const navItems = [
  { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard, path: "/dashboard" },
  { id: "schedule", label: "SCHEDULE PLANNER", icon: Calendar, path: "/schedule" },
  { id: "boss", label: "BOSS BATTLE", icon: Swords, path: "/boss-room" },
  { id: "diary", label: "MY DIARY", icon: BookOpen, path: "/diary" },
  { id: "analytics", label: "ANALYTICS", icon: BarChart3, path: "/weekly-trend" },
  { id: "integrations", label: "INTEGRATIONS", icon: Zap, path: "/integrations" },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [showLogout, setShowLogout] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    setShowLogout(false);
    logout();
    navigate("/login");
  };

  const handleNav = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="p-5 pb-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 border border-acid flex items-center justify-center flex-shrink-0">
            <Shield className="w-3.5 h-3.5 text-acid" />
          </div>
          <span className="font-display text-[11px] text-white tracking-[2px]">BURNOUT GUARDIAN</span>
        </div>
        <button onClick={() => setMobileOpen(false)} className="lg:hidden text-mute hover:text-white" data-testid="sidebar-close">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* User */}
      <div className="px-5 pb-5 border-b border-bdr">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-surface border border-bdr overflow-hidden flex-shrink-0">
            <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face" alt="" className="w-full h-full object-cover grayscale contrast-125" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-[13px] text-white truncate">{(user?.display_name || "USER").toUpperCase()}</p>
            <p className="font-mono text-[10px] text-acid tracking-wider">FOCUSED GUARDIAN</p>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-[10px] mb-1">
            <span className="text-mute">XP PROGRESS</span>
            <span className="text-mute">1,240 / 2,000</span>
          </div>
          <div className="w-full h-1 bg-bdr"><div className="h-full bg-acid" style={{ width: "62%" }} /></div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-0.5">
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          return (
            <button key={item.id} onClick={() => handleNav(item.path)}
              className={`w-full h-[42px] flex items-center gap-3 px-4 text-left transition-all ${
                isActive ? "bg-elevated border-l-[3px] border-acid text-white" : "text-mute hover:text-white hover:bg-surface border-l-[3px] border-transparent"
              }`}
              data-testid={`nav-${item.id}`}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              <span className="font-mono text-[11px] tracking-wider">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="p-5 border-t border-bdr space-y-3">
        <div className="flex items-center gap-2 px-2 py-1.5 border border-signal/30 text-signal">
          <AlertTriangle className="w-3 h-3" />
          <span className="font-mono text-[10px] tracking-wider">HIGH RISK TODAY</span>
        </div>
        <button onClick={() => setShowLogout(true)} className="flex items-center gap-2 text-mute hover:text-white transition-colors px-2" data-testid="logout-btn">
          <LogOut className="w-3.5 h-3.5" />
          <span className="font-mono text-[11px]">LOG OUT</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-3 left-3 z-[60] w-10 h-10 bg-surface border border-bdr flex items-center justify-center text-acid"
        data-testid="mobile-menu-btn"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-[70] bg-base/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
      )}

      {/* Sidebar — desktop fixed, mobile slide-in */}
      <aside className={`fixed left-0 top-0 bottom-0 w-[260px] bg-base border-r border-bdr flex flex-col z-[70] transition-transform duration-300 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      }`} data-testid="sidebar">
        {sidebarContent}
      </aside>

      {/* Logout Modal */}
      <LogoutModal isOpen={showLogout} onClose={() => setShowLogout(false)} onLogout={handleLogout} />
    </>
  );
}
