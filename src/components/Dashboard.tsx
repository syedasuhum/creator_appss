import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Handshake,
  House,
  Menu,
  MessageCircle,
  WalletCards,
  X,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { DashboardHome } from '@/components/dashboard/DashboardHome';
import { ProfilePage } from '@/components/dashboard/ProfilePage';
import { AvailabilityPage } from '@/components/dashboard/AvailabilityPage';
import { BookingsPage } from '@/components/dashboard/BookingsPage';
import { CalendarPage } from '@/components/dashboard/CalendarPage';
import { PricingPage } from '@/components/dashboard/PricingPage';
import { EarningsPage } from '@/components/dashboard/EarningsPage';
import { SettingsPage } from '@/components/dashboard/SettingsPage';

type PageId = 'dashboard' | 'profile' | 'availability' | 'bookings' | 'calendar' | 'pricing' | 'earnings' | 'settings';
type NavKey = 'home' | 'bookings' | 'messages' | 'analytics' | 'brands' | 'automation' | 'scheduling' | 'wallet' | 'learn';

type NavItem = {
  key: NavKey;
  label: string;
  icon: LucideIcon;
  target: PageId;
};

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Overview',
    items: [
      { key: 'home', label: 'Home', icon: House, target: 'dashboard' },
      { key: 'bookings', label: 'Bookings', icon: CalendarDays, target: 'availability' },
      { key: 'messages', label: 'Messages', icon: MessageCircle, target: 'settings' },
      { key: 'analytics', label: 'Analytics', icon: BarChart3, target: 'earnings' },
    ],
  },
  {
    label: 'Main',
    items: [
      { key: 'brands', label: 'Brands & Work', icon: Handshake, target: 'profile' },
      { key: 'automation', label: 'DM Automation', icon: Zap, target: 'settings' },
      { key: 'scheduling', label: 'Scheduling Posts', icon: CalendarCheck2, target: 'calendar' },
    ],
  },
  {
    label: 'More',
    items: [
      { key: 'wallet', label: 'Wallet & Earnings', icon: WalletCards, target: 'earnings' },
      { key: 'learn', label: 'Learn & Earn', icon: BookOpen, target: 'pricing' },
    ],
  },
];

const PAGE_TO_NAV: Record<PageId, NavKey> = {
  dashboard: 'home',
  bookings: 'bookings',
  profile: 'brands',
  availability: 'bookings',
  calendar: 'scheduling',
  pricing: 'learn',
  earnings: 'analytics',
  settings: 'messages',
};

export type { PageId };

export function Dashboard({ onLogout }: { onLogout: () => void }) {
  const { creatorName, profile, bookings } = useApp();
  const [page, setPage] = useState<PageId>('dashboard');
  const [activeNav, setActiveNav] = useState<NavKey>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = (id: PageId, navKey: NavKey = PAGE_TO_NAV[id]) => {
    setPage(id);
    setActiveNav(navKey);
    setSidebarOpen(false);
  };

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;

  const content = () => {
    switch (page) {
      case 'dashboard':
        return <DashboardHome onNavigate={navigate} />;
      case 'profile':
        return <ProfilePage />;
      case 'availability':
        return <AvailabilityPage onOpenRequests={() => navigate('bookings', 'bookings')} />;
      case 'bookings':
        return <BookingsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'pricing':
        return <PricingPage />;
      case 'earnings':
        return <EarningsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  const displayName = profile?.full_name || creatorName || 'Creator';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sidebar = (
    <aside className="flex h-full w-[264px] flex-col border-r border-[#d6d7dc] bg-[#f7f8fb] text-[#3f3f4d]">
      <div className="px-7 pb-7 pt-8">
        <p className="text-[15px] font-semibold tracking-[-0.02em] text-[#2f303b]">Creators.app</p>
      </div>
      <nav className="flex-1 overflow-y-auto px-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-7">
            <p className="mb-3 px-2 text-[11px] font-medium uppercase tracking-wide text-[#737582]">{group.label}</p>
            <div className="space-y-1">
              {group.items.map(({ key, label, icon: Icon, target }) => {
                const selected = activeNav === key;
                return (
                  <button
                    key={key}
                    onClick={() => navigate(target, key)}
                    className={`flex h-[42px] w-full items-center gap-3 rounded-[9px] px-2.5 text-[15px] transition-colors ${
                      selected
                        ? 'border border-[#dedfe4] bg-white text-[#373743] shadow-[0_1px_2px_rgba(35,35,45,0.03)]'
                        : 'text-[#4d4d5a] hover:bg-white/75 hover:text-[#2f303b]'
                    }`}
                  >
                    <Icon size={16} strokeWidth={1.7} className="shrink-0 text-[#5f606c]" />
                    <span className="flex-1 text-left">{label}</span>
                    {key === 'brands' && pendingCount > 0 && (
                      <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#ed4b4f] px-1 text-[10px] font-semibold text-white">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="mx-5 mb-4 rounded-[11px] border border-[#dedfe4] bg-white px-2.5 py-2.5 shadow-[0_1px_2px_rgba(35,35,45,0.03)]">
        <button type="button" className="flex w-full items-center gap-2.5 text-left">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#303038] text-[11px] font-medium text-white">{initials}</span>
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-[#42424f]">{displayName}</span>
            <span className="block truncate text-[11px] text-[#7b7c87]">{profile?.username ? `@${profile.username}` : 'Creator account'}</span>
          </span>
          <span className="flex flex-col text-[#8b8c96]">
            <ChevronUp size={14} />
            <ChevronDown size={14} />
          </span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-neutral-50">
      <div className="hidden lg:block">{sidebar}</div>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-neutral-950/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative h-full w-64 animate-slide-in">{sidebar}</div>
        </div>
      )}
      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-3 lg:hidden">
          <span className="font-semibold">Creator Studio</span>
          <button onClick={() => setSidebarOpen((v) => !v)} className="rounded-lg p-2 hover:bg-neutral-100">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>
        <main className="mx-auto max-w-5xl p-5 sm:p-8">{content()}</main>
      </div>
    </div>
  );
}
