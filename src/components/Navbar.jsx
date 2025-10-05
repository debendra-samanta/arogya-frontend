import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import "./style.css";

function Navbar({ onToggleSidebar }) {
  const { logout } = useAuth();
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);

  return (
    <header className="w-full border-b bg-white">
      <div className="flex items-center justify-between gap-3 px-3 py-2 sm:px-4">

        {/* Left: Sidebar Toggle */}
        <div className="flex items-center gap-3">
          <button
            aria-label="Toggle sidebar"
            onClick={onToggleSidebar}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-white text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 lg:h-10 lg:w-10 border-gray-300"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
              <path fillRule="evenodd" d="M3.75 5.25a.75.75 0 01.75-.75h15a.75.75 0 010 1.5h-15a.75.75 0 01-.75-.75zm0 6a.75.75 0 01.75-.75h15a.75.75 0 010 1.5h-15a.75.75 0 01-.75-.75zm0 6a.75.75 0 01.75-.75h15a.75.75 0 010 1.5h-15a.75.75 0 01-.75-.75z" clipRule="evenodd" />
            </svg>
          </button>
          <h1 className="text-base font-semibold text-gray-800 sm:text-lg audiowide-regular">Dashboard</h1>
        </div>

        {/* Right: Logout Button */}
        <div className="relative">
          <button
            onClick={() => setShowLogoutPopup(true)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200"
            aria-label="Logout"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>

          {showLogoutPopup && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg p-4 z-50">
              <p className="text-sm text-gray-700 mb-4">Are you sure you want to logout?</p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowLogoutPopup(false)}
                  className="px-3 py-1 text-gray-700 rounded hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  onClick={logout}
                  className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
