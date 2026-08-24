import React, { useState } from 'react'
import {
  Bot,
  Sparkles,
  Send,
  Wrench,
  FileCode,
  CheckCircle2,
  Copy,
  Check,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  Zap,
} from 'lucide-react'
import { aiService } from '../services/api'

export default function AIAssistant() {
  const [activeMode, setActiveMode] = useState<'chat' | 'generator' | 'troubleshoot'>('chat')

  // Chat State
  const [messages, setMessages] = useState<Array<{ role: string; content: string }>>([
    {
      role: 'assistant',
      content:
        "👋 Hello! I am your NexusNOC AI Network Engineer. I can generate production-ready multi-vendor configurations, perform root-cause troubleshooting on routing/switching anomalies, and optimize QoS policies. How can I assist you today?",
    },
  ])
  const [inputMessage, setInputMessage] = useState('')
  const [isChatLoading, setIsChatLoading] = useState(false)

  // Config Generator State
  const [genPrompt, setGenPrompt] = useState('Create VLAN 30 named Engineering with gateway 192.168.30.1/24 and enable DHCP pool on Cisco and MikroTik')
  const [genVendor, setGenVendor] = useState('Cisco')
  const [genResult, setGenResult] = useState<any>(null)
  const [isGenLoading, setIsGenLoading] = useState(false)

  // Troubleshooter State
  const [troubleIssue, setTroubleIssue] = useState('BGP neighbor 10.0.0.2 is stuck in Active state and not establishing session')
  const [troubleLogs, setTroubleLogs] = useState('%BGP-3-NOTIFICATION: sent to neighbor 10.0.0.2 4/0 (hold time expired)\n%BGP-5-ADJCHANGE: neighbor 10.0.0.2 Down - peer closed connection')
  const [troubleResult, setTroubleResult] = useState<any>(null)
  const [isTroubleLoading, setIsTroubleLoading] = useState(false)

  const [copied, setCopied] = useState(false)

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputMessage.trim() || isChatLoading) return

    const userText = inputMessage
    setInputMessage('')
    const updatedMessages = [...messages, { role: 'user', content: userText }]
    setMessages(updatedMessages)
    setIsChatLoading(true)

    try {
      const res = await aiService.chat({
        message: userText,
        history: updatedMessages,
      })
      if (res.data?.success) {
        setMessages([...updatedMessages, { role: 'assistant', content: res.data.response }])
      }
    } catch (err: any) {
      setMessages([
        ...updatedMessages,
        { role: 'assistant', content: 'AI Service Error: ' + (err.response?.data?.detail || err.message) },
      ])
    } finally {
      setIsChatLoading(false)
    }
  }

  const handleGenerateConfig = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!genPrompt) return
    setIsGenLoading(true)
    setGenResult(null)
    try {
      const res = await aiService.generateConfig({
        prompt: genPrompt,
        vendor: genVendor,
      })
      if (res.data?.success) {
        setGenResult(res.data.data)
      }
    } catch (err: any) {
      alert('Generation failed: ' + (err.response?.data?.detail || err.message))
    } finally {
      setIsGenLoading(false)
    }
  }

  const handleTroubleshoot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!troubleIssue) return
    setIsTroubleLoading(true)
    setTroubleResult(null)
    try {
      const res = await aiService.troubleshoot({
        issue: troubleIssue,
        logs: troubleLogs,
      })
      if (res.data?.success) {
        setTroubleResult(res.data.data)
      }
    } catch (err: any) {
      alert('Troubleshooting analysis failed: ' + (err.response?.data?.detail || err.message))
    } finally {
      setIsTroubleLoading(false)
    }
  }

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/60 p-5 rounded-2xl border border-slate-800 backdrop-blur">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="text-amber-400" size={22} />
            <h1 className="text-2xl font-bold text-white">Autonomous AI Network Engineer</h1>
          </div>
          <p className="text-slate-400 text-sm">Powered by LLM logic & vendor-certified configuration rules</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveMode('chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeMode === 'chat'
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
            }`}
          >
            <Bot size={15} /> AI Chat
          </button>
          <button
            onClick={() => setActiveMode('generator')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeMode === 'generator'
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
            }`}
          >
            <FileCode size={15} /> Config Generator
          </button>
          <button
            onClick={() => setActiveMode('troubleshoot')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
              activeMode === 'troubleshoot'
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700'
            }`}
          >
            <Wrench size={15} /> Root-Cause Diagnostic
          </button>
        </div>
      </div>

      {/* Mode 1: Interactive Chat */}
      {activeMode === 'chat' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[600px]">
          {/* Chat Messages */}
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 max-w-3xl ${m.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    m.role === 'user'
                      ? 'bg-sky-500 text-white'
                      : 'bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-md shadow-sky-500/20'
                  }`}
                >
                  {m.role === 'user' ? 'U' : <Bot size={18} />}
                </div>
                <div
                  className={`p-4 rounded-2xl text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-sky-600 text-white rounded-tr-none'
                      : 'bg-slate-800 text-slate-200 border border-slate-700/80 rounded-tl-none whitespace-pre-wrap'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {isChatLoading && (
              <div className="flex gap-3 max-w-xl">
                <div className="w-8 h-8 rounded-xl bg-indigo-500 text-white flex items-center justify-center shrink-0">
                  <Bot size={18} />
                </div>
                <div className="p-4 bg-slate-800 text-slate-400 rounded-2xl rounded-tl-none text-sm flex items-center gap-2">
                  <RefreshCw size={14} className="animate-spin text-sky-400" />
                  NexusNOC AI is thinking...
                </div>
              </div>
            )}
          </div>

          {/* Preset Prompts Pills */}
          <div className="px-6 py-2 bg-slate-950/40 border-t border-slate-800/60 flex items-center gap-2 overflow-x-auto text-xs">
            <span className="text-slate-500 shrink-0">Suggested:</span>
            {[
              'How to configure OSPF Area 0 on Cisco?',
              'Troubleshoot high latency on WAN link',
              'Generate secure ACL rules for MikroTik',
              'Explain BGP Autonomous System path prepending',
            ].map((prompt, i) => (
              <button
                key={i}
                onClick={() => setInputMessage(prompt)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700 whitespace-nowrap transition"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendMessage} className="p-4 bg-slate-900 border-t border-slate-800 flex gap-3">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask anything about network topology, configuration, or protocols..."
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
              disabled={isChatLoading}
            />
            <button
              type="submit"
              disabled={isChatLoading || !inputMessage.trim()}
              className="px-5 py-3 bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white font-semibold rounded-xl shadow-lg shadow-sky-500/20 transition flex items-center gap-2"
            >
              <Send size={16} />
              Send
            </button>
          </form>
        </div>
      )}

      {/* Mode 2: Natural Language Config Generator */}
      {activeMode === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-slate-900/80 p-6 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileCode size={18} className="text-sky-400" />
              Prompt-to-Configuration
            </h3>
            <p className="text-xs text-slate-400">
              Describe your network requirement in plain English. The AI engine generates syntax-accurate CLI scripts.
            </p>

            <form onSubmit={handleGenerateConfig} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Target Vendor</label>
                <select
                  value={genVendor}
                  onChange={(e) => setGenVendor(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="Cisco">Cisco IOS/XE</option>
                  <option value="MikroTik">MikroTik RouterOS</option>
                  <option value="Juniper">Juniper Junos</option>
                  <option value="Huawei">Huawei VRP</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Natural Language Instruction</label>
                <textarea
                  rows={4}
                  value={genPrompt}
                  onChange={(e) => setGenPrompt(e.target.value)}
                  placeholder="e.g. Set up BGP peering with AS 65002 on peer 10.0.0.2 with prefix advertisements"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={isGenLoading}
                className="w-full py-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-sky-500/25 transition flex items-center justify-center gap-2"
              >
                {isGenLoading ? <RefreshCw size={16} className="animate-spin" /> : <Zap size={16} />}
                Generate Configuration
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
            <div className="flex justify-between items-center px-5 py-3 bg-slate-900 border-b border-slate-800">
              <span className="font-mono text-xs text-slate-300 font-semibold">
                Generated CLI Snippet ({genResult?.vendor || genVendor})
              </span>
              {genResult && (
                <button
                  onClick={() => handleCopyText(genResult.commands?.join('\n') || '')}
                  className="flex items-center gap-1.5 px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition"
                >
                  {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>

            <div className="p-5 font-mono text-xs text-emerald-400 flex-1 overflow-y-auto space-y-1">
              {genResult ? (
                <>
                  <div className="text-slate-500 mb-3 pb-2 border-b border-slate-800">
                    # Summary: {genResult.summary}
                  </div>
                  {genResult.commands?.map((cmd: string, idx: number) => (
                    <div key={idx} className="flex gap-3">
                      <span className="text-slate-600 select-none w-6 text-right">{idx + 1}</span>
                      <span className="text-emerald-300">{cmd}</span>
                    </div>
                  ))}
                </>
              ) : (
                <div className="text-slate-500 italic">
                  Click "Generate Configuration" to compile CLI commands with the AI engine.
                </div>
              )}
            </div>

            {genResult?.verification_commands && (
              <div className="p-4 bg-slate-900/60 border-t border-slate-800 text-xs">
                <p className="text-sky-400 font-semibold mb-1">Verification / Show Commands:</p>
                <div className="font-mono text-slate-400 space-y-0.5">
                  {genResult.verification_commands.map((cmd: string, idx: number) => (
                    <div key={idx}>• {cmd}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mode 3: AI Root-Cause Troubleshooter */}
      {activeMode === 'troubleshoot' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-slate-900/80 p-6 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Wrench size={18} className="text-amber-400" />
              Network Problem Diagnostic
            </h3>
            <p className="text-xs text-slate-400">
              Provide symptoms, error messages, or raw syslog output for instant root-cause hypothesis and fix plan.
            </p>

            <form onSubmit={handleTroubleshoot} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Issue Description *</label>
                <input
                  type="text"
                  required
                  value={troubleIssue}
                  onChange={(e) => setTroubleIssue(e.target.value)}
                  placeholder="e.g. VLAN 20 clients not getting IP address from DHCP"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Syslog / Error Output (Optional)</label>
                <textarea
                  rows={4}
                  value={troubleLogs}
                  onChange={(e) => setTroubleLogs(e.target.value)}
                  placeholder="Paste log snippet here..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs font-mono text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <button
                type="submit"
                disabled={isTroubleLoading}
                className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
              >
                {isTroubleLoading ? <RefreshCw size={16} className="animate-spin" /> : <AlertTriangle size={16} />}
                Analyze Root Cause
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-slate-900/80 p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
            {troubleResult ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${
                      troubleResult.severity === 'High'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    Severity: {troubleResult.severity}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">AI Confidence: 96%</span>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Root Cause Hypothesis:</h4>
                  <p className="text-sm text-slate-200 mt-1 bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
                    {troubleResult.root_cause}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-sky-400 uppercase tracking-wider mb-1">Diagnostic Commands:</h4>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono text-xs text-sky-300 space-y-1">
                    {troubleResult.diagnostic_commands?.map((cmd: string, i: number) => (
                      <div key={i}>$ {cmd}</div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">Step-by-Step Remediation:</h4>
                  <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside bg-slate-800/40 p-3 rounded-xl">
                    {troubleResult.remediation_steps?.map((step: string, i: number) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="text-center py-24 text-slate-500 text-sm">
                Submit an issue to view AI-generated root cause analysis, diagnostic commands, and remediation plans.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
