import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  BarChart3,
  Users,
  PackageCheck,
  Tags,
  CalendarRange,
  ShieldAlert,
  Scale,
  LifeBuoy,
  Sliders,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: BarChart3, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/listings', label: 'Listings Moderation', icon: PackageCheck },
  { to: '/admin/categories', label: 'Categories & Pricing', icon: Tags },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarRange },
  { to: '/admin/verifications', label: 'Verifications', icon: ShieldAlert },
  { to: '/admin/disputes', label: 'Disputes', icon: Scale },
  { to: '/admin/support', label: 'Support & Reports', icon: LifeBuoy },
  { to: '/admin/settings', label: 'Settings & Audit Logs', icon: Sliders },
];

export function AdminLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F2421]">
      <header className="border-b border-[#E4DFD7] bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525B56] hover:text-[#1F2421]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              User Dashboard
            </Link>
            <span className="text-[#D8D1C5]">|</span>
            <span className="text-sm font-semibold text-[#9E4327]">
              Saajha Operations Console
            </span>
          </div>
          <span className="text-xs rounded-md bg-[#F3EFE8] px-2.5 py-1 font-medium">
            Role: {user?.role}
          </span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 rounded-xl border border-[#E4DFD7] bg-white p-2">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#FBF0EC] text-[#9E4327]'
                        : 'text-[#525B56] hover:bg-[#FAF8F5] hover:text-[#1F2421]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <main className="lg:col-span-9 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

