export default function Automation() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Automation</h1>
        <button className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-lg">
          New Task
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <AutomationCard title="Scheduled Tasks" count="5" />
        <AutomationCard title="Active Workflows" count="2" />
        <AutomationCard title="Completed (24h)" count="12" />
      </div>

      <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
        <h2 className="text-xl font-semibold mb-4">Recent Tasks</h2>
        <div className="space-y-3">
          <TaskItem name="Backup All Configs" status="completed" />
          <TaskItem name="Check System Health" status="running" />
          <TaskItem name="Update Firmware" status="scheduled" />
        </div>
      </div>
    </div>
  )
}

function AutomationCard({ title, count }: any) {
  return (
    <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
      <p className="text-slate-400 text-sm">{title}</p>
      <p className="text-3xl font-bold text-sky-500 mt-2">{count}</p>
    </div>
  )
}

function TaskItem({ name, status }: any) {
  const statusColors = {
    completed: 'bg-green-500/20 text-green-500',
    running: 'bg-blue-500/20 text-blue-500',
    scheduled: 'bg-slate-500/20 text-slate-400',
  }
  return (
    <div className="flex justify-between items-center p-4 bg-slate-700/50 rounded">
      <p className="font-medium">{name}</p>
      <span className={`px-3 py-1 rounded text-xs ${statusColors[status as keyof typeof statusColors]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    </div>
  )
}
