"use client";
import React from 'react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const menuItems = ["Dashboard", "Tasks", "Journals", "Telemetry", "Settings"];

  return (
    <aside className="w-full h-screen bg-brutalSage border-r-brutal border-black p-6 flex flex-col justify-between" id="sidebar-panel">
      <div className="space-y-8">
        
        {/* Brand Header Flag */}
        <div className="bg-white border-brutal border-black p-3 shadow-brutalFlat flex items-center gap-2" id="sidebar-brand">
          <span className="font-mono font-black text-xl tracking-tighter">&lt;/&gt; GRAVITY</span>
        </div>

        {/* Dynamic Navigation Menu */}
        <nav className="flex flex-col gap-3" id="sidebar-navigation">
          {menuItems.map((item) => (
            <button
              key={item}
              id={`sidebar-tab-${item.toLowerCase()}`}
              onClick={() => setActiveTab(item)} // Change state view on click!
              className={`w-full font-mono text-left font-bold py-3 px-4 border-brutal border-black transition-all select-none
                ${activeTab === item 
                  ? 'bg-black text-white shadow-none translate-x-[2px] translate-y-[2px]' 
                  : 'bg-white text-black shadow-brutalFlat hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-brutalHover'
                }`}
            >
              {item}
            </button>
          ))}
        </nav>
      </div>

      <button id="logout-btn" className="bg-white text-black font-mono font-bold p-3 border-brutal border-black shadow-brutalFlat hover:bg-red-200 transition-all text-center">
        Log out
      </button>
    </aside>
  );
}