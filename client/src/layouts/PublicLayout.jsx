import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Menu,
  PlusCircle,
  Shield,
  User as UserIcon,
  X,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Button } from '../components/ui/Button';

export function PublicLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const { data: notifData } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => {
      const { data } = await api.get('/notifications?limit=1&unreadOnly=true');
      return data?.data;
    },
    enabled: Boolean(user),
    refetchInterval: 30000,
  });

  const unreadCount = notifData?.unreadCount || 0;
  const isStaff = user && ['ADMIN', 'MODERATOR', 'SUPPORT_AGENT'].includes(user.role);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1F2421]">
      <header className="sticky top-0 z-40 border-b border-[#E4DFD7] bg-[#FAF8F5]/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2F6F5E] text-white font-semibold text-sm">
                S
              </div>
              <div className="leading-none">
                <span className="text-lg font-bold tracking-tight text-[#1F2421]">
                  Saajha
                </span>
                <span className="hidden sm:inline-block ml-2 text-xs text-[#6B736E] font-medium">
                  Bhopal
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#525B56]">
              <NavLink
                to="/discover"
                className={({ isActive }) =>
                  isActive ? 'text-[#1F2421] font-semibold' : 'hover:text-[#1F2421]'
                }
              >
                Browse Items
              </NavLink>
              <NavLink
                to="/how-it-works"
                className={({ isActive }) =>
                  isActive ? 'text-[#1F2421] font-semibold' : 'hover:text-[#1F2421]'
                }
              >
                How It Works
              </NavLink>
              <NavLink
                to="/trust-and-safety"
                className={({ isActive }) =>
                  isActive ? 'text-[#1F2421] font-semibold' : 'hover:text-[#1F2421]'
                }
              >
                Trust &amp; Safety
              </NavLink>
              <NavLink
                to="/support"
                className={({ isActive }) =>
                  isActive ? 'text-[#1F2421] font-semibold' : 'hover:text-[#1F2421]'
                }
              >
                Support
              </NavLink>
            </nav>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <Link to="/dashboard/listings/new">
                  <Button variant="secondary" size="sm">
                    <PlusCircle className="h-4 w-4 text-[#2F6F5E]" />
                    Lend an Item
                  </Button>
                </Link>
                <Link
                  to="/dashboard/notifications"
                  className="relative rounded-lg p-2 text-[#525B56] hover:bg-[#F3EFE8] hover:text-[#1F2421]"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C45D3E] px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
                {isStaff && (
                  <Link to="/admin">
                    <Button variant="ghost" size="sm">
                      <Shield className="h-4 w-4 text-[#C45D3E]" />
                      Admin
                    </Button>
                  </Link>
                )}
                <Link to="/dashboard">
                  <Button variant="primary" size="sm">
                    <LayoutDashboard className="h-4 w-4" />
                    Dashboard
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg p-2 text-[#6B736E] hover:bg-[#F3EFE8] hover:text-[#1F2421]"
                  title="Log out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">
                    Join Bhopal Community
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden rounded-lg p-2 text-[#1F2421] hover:bg-[#F3EFE8]"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#E4DFD7] bg-white px-4 py-4 space-y-3 text-sm">
            <Link
              to="/discover"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 font-medium"
            >
              Browse Items
            </Link>
            <Link
              to="/how-it-works"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 font-medium"
            >
              How It Works
            </Link>
            <Link
              to="/trust-and-safety"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 font-medium"
            >
              Trust &amp; Safety
            </Link>
            <Link
              to="/support"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 font-medium"
            >
              Support
            </Link>
            <div className="pt-3 border-t border-[#E4DFD7] flex flex-col gap-2">
              {user ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full" size="sm">
                      <UserIcon className="h-4 w-4" />
                      Dashboard
                    </Button>
                  </Link>
                  {isStaff && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)}>
                      <Button variant="secondary" className="w-full" size="sm">
                        Admin Console
                      </Button>
                    </Link>
                  )}
                  <Button variant="ghost" size="sm" onClick={handleLogout}>
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" className="w-full" size="sm">
                      Log in
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full" size="sm">
                      Join Saajha
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#E4DFD7] bg-[#F3EFE8]/60 mt-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#1F2421]">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2F6F5E] text-white text-xs">
                S
              </span>
              Saajha Bhopal
            </div>
            <p className="text-xs text-[#6B736E] leading-relaxed">
              Neighborhood peer-to-peer sharing for Bhopal. Borrow what you need, lend what sits idle, and build local trust.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-[#1F2421]">Community</p>
            <ul className="space-y-1.5 text-xs text-[#525B56]">
              <li><Link to="/discover" className="hover:text-[#1F2421]">Discover listings</Link></li>
              <li><Link to="/how-it-works" className="hover:text-[#1F2421]">How Saajha works</Link></li>
              <li><Link to="/trust-and-safety" className="hover:text-[#1F2421]">Trust &amp; Safety</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold text-[#1F2421]">Help &amp; Policies</p>
            <ul className="space-y-1.5 text-xs text-[#525B56]">
              <li><Link to="/support" className="hover:text-[#1F2421]">Contact &amp; Support</Link></li>
              <li><Link to="/terms-and-privacy" className="hover:text-[#1F2421]">Terms &amp; Privacy</Link></li>
              <li><Link to="/dashboard/verification" className="hover:text-[#1F2421]">Verification Centre</Link></li>
            </ul>
          </div>
          <div className="space-y-2 text-xs text-[#6B736E]">
            <p className="font-semibold text-[#1F2421]">Local Defaults</p>
            <p>City: Bhopal, Madhya Pradesh</p>
            <p>Currency: INR (₹) · Timezone: IST (Asia/Kolkata)</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

