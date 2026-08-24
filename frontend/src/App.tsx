import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.tsx'
import Dashboard from './pages/Dashboard.tsx'
import DeviceManagement from './pages/DeviceManagement.tsx'
import NetworkConfig from './pages/NetworkConfig.tsx'
import Security from './pages/Security.tsx'
import Monitoring from './pages/Monitoring.tsx'
import AIAssistant from './pages/AIAssistant.tsx'
import Automation from './pages/Automation.tsx'
import Topology from './pages/Topology.tsx'

function App() {
  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/devices" element={<DeviceManagement />} />
          <Route path="/network" element={<NetworkConfig />} />
          <Route path="/topology" element={<Topology />} />
          <Route path="/security" element={<Security />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/ai" element={<AIAssistant />} />
          <Route path="/automation" element={<Automation />} />
        </Routes>
      </Layout>
    </Router>
  )
}

export default App
