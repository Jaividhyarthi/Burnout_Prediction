import React from "react";
import { useNavigate } from "react-router-dom";
import { Flame, ClipboardCheck, Calendar, Swords, User } from "lucide-react";

const tabs = [
  { id: "home", label: "Home", icon: Flame, path: "/dashboard" },
  { id: "checkin", label: "Check-in", icon: ClipboardCheck, path: "/checkin" },
  { id: "schedule", label: "Plan", icon: Calendar, path: "/schedule" },
  { id: "boss", label: "Boss", icon: Swords, path: "/boss-room" },
  { id: "profile", label: "Profile", icon: User, path: "/profile" },
];

export default function BottomNav({ active }) {
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 backdrop-blur-xl bg-forest/90 border-t border-lime/10" data-testid="bottom-nav">
      <div className="max-w-md mx-auto flex">
        {tabs.map((tab) => {
          const isActive = active === tab.id;
          return (
            <button
              key={tab.id}
              data-testid={`nav-${tab.id}`}
              onClick={() => navigate(tab.path)}
              className={`flex-1 flex flex-col items-center py-3 gap-1 transition-colors ${isActive ? "text-lime" : "text-white/25 hover:text-white/40"}`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
