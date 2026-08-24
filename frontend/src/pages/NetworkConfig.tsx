import React, { useState, useEffect } from 'react'
import {
  Server,
  Globe,
  Network,
  Radio,
  Shield,
  Layers,
  Zap,
  Activity,
  Sliders,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Lock,
  Wifi,
  ArrowRightLeft,
  Share2,
  Cpu,
  Download,
  Terminal,
} from 'lucide-react'
import { configService } from '../services/api'
import { useNetworkStore } from '../store/deviceStore'

interface ModuleDef {
  id: string
  name: string
  icon: any
  description: string
}

const CONFIG_MODULES: ModuleDef[] = [
  { id: 'basic', name: 'System & Identity', icon: Sliders, description: 'Hostname, DNS, NTP, SSH port, Banner & security' },
  { id: 'wan', name: 'WAN & Internet Interface', icon: Globe, description: 'Static IP, DHCP Client, PPPoE dialer' },
  { id: 'vlan', name: 'LAN, VLAN & Trunking', icon: Network, description: 'VLAN database, 802.1Q sub-interfaces, SVI gateways' },
  { id: 'dhcp', name: 'DHCP Server & Pools', icon: Radio, description: 'IP pools, default gateway, DNS, lease time' },
  { id: 'nat', name: 'NAT & Port Forwarding', icon: ArrowRightLeft, description: 'Source NAT masquerade, destination port forwarding' },
  { id: 'routing', name: 'Routing (Static, OSPF, BGP)', icon: Share2, description: 'Default route, OSPF Area 0, BGP AS peering' },
  { id: 'firewall', name: 'Firewall Filter & ACLs', icon: Shield, description: 'Stateful rules, extended ACLs, port protection' },
  { id: 'qos', name: 'Bandwidth Limit & QoS', icon: Activity, description: 'Simple queues, rate limiting, traffic prioritization' },
  { id: 'vpn', name: 'VPN & Tunnels (IPsec, WireGuard)', icon: Lock, description: 'Site-to-Site IPsec, WireGuard server/client' },
  { id: 'failover', name: 'Dual-WAN Failover & VRRP', icon: Zap, description: 'Automatic ISP failover with ping check, VRRP' },
  { id: 'wireless', name: 'Wireless / WiFi AP', icon: Wifi, description: 'SSID name, WPA2/WPA3 passphrase, frequency' },
  { id: 'diagnostics', name: 'Backup & Diagnostic Tools', icon: Terminal, description: 'Full export backup, ping test, show running-config' },
]

export default function NetworkConfig() {
  const { devices, fetchDevices } = useNetworkStore()
  const [selectedModule, setSelectedModule] = useState<string>('basic')
  const [selectedVendor, setSelectedVendor] = useState<string>('Cisco')
  const [targetDeviceId, setTargetDeviceId] = useState<string>('')

  // Module Forms State
  const [basicParams, setBasicParams] = useState({
    hostname: 'Core-Router-01',
    dns_primary: '8.8.8.8',
    dns_secondary: '1.1.1.1',
    ntp_server: 'pool.ntp.org',
    ssh_port: '22',
    banner: 'Authorized Access Only - NexusNOC Managed',
    admin_user: 'admin',
    admin_pass: 'SecretPass123!',
  })

  const [wanParams, setWanParams] = useState({
    interface: 'GigabitEthernet0/0',
    mode: 'static',
    ip: '203.0.113.10',
    mask: '255.255.255.0',
    gateway: '203.0.113.1',
    pppoe_user: 'isp_client_01',
    pppoe_pass: 'fiber_pass',
    mtu: '1500',
  })

  const [vlanParams, setVlanParams] = useState({
    vlan_id: 20,
    vlan_name: 'MANAGEMENT_VLAN',
    gateway_ip: '192.168.20.1',
    subnet_mask: '255.255.255.0',
    physical_port: 'GigabitEthernet0/1',
    is_trunk: true,
  })

  const [dhcpParams, setDhcpParams] = useState({
    pool_name: 'DHCP_LAN_CORP',
    network: '192.168.20.0',
    mask: '255.255.255.0',
    gateway: '192.168.20.1',
    dns_servers: '8.8.8.8 1.1.1.1',
    lease_days: 3,
    pool_start: '192.168.20.50',
    pool_end: '192.168.20.200',
    interface: 'GigabitEthernet0/1',
  })

  const [natParams, setNatParams] = useState({
    nat_type: 'masquerade',
    wan_intf: 'GigabitEthernet0/0',
    lan_subnet: '192.168.0.0/16',
    ext_port: '8080',
    int_ip: '192.168.20.100',
    int_port: '80',
    protocol: 'tcp',
  })

  const [routingParams, setRoutingParams] = useState({
    protocol: 'ospf',
    dest: '10.0.0.0/8',
    next_hop: '192.168.1.1',
    distance: '1',
    router_id: '1.1.1.1',
    area: '0',
    network: '192.168.0.0/16',
    process_id: '1',
    local_as: '65001',
    remote_as: '65002',
    peer_ip: '10.0.0.2',
    prefix: '192.168.20.0/24',
  })

  const [firewallParams, setFirewallParams] = useState({
    rule_name: 'BLOCK_TELNET_IN',
    action: 'deny',
    protocol: 'tcp',
    src_ip: 'any',
    dst_ip: '192.168.20.0/24',
    port: '23',
    interface: 'GigabitEthernet0/0',
  })

  const [qosParams, setQosParams] = useState({
    queue_name: 'Limit_Finance_Dept',
    target_ip: '192.168.20.50',
    max_upload: '10M',
    max_download: '25M',
    priority: '8',
  })

  const [vpnParams, setVpnParams] = useState({
    vpn_type: 'ipsec',
    peer_ip: '198.51.100.1',
    psk: 'SuperSecretTunnelKey2026',
    local_subnet: '192.168.20.0/24',
    remote_subnet: '192.168.30.0/24',
    wg_port: '51820',
  })

  const [failoverParams, setFailoverParams] = useState({
    feature: 'failover',
    gw1: '192.168.1.1',
    gw2: '192.168.2.1',
    vrid: '10',
    vip: '192.168.20.254',
    priority: '150',
    interface: 'GigabitEthernet0/1',
  })

  const [wirelessParams, setWirelessParams] = useState({
    ssid: 'NexusNOC-Corp-WiFi',
    passphrase: 'SecureWiFiPass2026!',
    band: '5ghz-only',
    channel: 'auto',
  })

  const [diagParams, setDiagParams] = useState({
    target_ping: '8.8.8.8',
    action_type: 'backup_export',
  })

  // Preview & Deploy State
  const [generatedCommands, setGeneratedCommands] = useState<string[]>([])
  const [rollbackCommands, setRollbackCommands] = useState<string[]>([])
  const [isDeploying, setIsDeploying] = useState(false)
  const [deployResult, setDeployResult] = useState<any>(null)
  const [copied, setCopied] = useState(false)
  const [savedConfigs, setSavedConfigs] = useState<any[]>([])

  useEffect(() => {
    fetchDevices()
    loadSavedConfigs()
  }, [])

  useEffect(() => {
    if (devices.length > 0 && !targetDeviceId) {
      setTargetDeviceId(devices[0].id)
      if (devices[0].vendor) {
        setSelectedVendor(devices[0].vendor)
      }
    }
  }, [devices])

  // On target device change, sync vendor
  const handleDeviceChange = (devId: string) => {
    setTargetDeviceId(devId)
    const d = devices.find((x) => x.id === devId)
    if (d?.vendor) {
      setSelectedVendor(d.vendor)
    }
  }

  // Update preview whenever form or module changes
  useEffect(() => {
    generatePreview()
  }, [
    selectedModule,
    selectedVendor,
    basicParams,
    wanParams,
    vlanParams,
    dhcpParams,
    natParams,
    routingParams,
    firewallParams,
    qosParams,
    vpnParams,
    failoverParams,
    wirelessParams,
    diagParams,
  ])

  const getActiveParams = () => {
    switch (selectedModule) {
      case 'basic': return basicParams
      case 'wan': return wanParams
      case 'vlan': return vlanParams
      case 'dhcp': return dhcpParams
      case 'nat': return natParams
      case 'routing': return routingParams
      case 'firewall': return firewallParams
      case 'qos': return qosParams
      case 'vpn': return vpnParams
      case 'failover': return failoverParams
      case 'wireless': return wirelessParams
      case 'diagnostics': return diagParams
      default: return {}
    }
  }

  const generatePreview = async () => {
    try {
      const res = await configService.previewModule({
        module: selectedModule,
        vendor: selectedVendor,
        params: getActiveParams(),
      })
      if (res.data?.success) {
        setGeneratedCommands(res.data.data.commands || [])
        setRollbackCommands(res.data.data.rollback || [])
      }
    } catch (err) {
      console.error('Preview generation error:', err)
    }
  }

  const loadSavedConfigs = async () => {
    try {
      const res = await configService.listConfigs()
      if (res.data?.success) {
        setSavedConfigs(res.data.data || [])
      }
    } catch (e) {
      console.error(e)
    }
  }

  const handleDeploy = async () => {
    const devId = targetDeviceId || (devices[0] && devices[0].id)
    if (!devId) {
      alert('Please add a target device in Device Management before deploying.')
      return
    }

    setIsDeploying(true)
    setDeployResult(null)

    try {
      const res = await configService.saveAndDeploy({
        device_id: devId,
        config_type: selectedModule,
        name: `${selectedModule.toUpperCase()}_${Date.now().toString().slice(-6)}`,
        commands: generatedCommands,
        rollback_commands: rollbackCommands,
        auto_deploy: true,
      })

      setIsDeploying(false)
      setDeployResult(res.data?.deploy_result || { status: 'success', message: 'Configuration successfully deployed' })
      loadSavedConfigs()
    } catch (err: any) {
      setIsDeploying(false)
      setDeployResult({ status: 'failed', error: err.response?.data?.detail || err.message })
    }
  }

  const handleRollback = async (configId: string) => {
    if (!confirm('Are you sure you want to execute safe rollback commands on this router?')) return
    try {
      const res = await configService.rollback(configId)
      alert(res.data?.result?.message || 'Rollback executed successfully!')
      loadSavedConfigs()
    } catch (err: any) {
      alert('Rollback failed: ' + (err.response?.data?.detail || err.message))
    }
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedCommands.join('\n'))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const activeModuleDef = CONFIG_MODULES.find((m) => m.id === selectedModule) || CONFIG_MODULES[0]

  return (
    <div className="space-y-6">
      {/* Top Router & Vendor Selector Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur">
        <div>
          <div className="flex items-center gap-2">
            <Server className="text-sky-400" size={22} />
            <h1 className="text-2xl font-bold text-white">Universal Router Configuration Suite</h1>
          </div>
          <p className="text-slate-400 text-sm mt-0.5">
            Full enterprise multi-vendor configuration stack with 1-click CLI translation & deployment
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Target Router Selector */}
          <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 font-semibold">Target Node:</span>
            <select
              value={targetDeviceId}
              onChange={(e) => handleDeviceChange(e.target.value)}
              className="bg-transparent text-xs text-sky-400 font-bold focus:outline-none"
            >
              {devices.length > 0 ? (
                devices.map((d) => (
                  <option key={d.id} value={d.id} className="bg-slate-900 text-white">
                    {d.hostname || d.ip} ({d.vendor || 'Generic'}) – {d.ip}
                  </option>
                ))
              ) : (
                <option value="" className="bg-slate-900 text-white">
                  Core-Router-01 (192.168.1.1)
                </option>
              )}
            </select>
          </div>

          {/* Vendor Syntax Override */}
          <div className="flex items-center gap-2 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
            <span className="text-xs text-slate-400 font-semibold">Syntax:</span>
            <select
              value={selectedVendor}
              onChange={(e) => setSelectedVendor(e.target.value)}
              className="bg-transparent text-xs text-emerald-400 font-bold focus:outline-none"
            >
              <option value="Cisco" className="bg-slate-900 text-white">Cisco IOS / XE</option>
              <option value="MikroTik" className="bg-slate-900 text-white">MikroTik RouterOS</option>
              <option value="Juniper" className="bg-slate-900 text-white">Juniper Junos</option>
              <option value="Huawei" className="bg-slate-900 text-white">Huawei VRP</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Module Sidebar + Center Form + Right Live CLI Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: 12 Module Category Nav */}
        <div className="lg:col-span-3 bg-slate-900/80 p-3 rounded-2xl border border-slate-800 space-y-1 overflow-y-auto max-h-[720px]">
          <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Configuration Modules (12)
          </p>
          {CONFIG_MODULES.map((mod) => {
            const Icon = mod.icon
            const isSelected = selectedModule === mod.id
            return (
              <button
                key={mod.id}
                onClick={() => setSelectedModule(mod.id)}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition flex items-center gap-3 ${
                  isSelected
                    ? 'bg-sky-500 text-white font-semibold shadow-lg shadow-sky-500/20'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon size={18} className={isSelected ? 'text-white' : 'text-slate-400'} />
                <div className="truncate">
                  <div className="text-xs font-semibold truncate">{mod.name}</div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Center Column: Dynamic Form Parameters */}
        <div className="lg:col-span-4 bg-slate-900/80 p-6 rounded-2xl border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Sliders size={18} className="text-sky-400" />
                {activeModuleDef.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">{activeModuleDef.description}</p>
            </div>

            {/* 1. Basic System */}
            {selectedModule === 'basic' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Hostname / System Identity</label>
                  <input
                    type="text"
                    value={basicParams.hostname}
                    onChange={(e) => setBasicParams({ ...basicParams, hostname: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Primary DNS</label>
                    <input
                      type="text"
                      value={basicParams.dns_primary}
                      onChange={(e) => setBasicParams({ ...basicParams, dns_primary: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Secondary DNS</label>
                    <input
                      type="text"
                      value={basicParams.dns_secondary}
                      onChange={(e) => setBasicParams({ ...basicParams, dns_secondary: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">NTP Server</label>
                    <input
                      type="text"
                      value={basicParams.ntp_server}
                      onChange={(e) => setBasicParams({ ...basicParams, ntp_server: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">SSH Port</label>
                    <input
                      type="text"
                      value={basicParams.ssh_port}
                      onChange={(e) => setBasicParams({ ...basicParams, ssh_port: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Banner MOTD</label>
                  <input
                    type="text"
                    value={basicParams.banner}
                    onChange={(e) => setBasicParams({ ...basicParams, banner: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            )}

            {/* 2. WAN Interface */}
            {selectedModule === 'wan' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">WAN Interface</label>
                    <input
                      type="text"
                      value={wanParams.interface}
                      onChange={(e) => setWanParams({ ...wanParams, interface: e.target.value })}
                      placeholder="e.g. Gi0/0 or ether1"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Connection Mode</label>
                    <select
                      value={wanParams.mode}
                      onChange={(e) => setWanParams({ ...wanParams, mode: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    >
                      <option value="static">Static IP</option>
                      <option value="dhcp">DHCP Client</option>
                      <option value="pppoe">PPPoE Client</option>
                    </select>
                  </div>
                </div>
                {wanParams.mode === 'static' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-300 mb-1">Static IP</label>
                        <input
                          type="text"
                          value={wanParams.ip}
                          onChange={(e) => setWanParams({ ...wanParams, ip: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-300 mb-1">Subnet Mask</label>
                        <input
                          type="text"
                          value={wanParams.mask}
                          onChange={(e) => setWanParams({ ...wanParams, mask: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Default Gateway</label>
                      <input
                        type="text"
                        value={wanParams.gateway}
                        onChange={(e) => setWanParams({ ...wanParams, gateway: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </>
                )}
                {wanParams.mode === 'pppoe' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">PPPoE Username</label>
                      <input
                        type="text"
                        value={wanParams.pppoe_user}
                        onChange={(e) => setWanParams({ ...wanParams, pppoe_user: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">PPPoE Password</label>
                      <input
                        type="password"
                        value={wanParams.pppoe_pass}
                        onChange={(e) => setWanParams({ ...wanParams, pppoe_pass: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 3. VLAN & Trunk */}
            {selectedModule === 'vlan' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">VLAN ID (1-4094)</label>
                    <input
                      type="number"
                      value={vlanParams.vlan_id}
                      onChange={(e) => setVlanParams({ ...vlanParams, vlan_id: parseInt(e.target.value) || 1 })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">VLAN Name</label>
                    <input
                      type="text"
                      value={vlanParams.vlan_name}
                      onChange={(e) => setVlanParams({ ...vlanParams, vlan_name: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Gateway IP</label>
                    <input
                      type="text"
                      value={vlanParams.gateway_ip}
                      onChange={(e) => setVlanParams({ ...vlanParams, gateway_ip: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Subnet Mask</label>
                    <input
                      type="text"
                      value={vlanParams.subnet_mask}
                      onChange={(e) => setVlanParams({ ...vlanParams, subnet_mask: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Physical Port</label>
                    <input
                      type="text"
                      value={vlanParams.physical_port}
                      onChange={(e) => setVlanParams({ ...vlanParams, physical_port: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-5">
                    <input
                      type="checkbox"
                      id="trunk_check"
                      checked={vlanParams.is_trunk}
                      onChange={(e) => setVlanParams({ ...vlanParams, is_trunk: e.target.checked })}
                      className="rounded bg-slate-800 border-slate-700 text-sky-500"
                    />
                    <label htmlFor="trunk_check" className="font-semibold text-slate-300">
                      802.1Q Sub-interface
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* 4. DHCP Server */}
            {selectedModule === 'dhcp' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">DHCP Pool Name</label>
                  <input
                    type="text"
                    value={dhcpParams.pool_name}
                    onChange={(e) => setDhcpParams({ ...dhcpParams, pool_name: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Network Subnet</label>
                    <input
                      type="text"
                      value={dhcpParams.network}
                      onChange={(e) => setDhcpParams({ ...dhcpParams, network: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Default Gateway</label>
                    <input
                      type="text"
                      value={dhcpParams.gateway}
                      onChange={(e) => setDhcpParams({ ...dhcpParams, gateway: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Pool Range Start</label>
                    <input
                      type="text"
                      value={dhcpParams.pool_start}
                      onChange={(e) => setDhcpParams({ ...dhcpParams, pool_start: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Pool Range End</label>
                    <input
                      type="text"
                      value={dhcpParams.pool_end}
                      onChange={(e) => setDhcpParams({ ...dhcpParams, pool_end: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 5. NAT & Port Forwarding */}
            {selectedModule === 'nat' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">NAT Operation</label>
                  <select
                    value={natParams.nat_type}
                    onChange={(e) => setNatParams({ ...natParams, nat_type: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="masquerade">Source NAT (Internet Masquerade)</option>
                    <option value="port_forward">Destination NAT (Port Forwarding)</option>
                  </select>
                </div>
                {natParams.nat_type === 'masquerade' ? (
                  <>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Outbound WAN Interface</label>
                      <input
                        type="text"
                        value={natParams.wan_intf}
                        onChange={(e) => setNatParams({ ...natParams, wan_intf: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Local LAN Subnet</label>
                      <input
                        type="text"
                        value={natParams.lan_subnet}
                        onChange={(e) => setNatParams({ ...natParams, lan_subnet: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-300 mb-1">External Port</label>
                        <input
                          type="text"
                          value={natParams.ext_port}
                          onChange={(e) => setNatParams({ ...natParams, ext_port: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-300 mb-1">Internal Port</label>
                        <input
                          type="text"
                          value={natParams.int_port}
                          onChange={(e) => setNatParams({ ...natParams, int_port: e.target.value })}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Internal Destination IP</label>
                      <input
                        type="text"
                        value={natParams.int_ip}
                        onChange={(e) => setNatParams({ ...natParams, int_ip: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 6. Routing (Static, OSPF, BGP) */}
            {selectedModule === 'routing' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Routing Protocol</label>
                  <select
                    value={routingParams.protocol}
                    onChange={(e) => setRoutingParams({ ...routingParams, protocol: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="static">Static Route</option>
                    <option value="ospf">OSPF (Open Shortest Path First)</option>
                    <option value="bgp">BGP (Border Gateway Protocol)</option>
                  </select>
                </div>
                {routingParams.protocol === 'static' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Destination Subnet</label>
                      <input
                        type="text"
                        value={routingParams.dest}
                        onChange={(e) => setRoutingParams({ ...routingParams, dest: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Next-Hop Gateway</label>
                      <input
                        type="text"
                        value={routingParams.next_hop}
                        onChange={(e) => setRoutingParams({ ...routingParams, next_hop: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                )}
                {routingParams.protocol === 'ospf' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Router ID</label>
                      <input
                        type="text"
                        value={routingParams.router_id}
                        onChange={(e) => setRoutingParams({ ...routingParams, router_id: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Area ID</label>
                      <input
                        type="text"
                        value={routingParams.area}
                        onChange={(e) => setRoutingParams({ ...routingParams, area: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                )}
                {routingParams.protocol === 'bgp' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Local ASN</label>
                      <input
                        type="text"
                        value={routingParams.local_as}
                        onChange={(e) => setRoutingParams({ ...routingParams, local_as: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Peer IP</label>
                      <input
                        type="text"
                        value={routingParams.peer_ip}
                        onChange={(e) => setRoutingParams({ ...routingParams, peer_ip: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 7. Firewall & ACL */}
            {selectedModule === 'firewall' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Rule Name</label>
                  <input
                    type="text"
                    value={firewallParams.rule_name}
                    onChange={(e) => setFirewallParams({ ...firewallParams, rule_name: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Action</label>
                    <select
                      value={firewallParams.action}
                      onChange={(e) => setFirewallParams({ ...firewallParams, action: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    >
                      <option value="deny">Deny / Drop</option>
                      <option value="permit">Permit / Allow</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Destination Port</label>
                    <input
                      type="text"
                      value={firewallParams.port}
                      onChange={(e) => setFirewallParams({ ...firewallParams, port: e.target.value })}
                      placeholder="e.g. 23 (Telnet), 445"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 8. QoS / Bandwidth */}
            {selectedModule === 'qos' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Queue Name</label>
                  <input
                    type="text"
                    value={qosParams.queue_name}
                    onChange={(e) => setQosParams({ ...qosParams, queue_name: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Target Host IP / Subnet</label>
                  <input
                    type="text"
                    value={qosParams.target_ip}
                    onChange={(e) => setQosParams({ ...qosParams, target_ip: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Max Upload Rate</label>
                    <input
                      type="text"
                      value={qosParams.max_upload}
                      onChange={(e) => setQosParams({ ...qosParams, max_upload: e.target.value })}
                      placeholder="e.g. 10M"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Max Download Rate</label>
                    <input
                      type="text"
                      value={qosParams.max_download}
                      onChange={(e) => setQosParams({ ...qosParams, max_download: e.target.value })}
                      placeholder="e.g. 25M"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 9. VPN & Tunnels */}
            {selectedModule === 'vpn' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">VPN Protocol</label>
                  <select
                    value={vpnParams.vpn_type}
                    onChange={(e) => setVpnParams({ ...vpnParams, vpn_type: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="ipsec">IPsec Site-to-Site Tunnel</option>
                    <option value="wireguard">WireGuard Server / Client</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Remote Peer IP</label>
                    <input
                      type="text"
                      value={vpnParams.peer_ip}
                      onChange={(e) => setVpnParams({ ...vpnParams, peer_ip: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-300 mb-1">Pre-Shared Key (PSK)</label>
                    <input
                      type="password"
                      value={vpnParams.psk}
                      onChange={(e) => setVpnParams({ ...vpnParams, psk: e.target.value })}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 10. Failover & VRRP */}
            {selectedModule === 'failover' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Redundancy Mechanism</label>
                  <select
                    value={failoverParams.feature}
                    onChange={(e) => setFailoverParams({ ...failoverParams, feature: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="failover">Dual-WAN Ping Check Failover</option>
                    <option value="vrrp">VRRP (Virtual Router Redundancy Protocol)</option>
                  </select>
                </div>
                {failoverParams.feature === 'failover' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Primary Gateway</label>
                      <input
                        type="text"
                        value={failoverParams.gw1}
                        onChange={(e) => setFailoverParams({ ...failoverParams, gw1: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Backup Gateway</label>
                      <input
                        type="text"
                        value={failoverParams.gw2}
                        onChange={(e) => setFailoverParams({ ...failoverParams, gw2: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Virtual IP (VIP)</label>
                      <input
                        type="text"
                        value={failoverParams.vip}
                        onChange={(e) => setFailoverParams({ ...failoverParams, vip: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Priority</label>
                      <input
                        type="text"
                        value={failoverParams.priority}
                        onChange={(e) => setFailoverParams({ ...failoverParams, priority: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 11. Wireless */}
            {selectedModule === 'wireless' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">SSID Network Name</label>
                  <input
                    type="text"
                    value={wirelessParams.ssid}
                    onChange={(e) => setWirelessParams({ ...wirelessParams, ssid: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">WPA2/WPA3 Pre-Shared Key</label>
                  <input
                    type="password"
                    value={wirelessParams.passphrase}
                    onChange={(e) => setWirelessParams({ ...wirelessParams, passphrase: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            )}

            {/* 12. Diagnostics & Backup */}
            {selectedModule === 'diagnostics' && (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Maintenance Operation</label>
                  <select
                    value={diagParams.action_type}
                    onChange={(e) => setDiagParams({ ...diagParams, action_type: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="backup_export">Full Configuration Export / Backup</option>
                    <option value="ping_test">ICMP Ping Reachability Diagnostic</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* 1-Click Deploy Button */}
          <div className="pt-4 border-t border-slate-800">
            <button
              onClick={handleDeploy}
              disabled={isDeploying}
              className="w-full py-3.5 bg-gradient-to-r from-sky-500 via-indigo-600 to-sky-600 hover:from-sky-400 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-xl shadow-sky-500/25 transition flex items-center justify-center gap-2"
            >
              {isDeploying ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Sending Commands to Router...
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Deploy Configuration to Router
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Live CLI Script Translation Terminal */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex-1 flex flex-col min-h-[460px]">
            {/* Terminal Header */}
            <div className="flex justify-between items-center px-4 py-3 bg-slate-900 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="font-mono text-xs text-slate-300 font-semibold">
                  {selectedVendor} CLI Output ({generatedCommands.length} lines)
                </span>
              </div>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition"
              >
                {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {/* Terminal Code Body */}
            <div className="p-4 font-mono text-xs text-emerald-400 bg-slate-950 flex-1 overflow-y-auto space-y-1 leading-relaxed">
              {generatedCommands.map((cmd, idx) => (
                <div key={idx} className="flex gap-2.5">
                  <span className="text-slate-600 select-none w-5 text-right">{idx + 1}</span>
                  <span className="text-emerald-300">{cmd}</span>
                </div>
              ))}
            </div>

            {/* Rollback Plan Footer */}
            {rollbackCommands.length > 0 && (
              <div className="p-3 bg-slate-900/60 border-t border-slate-800/80 text-xs">
                <p className="text-rose-400 font-semibold mb-1 flex items-center gap-1">
                  <RotateCcw size={11} /> Rollback Plan:
                </p>
                <div className="font-mono text-slate-400 text-[11px] space-y-0.5 max-h-16 overflow-y-auto">
                  {rollbackCommands.map((cmd, idx) => (
                    <div key={idx}>• {cmd}</div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Deployment Feedback Alert */}
          {deployResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                deployResult.status === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/20 text-rose-300'
              }`}
            >
              {deployResult.status === 'success' ? <CheckCircle2 size={16} /> : <Shield size={16} />}
              <div>
                <p className="font-bold">{deployResult.status === 'success' ? 'Deployment Success' : 'Deployment Notice'}</p>
                <p className="opacity-90 mt-0.5">{deployResult.message || deployResult.error}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Deployed Configurations & Rollbacks Table */}
      <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Layers size={18} className="text-sky-400" />
            Deployment History & Automated Rollback Management
          </h3>
          <span className="text-xs text-slate-500">Live Router History</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/80 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-700">
              <tr>
                <th className="px-5 py-3">Config Task</th>
                <th className="px-5 py-3">Module</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Deployed Timestamp</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {savedConfigs.length > 0 ? (
                savedConfigs.map((cfg) => (
                  <tr key={cfg.id} className="hover:bg-slate-800/40 transition">
                    <td className="px-5 py-3 font-semibold text-white">{cfg.name}</td>
                    <td className="px-5 py-3 text-xs uppercase font-mono text-sky-400">{cfg.config_type}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          cfg.status === 'deployed'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : cfg.status === 'rollback'
                            ? 'bg-amber-500/20 text-amber-400'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {cfg.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-400">{new Date(cfg.created_at).toLocaleString()}</td>
                    <td className="px-5 py-3 text-right">
                      {cfg.status === 'deployed' && (
                        <button
                          onClick={() => handleRollback(cfg.id)}
                          className="px-3 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold rounded-lg transition inline-flex items-center gap-1"
                        >
                          <RotateCcw size={12} /> Rollback
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-5 py-4 text-center text-xs text-slate-500">
                    No deployed configurations recorded yet. Select any module above, adjust parameters, and click "Deploy Configuration".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
