import { create } from 'zustand'
import { deviceService, monitoringService } from '../services/api'

export interface Device {
  id: string
  ip: string
  hostname?: string
  vendor?: string
  model?: string
  version?: string
  status: 'online' | 'offline' | 'unknown'
  username?: string
  ssh_port?: number
  last_seen?: string
}

interface NetworkStore {
  devices: Device[]
  overview: any
  isLoading: boolean
  activeScanId: string | null
  scanProgress: number
  fetchDevices: () => Promise<void>
  fetchOverview: () => Promise<void>
  setScanId: (id: string | null) => void
  setScanProgress: (progress: number) => void
}

export const useNetworkStore = create<NetworkStore>((set) => ({
  devices: [],
  overview: null,
  isLoading: false,
  activeScanId: null,
  scanProgress: 0,

  fetchDevices: async () => {
    set({ isLoading: true })
    try {
      const res = await deviceService.getAll()
      set({ devices: res.data || [], isLoading: false })
    } catch (e) {
      set({ isLoading: false })
    }
  },

  fetchOverview: async () => {
    try {
      const res = await monitoringService.getOverview()
      if (res.data?.success) {
        set({ overview: res.data.data })
      }
    } catch (e) {
      console.error('Failed to fetch network overview:', e)
    }
  },

  setScanId: (id) => set({ activeScanId: id }),
  setScanProgress: (progress) => set({ scanProgress: progress }),
}))
