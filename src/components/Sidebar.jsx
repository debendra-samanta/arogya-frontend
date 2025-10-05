import { NavLink } from 'react-router-dom'

function Sidebar({ isOpen, onClose }) {
  const linkBase = 'flex items-center gap-3 rounded px-3 py-2 text-sm font-medium transition'
  const iconCls = 'h-4 w-4'
  return (
    <>
      {/* overlay for small screens */}
      <div
        className={`fixed inset-0 z-30 bg-black/30 transition-opacity lg:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      <aside
        className={`fixed z-40 h-full w-64 bg-white shadow-lg transition-transform duration-200 ease-in-out lg:static lg:z-auto lg:translate-x-0 lg:w-64 lg:shadow-none border border-gray-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        

        <nav className="space-y-1 p-3">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${linkBase} ${isActive ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`
            }
            onClick={onClose}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={iconCls}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955a1.125 1.125 0 011.591 0L21.75 12M4.5 9.75v9.75A2.25 2.25 0 006.75 21h10.5A2.25 2.25 0 0019.5 19.5V9.75" />
            </svg>
            Home
          </NavLink>
          <NavLink
            to="/sales"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`
            }
            onClick={onClose}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={iconCls}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-1.5M21 3v1.5M21 21v-1.5M7.5 4.5h9a3 3 0 013 3v9a3 3 0 01-3 3h-9a3 3 0 01-3-3v-9a3 3 0 013-3zm3 9l1.5 1.5L15 10.5" />
            </svg>
            Stocks
            
          </NavLink>
          <NavLink
            to="/bills"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`
            }
            onClick={onClose}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={iconCls}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Bills
          </NavLink>
          <NavLink
            to="/oldbills"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? 'bg-indigo-600 text-white' : 'text-gray-700 hover:bg-gray-100'}`
            }
            onClick={onClose}
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={iconCls}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Old Bills
          </NavLink>
        </nav>

        
      </aside>
    </>
  )
}

export default Sidebar

