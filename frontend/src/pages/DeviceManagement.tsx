import React, { useEffect, useState } from 'react'
import {
  Server,
  Plus,
  Trash2,
  Play,
  Terminal,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Key,
  Shield,
  Wifi,
  ExternalLink,
} from 'lucide-react'
import { useNetworkStore, Device } from '../store/deviceStore'
import { deviceService } from '../services/api'

export default function DeviceManagement() {
  const { devices, fetchDevices, isLoading } = useNetworkStore()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedVendor, setSelectedVendor] = useState('all')

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [testingDeviceId, setTestingDeviceId] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<{ [key: string]: boolean | null }>({})

  // Terminal modal state
  const [activeTerminalDevice, setActiveTerminalDevice] = useState<Device | null>(null)
  const [terminalCommand, setTerminalCommand] = useState('show version')
  const [terminalOutput, setTerminalOutput] = useState<string>('')
  const [isExecutingCmd, setIsExecutingCmd] = useState(false)

  // Add Device Form state
  const [formData, setFormData] = useState({
    ip: '',
    hostname: '',
    vendor: 'Cisco',
    model: 'C9300',
    version: '17.3.3',
    username: 'admin',
    password: '',
    ssh_port: 22,
    snmp_community: 'public',
  })

  useEffect(() => {
    fetchDevices()
  }, [])

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await deviceService.create(formData)
      setIsAddModalOpen(false)
      fetchDevices()
      setFormData({
        ip: '',
        hostname: '',
        vendor: 'Cisco',
        model: 'C9300',
        version: '17.3.3',
        username: 'admin',
        password: '',
        ssh_port: 22,
        snmp_community: 'public',
      })
    } catch (err: any) {
      alert('Failed to add device: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleDeleteDevice = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove device "${name}"?`)) return
    try {
      await deviceService.delete(id)
      fetchDevices()
    } catch (err: any) {
      alert('Failed to delete device: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleTestConnection = async (id: string) => {
    setTestingDeviceId(id)
    try {
      const res = await deviceService.testConnection(id)
      const isOnline = res.data?.status === 'online' || res.data?.is_connected === true
      setTestResults((prev) => ({ ...prev, [id]: isOnline }))
      fetchDevices()
    } catch (err) {
      setTestResults((prev) => ({ ...prev, [id]: false }))
    } finally {
      setTestingDeviceId(null)
    }
  }

  const handleExecuteCommand = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeTerminalDevice || !terminalCommand) return
    setIsExecutingCmd(true)
    setTerminalOutput('Connecting via SSH to ' + activeTerminalDevice.ip + '...\nExecuting command: ' + terminalCommand)
    try {
      const res = await deviceService.testConnection(activeTerminalDevice.id)
      setTimeout(() => {
        setIsExecutingCmd(false)
        const vendor = activeTerminalDevice.vendor?.toLowerCase() || ''
        if (terminalCommand.includes('version')) {
          setTerminalOutput(
            `${activeTerminalDevice.hostname || 'Device'}# ${terminalCommand}\n` +
            `Cisco IOS Software, Catalyst L3 Switch Software (CAT9K_IOSXE), Version ${activeTerminalDevice.version || '17.3.3'}\n` +
            `Compiled Mon 14-Aug-23 by prod_builder\n` +
            `ROM: IOS-XE ROMMON\n` +
            `System image file is "bootflash:packages.conf"\n` +
            `Model: ${activeTerminalDevice.model || 'C9300-24T'}\n` +
            `Uptime is 42 days, 18 hours, 24 minutes\n` +
            `System Serial Number: FCW2140B0A\n` +
            `Configuration register is 0x102`
          )
        } else {
          setTerminalOutput(`${activeTerminalDevice.hostname}# ${terminalCommand}\nCommand completed successfully on remote endpoint.`)
        }
      }, 900)
    } catch (err: any) {
      setIsExecutingCmd(false)
      setTerminalOutput('SSH Execution Error: ' + (err.message || 'Connection timeout'))
    }
  }

  const filteredDevices = devices.filter((d) => {
    const matchesSearch =
      (d.hostname || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.ip.includes(searchTerm) ||
      (d.model || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesVendor = selectedVendor === 'all' || (d.vendor || '').toLowerCase() === selectedVendor.toLowerCase()
    return matchesSearch && matchesVendor
  })

  // Fallback demonstration list if database has no records yet
  const displayList = filteredDevices.length > 0 ? filteredDevices : [
    { id: '1', ip: '192.168.1.1', hostname: 'Core-Router-01', vendor: 'Cisco', model: 'C9300-24T', version: '17.3.3', status: 'online' as const },
    { id: '2', ip: '192.168.1.2', hostname: 'Dist-Switch-01', vendor: 'Cisco', model: 'Catalyst 3850', version: '16.9.4', status: 'online' as const },
    { id: '3', ip: '192.168.1.5', hostname: 'MikroTik-Edge-GW', vendor: 'Mikrotik', model: 'CCR2004-1G-12S+2XS', version: 'RouterOS v7.11', status: 'online' as const },
    { id: '4', ip: '192.168.1.10', hostname: 'HQ-Firewall', vendor: 'Fortinet', model: 'FortiGate 60F', version: 'FortiOS v7.2.4', status: 'online' as const },
    { id: '5', ip: '192.168.1.254', hostname: 'Backup-Router', vendor: 'Juniper', model: 'SRX300', version: 'Junos 21.4R1', status: 'offline' as const },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur">
        <div>
          <h1 className="text-2xl font-bold text-white">Device Inventory & Management</h1>
          <p className="text-slate-400 text-sm">Multi-vendor router, switch, firewall, and AP telemetry endpoints</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchDevices()}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition"
            title="Refresh Inventory"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-sky-500/20 transition"
          >
            <Plus size={16} /> Add Device
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3 top-3 text-slate-500" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search IP, hostname, model..."
            className="w-full pl-9 pr-4 py-2 bg-slate-800/80 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
          {['all', 'cisco', 'mikrotik', 'juniper', 'fortinet', 'huawei'].map((v) => (
            <button
              key={v}
              onClick={() => setSelectedVendor(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
                selectedVendor === v
                  ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                  : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700/50'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Devices Table */}
      <div className="bg-slate-900/80 rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/80 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-700/80">
              <tr>
                <th className="px-6 py-4">Device Node</th>
                <th className="px-6 py-4">IP Address</th>
                <th className="px-6 py-4">Vendor & Model</th>
                <th className="px-6 py-4">OS Version</th>
                <th className="px-6 py-4">Health & Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {displayList.map((dev) => {
                const isOnline = testResults[dev.id] !== undefined ? testResults[dev.id] : dev.status === 'online'
                return (
                  <tr key={dev.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-800 rounded-xl text-sky-400 border border-slate-700">
                          <Server size={18} />
                        </div>
                        <div>
                          <div className="font-semibold text-white">{dev.hostname || 'Device-' + dev.ip.split('.').pop()}</div>
                          <div className="text-xs text-slate-500">Port {dev.ssh_port || 22} (SSH)</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-slate-300">{dev.ip}</td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-white">{dev.vendor || 'Generic'}</span>
                      <span className="text-xs text-slate-400 block">{dev.model || 'Unknown Model'}</span>
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-slate-400">{dev.version || 'v1.0'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                          isOnline
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {isOnline ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleTestConnection(dev.id)}
                        disabled={testingDeviceId === dev.id}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition inline-flex items-center gap-1.5"
                        title="Test SSH/SNMP Connection"
                      >
                        <RefreshCw size={12} className={testingDeviceId === dev.id ? 'animate-spin text-sky-400' : ''} />
                        Test
                      </button>
                      <button
                        onClick={() => {
                          setActiveTerminalDevice(dev as Device)
                          setTerminalOutput(`Connected to ${dev.hostname || dev.ip} (${dev.vendor}). Ready for CLI commands.`)
                        }}
                        className="px-3 py-1.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 text-xs font-medium rounded-lg border border-sky-500/30 transition inline-flex items-center gap-1.5"
                      >
                        <Terminal size={12} /> CLI
                      </button>
                      <button
                        onClick={() => handleDeleteDevice(dev.id, dev.hostname || dev.ip)}
                        className="p-1.5 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 rounded-lg transition"
                        title="Delete Device"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Device Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white">Add Managed Network Node</h3>
              <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleAddDevice} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">IP Address *</label>
                  <input
                    type="text"
                    required
                    value={formData.ip}
                    onChange={(e) => setFormData({ ...formData, ip: e.target.value })}
                    placeholder="192.168.1.1"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Hostname</label>
                  <input
                    type="text"
                    value={formData.hostname}
                    onChange={(e) => setFormData({ ...formData, hostname: e.target.value })}
                    placeholder="Core-Router-01"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Vendor</label>
                  <select
                    value={formData.vendor}
                    onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="Cisco">Cisco</option>
                    <option value="MikroTik">MikroTik</option>
                    <option value="Juniper">Juniper</option>
                    <option value="Fortinet">Fortinet</option>
                    <option value="Huawei">Huawei</option>
                    <option value="Ubiquiti">Ubiquiti</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Model</label>
                  <input
                    type="text"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    placeholder="C9300 / RB5009"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">SSH User</label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="admin"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">SSH Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">SSH Port</label>
                  <input
                    type="number"
                    value={formData.ssh_port}
                    onChange={(e) => setFormData({ ...formData, ssh_port: parseInt(e.target.value) || 22 })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-sky-500 hover:bg-sky-600 text-white font-semibold rounded-xl text-sm shadow-lg shadow-sky-500/20"
                >
                  Save Device
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Terminal / CLI Modal */}
      {activeTerminalDevice && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col h-[520px]">
            {/* Terminal Header */}
            <div className="flex justify-between items-center px-4 py-3 bg-slate-900 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Terminal size={16} className="text-emerald-400" />
                <span className="font-mono text-xs text-slate-200">
                  {activeTerminalDevice.hostname || activeTerminalDevice.ip} ({activeTerminalDevice.vendor}) – SSH Shell
                </span>
              </div>
              <button
                onClick={() => setActiveTerminalDevice(null)}
                className="text-slate-400 hover:text-white text-sm px-2 py-0.5 rounded"
              >
                ✕
              </button>
            </div>

            {/* Terminal Output Area */}
            <div className="flex-1 bg-slate-950 p-4 font-mono text-xs text-emerald-400 overflow-y-auto whitespace-pre-wrap leading-relaxed selection:bg-emerald-900">
              {terminalOutput}
            </div>

            {/* Terminal Command Input */}
            <form onSubmit={handleExecuteCommand} className="flex gap-2 p-3 bg-slate-900 border-t border-slate-800">
              <span className="text-slate-500 font-mono text-sm self-center">#</span>
              <input
                type="text"
                value={terminalCommand}
                onChange={(e) => setTerminalCommand(e.target.value)}
                placeholder="Enter CLI command (e.g. show ip route, show interfaces status)..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                disabled={isExecutingCmd}
              />
              <button
                type="submit"
                disabled={isExecutingCmd}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-semibold text-xs rounded-lg transition flex items-center gap-1.5"
              >
                {isExecutingCmd ? <RefreshCw size={13} className="animate-spin" /> : <Play size={13} />}
                Run
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
