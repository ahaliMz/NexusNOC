export default function Security() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Security Center</h1>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-xl font-semibold mb-4">Firewall Rules</h2>
          <div className="space-y-3">
            <RuleItem action="Allow" source="any" dest="192.168.1.0/24" />
            <RuleItem action="Deny" source="203.0.113.0/24" dest="any" />
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
          <h2 className="text-xl font-semibold mb-4">Security Audit</h2>
          <div className="space-y-2 text-sm text-slate-300">
            <p>✓ Firewall enabled</p>
            <p>✓ IPS/IDS running</p>
            <p>⚠ Update security certificates</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function RuleItem({ action, source, dest }: any) {
  const actionColor = action === 'Allow' ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
  return (
    <div className="flex justify-between items-center p-3 bg-slate-700/50 rounded">
      <div className="flex-1">
        <p className="text-sm"><span className={`${actionColor} px-2 py-1 rounded text-xs`}>{action}</span></p>
        <p className="text-xs text-slate-400 mt-1">{source} → {dest}</p>
      </div>
    </div>
  )
}
