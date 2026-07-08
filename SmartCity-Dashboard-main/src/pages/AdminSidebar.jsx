import React, { useState } from 'react';
import AdminDashboard from './AdminDashboard';
import { LayoutDashboard, Car, ShieldAlert, Bell, Megaphone, Menu } from 'lucide-react';

const AdminSidebar = () => {
  const [isOpen, setIsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState("Overview");

  const toggleSidebar = () => setIsOpen(!isOpen);

  const menuItems = [
    { name: "Overview", label: "Overview Dashboard", icon: <LayoutDashboard size={18} /> },
    { name: "Traffic", label: "Traffic Analytics", icon: <Car size={18} /> },
    { name: "Services", label: "Public Services", icon: <Megaphone size={18} /> },
    { name: "Alerts", label: "Emergency Alerts", icon: <ShieldAlert size={18} /> },
    { name: "Announcements", label: "City Announcements", icon: <Bell size={18} /> }
  ];

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      {/* Sidebar Navigation */}
      <div className={`bg-slate-900 text-white flex flex-col transition-all duration-300 shrink-0 shadow-xl ${isOpen ? 'w-64' : 'w-20'}`}>
        
        {/* Sidebar Header */}
        <div className="p-4 flex items-center justify-between border-b border-slate-800">
          <h1 className={`text-xl font-extrabold tracking-tight text-indigo-400 transition-all ${isOpen ? 'opacity-100 block' : 'opacity-0 hidden'}`}>
            AdminCenter
          </h1>
          <button 
            onClick={toggleSidebar} 
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <Menu size={20} />
          </button>
        </div>

        {/* Sidebar Menu Items */}
        <nav className="flex-1 py-6 px-3">
          <ul className="space-y-1.5">
            {menuItems.map((item) => (
              <li key={item.name}>
                <button
                  onClick={() => setActiveTab(item.name)}
                  className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                    activeTab === item.name 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <div className="shrink-0">{item.icon}</div>
                  <span className={`transition-all duration-300 ${isOpen ? 'opacity-100 block' : 'opacity-0 hidden'}`}>
                    {item.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <AdminDashboard activeTab={activeTab} />
      </div>
    </div>
  );
};

export default AdminSidebar;