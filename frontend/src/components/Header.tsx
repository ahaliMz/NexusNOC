import { Menu, Bell, User } from 'lucide-react'

interface HeaderProps {
  onMenuClick: () => void
}

export default function Header({ onMenuClick }: HeaderProps) {
  return (
    <header className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
      <button
        onClick={onMenuClick}
        className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
      >
        <Menu size={24} className="text-slate-300" />
      </button>
      <div className="flex items-center space-x-4">
        <button className="p-2 hover:bg-slate-700 rounded-lg transition-colors relative">
          <Bell size={20} className="text-slate-300" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <button className="p-2 hover:bg-slate-700 rounded-lg transition-colors">
          <User size={20} className="text-slate-300" />
        </button>
      </div>
    </header>
  )
}
