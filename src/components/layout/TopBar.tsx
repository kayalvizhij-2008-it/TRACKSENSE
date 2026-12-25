import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Info,
  Menu,
  ScanLine,
  TrainFront,
  Waves,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '../common/Logo';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/twin', label: 'Digital Twin', icon: TrainFront },
  { to: '/simulation', label: 'Live Simulation', icon: Activity },
  { to: '/inspection', label: 'Inspection Intelligence', icon: ScanLine },
  { to: '/monitoring', label: 'Defect Monitoring', icon: AlertTriangle },
  { to: '/signals', label: 'Signal Analysis', icon: Waves },
  { to: '/maintenance', label: 'Predictive Maintenance', icon: Wrench },
  { to: '/about', label: 'About', icon: Info },
];

export function TopBar({ overlay = false }: { overlay?: boolean }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 ${
        overlay
          ? 'bg-gradient-to-b from-[#050a07]/95 via-[#050a07]/70 to-[#050a07]/0'
          : 'border-b border-[#91d9b2]/12 bg-[#070d09]/92 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-3 sm:px-5">
        <Link to="/" className="shrink-0 rounded-md" aria-label="TrackSense home">
          <Logo size={30} />
        </Link>

        <nav className="mx-auto hidden items-center gap-0.5 xl:flex" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-1.5 text-[12px] font-medium transition-colors duration-200 ${
                    isActive
                      ? 'border-emerald-bright/30 bg-emerald/10 text-emerald-bright'
                      : 'border-transparent text-muted hover:bg-[#14271c]/60 hover:text-ivory'
                  }`
                }
              >
                <Icon size={13} strokeWidth={2} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 xl:ml-0">
          <span className="chip hidden shrink-0 whitespace-nowrap border-champagne/25 text-champagne xl:inline-flex" title="All data in this application is synthetic demonstration data">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-champagne" />
            SYNTHETIC DEMO DATA
          </span>
          <button
            type="button"
            className="icon-btn xl:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={open}
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="border-t border-[#91d9b2]/12 bg-[#070d09]/97 px-3 py-3 backdrop-blur-md xl:hidden"
            aria-label="Mobile primary"
          >
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] font-medium transition-colors ${
                        isActive
                          ? 'border-emerald-bright/30 bg-emerald/10 text-emerald-bright'
                          : 'border-[#91d9b2]/10 text-muted hover:bg-[#14271c]/60 hover:text-ivory'
                      }`
                    }
                  >
                    <Icon size={15} />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
            <div className="chip mt-3 inline-flex border-champagne/25 text-champagne">
              <span className="h-1.5 w-1.5 rounded-full bg-champagne" />
              SYNTHETIC DEMO DATA
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
