import { Link, useLocation } from 'react-router-dom'
import {
  Home,
  Wifi,
  Network,
  Shield,
  BarChart3,
  Bot,
  Zap,
  MapPin,
  Settings,
} from 'lucide-react'

interface SidebarProps {
  open: boolean
}

export default function Sidebar({ open }: SidebarProps) {
  const location = useLocation()

  const menuItems = [
    { icon: Home, label: 'Dashboard', path: '/' },
    { icon: Wifi, label: 'Devices', path: '/devices' },
    { icon: Network, label: 'Network Config', path: '/network' },
    { icon: MapPin, label: 'Topology', path: '/topology' },
    { icon: Shield, label: 'Security', path: '/security' },
    { icon: BarChart3, label: 'Monitoring', path: '/monitoring' },
    { icon: Bot, label: 'AI Assistant', path: '/ai' },
    { icon: Zap, label: 'Automation', path: '/automation' },
  ]

  return (
    <aside
      className={`${
        open ? 'w-64' : 'w-20'
      } bg-slate-800 border-r border-slate-700 transition-all duration-300 overflow-y-auto`}
    >
      <div className="p-4 flex items-center justify-center h-16 border-b border-slate-700">
        <h1 className={`font-bold text-sky-500 ${open ? 'text-xl' : 'hidden'}`}>
          NexusNOC
        </h1>
      </div>
      <nav className="p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.path
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center space-x-3 px-4 py-2 rounded-lg transition-colors ${
                isActive
                  ? 'bg-sky-500 text-white'
                  : 'text-slate-300 hover:bg-slate-700'
              }`}
            >
              <Icon size={20} />
              {open && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
