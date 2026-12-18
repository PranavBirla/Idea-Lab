import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Inbox,
  CalendarClock,
  CalendarDays,
  MessageSquare,
  Bell,
  Heart,
  Star,
  ShieldCheck,
  LifeBuoy,
  Settings,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/listings', label: 'My Listings', icon: Package },
  { to: '/dashboard/listings/new', label: 'Lend an Item', icon: PlusCircle },
  { to: '/dashboard/incoming', label: 'Incoming Requests', icon: Inbox },
  { to: '/dashboard/bookings', label: 'My Borrowings', icon: CalendarClock },
  { to: '/dashboard/active', label: 'Active Rentals', icon: CheckCircle2 },
  { to: '/dashboard/calendar', label: 'Availability Calendar', icon: CalendarDays },
  { to: '/dashboard/messages', label: 'Messages', icon: MessageSquare },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/saved', label: 'Saved Items', icon: Heart },
  { to: '/dashboard/reviews', label: 'Reviews', icon: Star },
  { to: '/dashboard/verification', label: 'Verification Centre', icon: ShieldCheck },
  { to: '/dashboard/support', label: 'Support & Disputes', icon: LifeBuoy },
  { to: '/dashboard/settings', label: 'Profile Settings', icon: Settings },
];

export function DashboardLayout() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F2421]">
      <header className="border-b border-[#E4DFD7] bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525B56] hover:text-[#1F2421]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Marketplace
            </Link>
            <span className="text-[#D8D1C5]">|</span>
            <span className="text-sm font-semibold">Member Workspace</span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-[#525B56]">
              {user?.fullName} ({user?.profile?.city || 'Bhopal'})
            </span>
            {['ADMIN', 'MODERATOR', 'SUPPORT_AGENT'].includes(user?.role) && (
              <Link
                to="/admin"
                className="rounded-md bg-[#FBF0EC] px-2.5 py-1 font-medium text-[#9E4327] border border-[#F0D1C6]"
              >
                Admin Console
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 rounded-xl border border-[#E4DFD7] bg-white p-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#E9F2EE] text-[#225447]'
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
          {!user?.verification?.emailVerified && (
            <div className="mb-5 rounded-xl border border-[#F3DFBC] bg-[#FDF4E7] px-4 py-3 text-sm text-[#7B4B0D] flex flex-wrap items-center justify-between gap-2">
              <span>
                Verify your email address to publish listings or send borrow requests.
              </span>
              <Link
                to="/dashboard/verification"
                className="font-semibold underline hover:no-underline"
              >
                Open Verification Centre
              </Link>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

