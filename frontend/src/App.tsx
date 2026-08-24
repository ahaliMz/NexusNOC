import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import DeviceManagement from './pages/DeviceManagement'
import NetworkConfig from './pages/NetworkConfig'
import Security from './pages/Security'
import Monitoring from './pages/Monitoring'
import AIAssistant from './pages/AIAssistant'
import Automation from './pages/Automation'
import Topology from './pages/Topology'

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
