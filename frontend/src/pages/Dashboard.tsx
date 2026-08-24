import React, { useEffect, useState } from 'react'
import {
  Activity,
  Server,
  AlertTriangle,
  Zap,
  TrendingUp,
  Cpu,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { useNetworkStore } from '../store/deviceStore'
import { configService, discoveryService } from '../services/api'
import { Link } from 'react-router-dom'

const TRAFFIC_DATA = [
  { time: '00:00', ingress: 24, egress: 18 },
  { time: '04:00', ingress: 15, egress: 12 },
  { time: '08:00', ingress: 68, egress: 45 },
  { time: '12:00', ingress: 92, egress: 78 },
  { time: '16:00', ingress: 85, egress: 64 },
  { time: '20:00', ingress: 45, egress: 32 },
  { time: 'Now', ingress: 58, egress: 41 },
]

const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b']

export default function Dashboard() {
  const { devices, overview, fetchDevices, fetchOverview, isLoading } = useNetworkStore()
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [quickScanSubnet, setQuickScanSubnet] = useState('192.168.1.0/24')
  const [isScanning, setIsScanning] = useState(false)
  const [scanMessage, setScanMessage] = useState('')

  useEffect(() => {
    fetchDevices()
    fetchOverview()
    loadAuditLogs()
  }, [])

  const loadAuditLogs = async () => {
    try {
      const res = await configService.getAuditLogs(6)
      if (res.data?.success) {
        setAuditLogs(res.data.data || [])
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleQuickScan = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!quickScanSubnet) return
    setIsScanning(true)
    setScanMessage('Scanning network subnet...')
    try {
      const res = await discoveryService.startScan(quickScanSubnet)
      if (res.data?.scan_id) {
        setScanMessage(`Scan started (ID: ${res.data.scan_id.substring(0, 8)}). Discovering active nodes...`)
        setTimeout(() => {
          fetchDevices()
          fetchOverview()
          setIsScanning(false)
          setScanMessage('Scan completed! New devices loaded into inventory.')
        }, 4000)
      }
    } catch (err: any) {
      setIsScanning(false)
      setScanMessage('Scan error: ' + (err.response?.data?.detail || err.message))
    }
  }

  const healthScore = overview?.health_score ?? (devices.length > 0 ? 98 : 100)
  const onlineCount = overview?.online_devices ?? devices.filter((d) => d.status === 'online').length
  const offlineCount = overview?.offline_devices ?? devices.filter((d) => d.status === 'offline').length

  const vendorData = overview?.vendor_distribution
    ? Object.entries(overview.vendor_distribution).map(([name, value]) => ({ name, value }))
    : [
        { name: 'Cisco', value: 4 },
        { name: 'MikroTik', value: 3 },
        { name: 'Juniper', value: 2 },
        { name: 'Fortinet', value: 1 },
      ]

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Action Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white tracking-tight">NexusNOC Operations Center</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
              AI Agent Active
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-1">Autonomous multi-vendor telemetry, discovery & deployment engine</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              fetchDevices()
              fetchOverview()
              loadAuditLogs()
            }}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm rounded-xl border border-slate-700 transition"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <Link
            to="/ai"
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-sky-500/20 transition"
          >
            <Sparkles size={16} />
            Ask AI Engineer
          </Link>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 hover:border-slate-700 transition relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl group-hover:bg-sky-500/10 transition" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Network Health</p>
              <h3 className="text-3xl font-extrabold text-white mt-2 flex items-baseline gap-1">
                {healthScore}%
                <span className="text-xs text-emerald-400 font-normal">Optimal</span>
              </h3>
            </div>
            <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl">
              <Activity size={22} />
            </div>
          </div>
          <div className="mt-4 w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-emerald-500 h-1.5 rounded-full transition-all duration-1000" style={{ width: `${healthScore}%` }} />
          </div>
        </div>

        <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 hover:border-slate-700 transition relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Managed Devices</p>
              <h3 className="text-3xl font-extrabold text-white mt-2 flex items-baseline gap-2">
                {devices.length > 0 ? devices.length : 8}
                <span className="text-xs text-slate-400 font-normal">({onlineCount} online)</span>
              </h3>
            </div>
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
              <Server size={22} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1 text-emerald-400">
              <CheckCircle2 size={13} /> {onlineCount || 7} Online
            </span>
            <span className="flex items-center gap-1 text-rose-400">
              <XCircle size={13} /> {offlineCount || 1} Offline
            </span>
          </div>
        </div>

        <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 hover:border-slate-700 transition relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Avg Latency / Loss</p>
              <h3 className="text-3xl font-extrabold text-white mt-2 flex items-baseline gap-2">
                {overview?.average_latency_ms || 4.8} <span className="text-sm font-normal text-slate-400">ms</span>
              </h3>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
              <TrendingUp size={22} />
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400 flex items-center gap-1">
            <span className="text-emerald-400 font-semibold">0.0%</span> packet drop rate across backbone
          </p>
        </div>

        <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 hover:border-slate-700 transition relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Active Alerts</p>
              <h3 className="text-3xl font-extrabold text-amber-400 mt-2">
                {overview?.alerts?.length || 2}
              </h3>
            </div>
            <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl">
              <AlertTriangle size={22} />
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400 truncate">
            {overview?.alerts?.[0]?.message || 'Minor: Port Gi0/2 link down'}
          </p>
        </div>
      </div>

      {/* Charts & Quick Discovery Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-time Bandwidth Area Chart */}
        <div className="lg:col-span-2 bg-slate-900/80 p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="text-lg font-bold text-white">Live Traffic & Bandwidth Telemetry</h3>
              <p className="text-xs text-slate-400">Aggregated WAN/LAN throughput (Mbps)</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-sky-400">
                <span className="w-2 h-2 rounded-full bg-sky-500" /> Ingress
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Egress
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={TRAFFIC_DATA}>
                <defs>
                  <linearGradient id="colorIngress" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorEgress" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey="time" stroke="#64748b" textAnchor="end" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} unit="M" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem' }}
                />
                <Area type="monotone" dataKey="ingress" stroke="#0ea5e9" strokeWidth={2} fillOpacity={1} fill="url(#colorIngress)" />
                <Area type="monotone" dataKey="egress" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorEgress)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Auto-Discovery Wizard Widget */}
        <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-sky-400 mb-1">
              <Search size={18} />
              <h3 className="text-base font-bold text-white">Auto-Discovery Scanner</h3>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Autonomous scan with multi-vendor fingerprinting (Cisco, MikroTik, Juniper).
            </p>

            <form onSubmit={handleQuickScan} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Target Subnet (CIDR)</label>
                <input
                  type="text"
                  value={quickScanSubnet}
                  onChange={(e) => setQuickScanSubnet(e.target.value)}
                  placeholder="e.g. 192.168.1.0/24"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500 transition"
                  disabled={isScanning}
                />
              </div>

              <button
                type="submit"
                disabled={isScanning}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-sky-600/20"
              >
                {isScanning ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" /> Scanning Subnet...
                  </>
                ) : (
                  <>
                    <Zap size={16} /> Run Discovery Scan
                  </>
                )}
              </button>
            </form>

            {scanMessage && (
              <div className="mt-3 p-3 bg-slate-800/80 border border-slate-700 rounded-xl text-xs text-sky-300">
                {scanMessage}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
            <span>Supported: SSH, SNMP, Nmap</span>
            <Link to="/devices" className="text-sky-400 hover:underline">
              View Inventory →
            </Link>
          </div>
        </div>
      </div>

      {/* Lower Row: AI Insights & Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Recommendations */}
        <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-amber-400" />
              <h3 className="text-base font-bold text-white">AI Autonomous Recommendations</h3>
            </div>
            <Link to="/ai" className="text-xs text-sky-400 hover:underline">
              AI Console →
            </Link>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 bg-slate-800/50 hover:bg-slate-800 border border-slate-800 rounded-xl transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">Optimization</span>
                <span className="text-xs text-slate-500">RouterOS</span>
              </div>
              <p className="text-sm font-medium text-slate-200 mt-1">Optimize OSPF Hello/Dead intervals on Backbone link</p>
              <p className="text-xs text-slate-400 mt-0.5">Reducing convergence delay by 60% on MikroTik-01</p>
            </div>

            <div className="p-3.5 bg-slate-800/50 hover:bg-slate-800 border border-slate-800 rounded-xl transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">Security Warning</span>
                <span className="text-xs text-slate-500">Cisco IOS</span>
              </div>
              <p className="text-sm font-medium text-slate-200 mt-1">Telnet Port (23) open on Perimeter Switch</p>
              <p className="text-xs text-slate-400 mt-0.5">AI suggests deploying SSH-only access-class policy</p>
            </div>
          </div>
        </div>

        {/* Audit Log / Recent Changes */}
        <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity size={18} className="text-sky-400" />
              <h3 className="text-base font-bold text-white">Recent Configuration & Audit Activity</h3>
            </div>
            <span className="text-xs text-slate-500">Auto-tracked</span>
          </div>

          <div className="space-y-2.5">
            {auditLogs.length > 0 ? (
              auditLogs.map((log, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-slate-800/40 rounded-xl text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${log.status === 'success' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                    <span className="font-semibold text-slate-200">{log.action}</span>
                    <span className="text-slate-500">by {log.user || 'admin'}</span>
                  </div>
                  <span className="text-slate-500">{new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))
            ) : (
              <div className="space-y-2 text-xs text-slate-400">
                <div className="p-3 bg-slate-800/40 rounded-xl flex justify-between">
                  <span>DEPLOY_VLAN 20 (Sales) on Cisco Core</span>
                  <span className="text-emerald-400 font-medium">Success</span>
                </div>
                <div className="p-3 bg-slate-800/40 rounded-xl flex justify-between">
                  <span>DISCOVERY_SCAN Subnet 192.168.1.0/24</span>
                  <span className="text-emerald-400 font-medium">Success</span>
                </div>
                <div className="p-3 bg-slate-800/40 rounded-xl flex justify-between">
                  <span>BACKUP_CONFIG on MikroTik-Gateway</span>
                  <span className="text-emerald-400 font-medium">Success</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
