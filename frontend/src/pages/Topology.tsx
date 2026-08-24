import React, { useState } from 'react'
import {
  Network,
  Server,
  Globe,
  Shield,
  Wifi,
  Laptop,
  CheckCircle2,
  AlertCircle,
  Layers,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useNetworkStore } from '../store/deviceStore'

interface TopologyNode {
  id: string
  name: string
  type: 'wan' | 'firewall' | 'router' | 'switch' | 'ap' | 'server'
  ip: string
  vendor: string
  status: 'online' | 'warning' | 'offline'
  x: number
  y: number
  connections: string[]
}

const INITIAL_NODES: TopologyNode[] = [
  { id: 'wan', name: 'ISP Gateway (WAN)', type: 'wan', ip: '203.0.113.1', vendor: 'Fiber Uplink', status: 'online', x: 450, y: 40, connections: ['fw1'] },
  { id: 'fw1', name: 'HQ-FortiGate-60F', type: 'firewall', ip: '192.168.1.254', vendor: 'Fortinet', status: 'online', x: 450, y: 140, connections: ['r1', 'r2'] },
  { id: 'r1', name: 'Core-Cisco-C9300', type: 'router', ip: '192.168.1.1', vendor: 'Cisco', status: 'online', x: 300, y: 260, connections: ['sw1', 'sw2'] },
  { id: 'r2', name: 'MikroTik-CCR2004', type: 'router', ip: '192.168.1.2', vendor: 'MikroTik', status: 'online', x: 600, y: 260, connections: ['sw2', 'ap1'] },
  { id: 'sw1', name: 'Dist-Switch-01', type: 'switch', ip: '192.168.10.2', vendor: 'Cisco', status: 'online', x: 200, y: 400, connections: ['srv1'] },
  { id: 'sw2', name: 'Dist-Switch-02', type: 'switch', ip: '192.168.20.2', vendor: 'Juniper', status: 'online', x: 450, y: 400, connections: ['srv2'] },
  { id: 'ap1', name: 'UniFi-AP-Pro', type: 'ap', ip: '192.168.30.2', vendor: 'Ubiquiti', status: 'online', x: 700, y: 400, connections: [] },
  { id: 'srv1', name: 'App-Cluster-01', type: 'server', ip: '192.168.10.50', vendor: 'Dell Linux', status: 'online', x: 200, y: 520, connections: [] },
  { id: 'srv2', name: 'Storage-SAN', type: 'server', ip: '192.168.20.100', vendor: 'Synology', status: 'warning', x: 450, y: 520, connections: [] },
]

export default function Topology() {
  const [nodes, setNodes] = useState<TopologyNode[]>(INITIAL_NODES)
  const [selectedNode, setSelectedNode] = useState<TopologyNode | null>(INITIAL_NODES[2])
  const [zoom, setZoom] = useState(1)

  const getNodeIcon = (type: string) => {
    switch (type) {
      case 'wan':
        return <Globe size={20} className="text-sky-400" />
      case 'firewall':
        return <Shield size={20} className="text-rose-400" />
      case 'router':
        return <Server size={20} className="text-indigo-400" />
      case 'switch':
        return <Network size={20} className="text-emerald-400" />
      case 'ap':
        return <Wifi size={20} className="text-amber-400" />
      default:
        return <Laptop size={20} className="text-slate-400" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur">
        <div>
          <h1 className="text-2xl font-bold text-white">Visual Network Topology Map</h1>
          <p className="text-slate-400 text-sm">Dynamic physical and logical interconnection graph</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom((prev) => Math.min(prev + 0.1, 1.4))}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition"
            title="Zoom In"
          >
            <ZoomIn size={16} />
          </button>
          <button
            onClick={() => setZoom((prev) => Math.max(prev - 0.1, 0.7))}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition"
            title="Zoom Out"
          >
            <ZoomOut size={16} />
          </button>
          <span className="text-xs font-mono text-slate-400 px-2 py-1 bg-slate-800 rounded-lg">
            {Math.round(zoom * 100)}%
          </span>
        </div>
      </div>

      {/* Topology Canvas & Node Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SVG Interactive Canvas */}
        <div className="lg:col-span-8 bg-slate-950 border border-slate-800 rounded-2xl p-4 overflow-hidden relative shadow-2xl min-h-[580px] flex items-center justify-center">
          <svg
            viewBox="0 0 900 600"
            className="w-full h-full select-none"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
          >
            {/* Draw Links */}
            {nodes.map((source) =>
              source.connections.map((targetId) => {
                const target = nodes.find((n) => n.id === targetId)
                if (!target) return null
                return (
                  <g key={`${source.id}-${target.id}`}>
                    <line
                      x1={source.x}
                      y1={source.y + 20}
                      x2={target.x}
                      y2={target.y - 20}
                      stroke="#334155"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                    />
                    <circle
                      cx={(source.x + target.x) / 2}
                      cy={(source.y + target.y) / 2}
                      r="3"
                      fill="#0ea5e9"
                      className="animate-pulse"
                    />
                  </g>
                )
              })
            )}

            {/* Draw Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNode?.id === node.id
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedNode(node)}
                  className="cursor-pointer group"
                >
                  <rect
                    x="-75"
                    y="-28"
                    width="150"
                    height="56"
                    rx="14"
                    fill={isSelected ? '#0f172a' : '#1e293b'}
                    stroke={isSelected ? '#0ea5e9' : '#334155'}
                    strokeWidth={isSelected ? '2.5' : '1.5'}
                    className="transition-all duration-200 shadow-lg"
                  />
                  <circle
                    cx="55"
                    cy="-14"
                    r="4"
                    fill={node.status === 'online' ? '#10b981' : node.status === 'warning' ? '#f59e0b' : '#f43f5e'}
                  />
                  <text
                    x="0"
                    y="-4"
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="11"
                    fontWeight="bold"
                  >
                    {node.name}
                  </text>
                  <text
                    x="0"
                    y="14"
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontFamily="monospace"
                  >
                    {node.ip}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Node Inspector Panel */}
        <div className="lg:col-span-4 bg-slate-900/80 p-6 rounded-2xl border border-slate-800 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers size={18} className="text-sky-400" />
              Node Inspector
            </h3>
            {selectedNode && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {selectedNode.status.toUpperCase()}
              </span>
            )}
          </div>

          {selectedNode ? (
            <div className="space-y-4 text-sm">
              <div className="flex items-center gap-3 p-3 bg-slate-800/80 rounded-xl border border-slate-700">
                <div className="p-2.5 bg-slate-900 rounded-xl">{getNodeIcon(selectedNode.type)}</div>
                <div>
                  <h4 className="font-bold text-white">{selectedNode.name}</h4>
                  <p className="text-xs text-slate-400">{selectedNode.vendor} – {selectedNode.type.toUpperCase()}</p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2.5 bg-slate-800/40 rounded-lg">
                  <span className="text-slate-400">Management IP:</span>
                  <span className="font-mono text-sky-400 font-semibold">{selectedNode.ip}</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-800/40 rounded-lg">
                  <span className="text-slate-400">Uplink Status:</span>
                  <span className="text-emerald-400 font-medium">10 Gbps SFP+ Link (Up)</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-800/40 rounded-lg">
                  <span className="text-slate-400">Active Routing:</span>
                  <span className="text-slate-200">OSPF Area 0, BGP AS 65001</span>
                </div>
                <div className="flex justify-between p-2.5 bg-slate-800/40 rounded-lg">
                  <span className="text-slate-400">VLANs Trunked:</span>
                  <span className="text-slate-200">VLAN 10, 20, 30, 99 (Mgmt)</span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <a
                  href="/network"
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-sky-400 text-xs font-semibold rounded-xl text-center block transition border border-slate-700"
                >
                  Open Network Config Wizard →
                </a>
                <a
                  href="/devices"
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl text-center block transition border border-slate-700"
                >
                  View Device Diagnostics →
                </a>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-10 text-center">Click any node on the canvas to inspect telemetry and interconnections.</p>
          )}
        </div>
      </div>
    </div>
  )
}
