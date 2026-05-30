"use client";
import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';

export default function Dashboard() {
  const [inputValue, setInputValue] = useState('');
  const [parsedLog, setParsedLog] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<any>({ db_size: '0.00 KB', total_assets: 0, high_priority: 0 });
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [isLoading, setIsLoading] = useState(false);

  // Callsign & Dark Mode Preference States
  const [profileName, setProfileName] = useState('Explorer');
  const [darkMode, setDarkMode] = useState(false);
  const [uptime, setUptime] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (action: string) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    setLogs(prev => [`[${timeStr}] ${action}`, ...prev].slice(0, 4));
  };

  const refreshData = async () => {
    try {
      const logRes = await fetch('http://127.0.0.1:8000/api/entries');
      const logData = await logRes.json();
      if (logData.status === 'success') setParsedLog(logData.data);

      const telRes = await fetch('http://127.0.0.1:8000/api/telemetry');
      const telData = await telRes.json();
      setTelemetry(telData);
    } catch (e) {
      console.error("Data sync offline:", e);
    }
  };

  // Preference initialization and poll loops
  useEffect(() => {
    refreshData();
    addLog("VFS PERSISTENT LEDGER CONNECTED");

    if (typeof window !== 'undefined') {
      const savedName = localStorage.getItem('gravity_username');
      if (savedName) setProfileName(savedName);

      const savedDarkMode = localStorage.getItem('gravity_dark_mode') === 'true';
      setDarkMode(savedDarkMode);
      if (savedDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }

    const interval = setInterval(refreshData, 3000); // Live sync polling loop
    const uptimeTimer = setInterval(() => setUptime(prev => prev + 1), 1000); // Ticking monitor

    return () => {
      clearInterval(interval);
      clearInterval(uptimeTimer);
    };
  }, []);

  const handleSendCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    setIsLoading(true);

    try {
      await fetch('http://127.0.0.1:8000/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input_text: inputValue }),
      });
      addLog(`POST /api/entries - DISPATCHED: "${inputValue.slice(0, 15)}${inputValue.length > 15 ? '...' : ''}"`);
      setInputValue('');
      await refreshData();
    } catch (err) {
      addLog(`ERR: TRANSACTION FAILED`);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await fetch(`http://127.0.0.1:8000/api/entries/${id}`, { method: 'DELETE' });
      addLog(`DEL /api/entries/${id} - SCRUBBED`);
      refreshData();
    } catch (e) {
      addLog(`ERR: SCRUB TRANSACTION FAILURE`);
      console.error(e);
    }
  };

  const handleToggleDarkMode = () => {
    const newVal = !darkMode;
    setDarkMode(newVal);
    localStorage.setItem('gravity_dark_mode', String(newVal));
    if (newVal) {
      document.documentElement.classList.add('dark');
      addLog("SYS: DARK ACCENT CONFIG FLIPPED ON");
    } else {
      document.documentElement.classList.remove('dark');
      addLog("SYS: DARK ACCENT CONFIG FLIPPED OFF");
    }
  };

  const handleClearDatabase = async () => {
    if (!confirm("Wipe entire database?")) return;
    try {
      await fetch('http://127.0.0.1:8000/api/entries/clear', { method: 'POST' });
      addLog("SYS: DATABASE PERSISTENCE PURGED");
      await refreshData();
    } catch (e) {
      console.error(e);
    }
  };

  const formatUptime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s}s`;
  };

  const taskCards = parsedLog.filter(e => e.entry_type === 'task');
  const journalCards = parsedLog.filter(e => e.entry_type === 'journal');

  return (
    <div className="w-full h-screen grid grid-cols-[18%_54%_28%] bg-[#F4F3EF] overflow-hidden text-black font-sans">

      {/* COLUMN 1: Sidebar Control Unit */}
      <div className="h-full">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>

      {/* COLUMN 2: Core Matrix Canvas Workspace */}
      <main className="h-full border-r-[3px] border-black p-6 overflow-y-auto flex flex-col gap-6">

        {/* Top Branding Panel Box */}
        <div className="bg-[#FCE22A] border-[3px] border-black p-6 shadow-[4px_4px_0px_0px_#000000] select-none">
          <h1 className="font-mono font-black text-2xl mb-1">Good morning, {profileName}!</h1>
          <p className="font-mono text-xs font-bold uppercase text-gray-700">SEGMENT ROUTING: <span className="underline">{activeTab}</span></p>
        </div>

        {/* Live Command Line Input Box (Hidden on Telemetry/Settings workspace) */}
        {activeTab !== 'Telemetry' && activeTab !== 'Settings' && (
          <form onSubmit={handleSendCommand} className="relative">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isLoading}
              placeholder={activeTab === 'Journals' ? 'Type /journal [log] to log here...' : '/coffee was great today'}
              className="w-full bg-white border-[3px] border-black p-4 font-mono font-bold shadow-[4px_4px_0px_0px_#000000] focus:outline-none placeholder:text-gray-400 text-sm disabled:opacity-50"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[10px] text-gray-400 uppercase font-bold tracking-wider pointer-events-none select-none">
              ⏎ Enter to Dispatch
            </span>
          </form>
        )}

        {/* Dynamic Workspace views based on Routing tab */}
        <div className="flex-grow flex flex-col gap-6">
          
          {/* TWO-COLUMN TASK GRID SECTION */}
          {(activeTab === 'Dashboard' || activeTab === 'Tasks') && (
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b-[3px] border-black pb-1 select-none">
                <h2 className="font-mono font-black text-xs uppercase tracking-wider">Active Tasks Stream (Two-Column)</h2>
                <span className="bg-black text-white px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">{taskCards.length} Logged</span>
              </div>

              {taskCards.length === 0 ? (
                <div className="border-[3px] border-dashed border-black/30 p-10 text-center font-mono text-xs text-gray-400 bg-white">
                  No active tasks. Add one above!
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {taskCards.map(item => (
                    <div key={item.id} className="bg-[#FCE22A] border-[3px] border-black p-4 shadow-[4px_4px_0px_0px_#000000] relative flex flex-col justify-between h-36 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#000000] transition-all">
                      <button onClick={() => handleDelete(item.id)} className="absolute top-2 right-2 font-mono text-xs font-black border border-black w-5 h-5 bg-white flex items-center justify-center shadow-[1px_1px_0px_0px_#000000] hover:bg-red-400 transition-all select-none">✕</button>
                      <div>
                        <span className="font-mono text-[9px] font-black tracking-widest uppercase bg-black text-white px-1.5 py-0.5 select-none">TASK</span>
                        <h4 className="font-mono font-black text-sm mt-2 leading-tight line-clamp-2 select-text">{item.title}</h4>
                      </div>
                      <div className="font-mono text-[10px] text-gray-700 space-y-0.5 border-t border-black/10 pt-2 flex justify-between items-center select-none">
                        <p>Priority: <span className="font-bold text-black">{item.priority}</span></p>
                        {item.scheduled_time && <p>⏰ {item.scheduled_time.includes('T') ? new Date(item.scheduled_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : item.scheduled_time}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STACKED JOURNAL LOGSTREAM SECTION */}
          {(activeTab === 'Dashboard' || activeTab === 'Journals') && (
            <div className="space-y-3 mt-2">
              <div className="flex justify-between items-center border-b-[3px] border-black pb-1 select-none">
                <h2 className="font-mono font-black text-xs uppercase tracking-wider">Workspace Journal Stream (Stacked)</h2>
                <span className="bg-black text-white px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider">{journalCards.length} Logged</span>
              </div>

              {journalCards.length === 0 ? (
                <div className="border-[3px] border-dashed border-black/30 p-10 text-center font-mono text-xs text-gray-400 bg-white">
                  No logs. Type "/journal [log]" to write.
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {journalCards.map(item => (
                    <div key={item.id} className="bg-white border-[3px] border-black p-4 shadow-[4px_4px_0px_0px_#000000] relative min-h-[90px] flex flex-col justify-between hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-[2px_2px_0px_0px_#000000] transition-all">
                      <button onClick={() => handleDelete(item.id)} className="absolute top-3 right-3 font-mono text-xs font-black border border-black w-5 h-5 bg-white flex items-center justify-center shadow-[1px_1px_0px_0px_#000000] hover:bg-red-400 transition-all select-none">✕</button>
                      <div>
                        <span className="font-mono text-[9px] font-black tracking-widest uppercase bg-gray-200 text-black px-1.5 py-0.5 border border-black select-none">JOURNAL</span>
                        <h4 className="font-mono font-black text-base mt-2 select-text">{item.title}</h4>
                        {item.content && <p className="font-mono text-xs text-gray-500 mt-1 italic select-text">"{item.content}"</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TELEMETRY WORKSPACE VIEW */}
          {activeTab === 'Telemetry' && (
            <div className="space-y-6" id="tab-telemetry-view">
              <div className="bg-white border-[3px] border-black p-5 shadow-[4px_4px_0px_0px_#000000]">
                <h3 className="font-mono font-black text-sm border-b border-black pb-2 mb-4 select-none">PERSISTENCE STORAGE TELEMETRY</h3>
                <div className="grid grid-cols-3 gap-4 text-xs font-mono select-none">
                  <div className="border-2 border-black p-3 bg-[#CCFFCC]">
                    <div className="text-zinc-600 font-bold">TOTAL ASSETS</div>
                    <div className="text-xl font-black mt-1 text-black">{telemetry.total_assets}</div>
                  </div>
                  <div className="border-2 border-black p-3 bg-[#FCE22A]">
                    <div className="text-zinc-600 font-bold">HIGH PRIORITY</div>
                    <div className="text-xl font-black mt-1 text-black">{telemetry.high_priority}</div>
                  </div>
                  <div className="border-2 border-black p-3 bg-white">
                    <div className="text-zinc-600 font-bold">DATABASE FILE SIZE</div>
                    <div className="text-xl font-black mt-1 text-black">{telemetry.db_size}</div>
                  </div>
                </div>
              </div>

              {/* Simulated latency visual graph */}
              <div className="bg-white border-[3px] border-black p-5 shadow-[4px_4px_0px_0px_#000000]">
                <h3 className="font-mono font-black text-sm border-b border-black pb-2 mb-4 select-none">SAMPLE LATENCY HISTORY (LAST 10 TRANSACTIONS)</h3>
                <div className="h-28 flex items-end gap-2.5 px-2 border-b border-black/10 select-none">
                  {[3.2, 1.8, 6.5, 2.1, 4.0, 9.8, 5.0, 1.5, 7.2, 2.8].map((val, idx) => {
                    const pct = (val / 12) * 100;
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                        <span className="font-mono text-[8px] text-gray-500">{val.toFixed(1)}ms</span>
                        <div 
                          style={{ height: `${pct}%` }} 
                          className={`w-full border-2 border-black shadow-[1.5px_1.5px_0px_0px_#000000]
                            ${val > 8 ? 'bg-red-400' : val > 4 ? 'bg-[#FCE22A]' : 'bg-[#CCFFCC]'}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS WORKSPACE VIEW */}
          {activeTab === 'Settings' && (
            <div className="space-y-6" id="tab-settings-view">
              <div className="bg-white border-[3px] border-black p-5 shadow-[4px_4px_0px_0px_#000000]">
                <h3 className="font-mono font-black text-sm border-b border-black pb-2 mb-4 select-none">EXPLORER METADATA</h3>
                <div className="flex flex-col gap-2">
                  <label htmlFor="callsign-input" className="font-mono font-bold text-[10px] text-gray-500 uppercase">IDENTIFIER CALLSIGN:</label>
                  <input 
                    id="callsign-input"
                    type="text" 
                    value={profileName} 
                    onChange={(e) => {
                      setProfileName(e.target.value);
                      localStorage.setItem('gravity_username', e.target.value);
                    }}
                    placeholder="Enter Callsign..."
                    className="bg-white border-2 border-black p-3 font-mono text-sm focus:outline-none focus:translate-x-[1px] focus:translate-y-[1px] focus:shadow-none transition-all shadow-[2.5px_2.5px_0px_0px_#000000]"
                  />
                </div>
              </div>

              <div className="bg-white border-[3px] border-black p-5 shadow-[4px_4px_0px_0px_#000000]">
                <h3 className="font-mono font-black text-sm border-b border-black pb-2 mb-4 select-none">VISUAL INTERFACE SYSTEM</h3>
                <div className="flex justify-between items-center select-none">
                  <span className="font-mono text-xs font-bold text-gray-600">NEO-BRUTALIST DARK SYSTEM:</span>
                  <button
                    onClick={handleToggleDarkMode}
                    className={`font-mono font-black text-xs py-2.5 px-5 border-2 border-black shadow-[2.5px_2.5px_0px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all
                      ${darkMode ? 'bg-[#FCE22A] text-black' : 'bg-black text-white'}`}
                  >
                    {darkMode ? 'ON (DARK)' : 'OFF (LIGHT)'}
                  </button>
                </div>
              </div>

              <div className="bg-white border-[3px] border-black p-5 shadow-[4px_4px_0px_0px_#000000]">
                <h3 className="font-mono font-black text-sm border-b border-black pb-2 text-red-500 mb-4 select-none">DESTRUCTION CONSOLE</h3>
                <p className="font-mono text-xs text-gray-500 mb-4">Warning: Clear transaction wipes all database tables. This reset is structural and cannot be undone.</p>
                <button
                  id="purge-db-btn"
                  onClick={handleClearDatabase}
                  className="w-full bg-red-400 text-black font-mono font-black py-3 border-[3px] border-black shadow-[4px_4px_0px_0px_#000000] hover:bg-red-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all text-center text-xs uppercase"
                >
                  PURGE SQLITE STORAGE ENGINE
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* COLUMN 3: Cybernetic Matrix Green Terminal Panel */}
      <aside className="h-full bg-[#000000] text-[#4AF626] p-5 font-mono text-xs flex flex-col justify-between overflow-y-auto border-l-[3px] border-black">
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-[#4AF626]/20 pb-2 select-none">
            <span className="font-black text-sm">&gt;_ [SYS_MONITOR_CORE]</span>
            <span className="text-[10px] bg-[#4AF626] text-black font-bold px-1.5 py-0.5 tracking-wider rounded-xs animate-pulse">ONLINE</span>
          </div>

          <div className="border border-[#4AF626]/30 p-3 space-y-2.5 bg-zinc-950/50 select-none">
            <p className="text-[#4AF626]/70 font-bold border-b border-[#4AF626]/20 pb-1">● HARDWARE TELEMETRY</p>
            <div className="flex justify-between"><span className="text-zinc-500">STORAGE NODE:</span><span>SQLITE_LOCAL</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">DB SIZE:</span><span>{telemetry.db_size}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">UPTIME:</span><span>{formatUptime(uptime)}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">HEALTH STATE:</span><span className="font-black text-white bg-green-700 px-1">SYSTEM OK - ALIGNED</span></div>
          </div>

          <div className="border border-[#4AF626]/30 p-3 space-y-3 bg-zinc-950/50 select-none">
            <p className="text-[#4AF626]/70 font-bold border-b border-[#4AF626]/20 pb-1">● PIPELINE DIAGNOSTICS</p>
            <div className="flex justify-between"><span className="text-zinc-500">TOTAL ASSETS:</span><span className="font-bold text-white">{telemetry.total_assets}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">HIGH PRIORITY:</span><span className="font-bold text-white">{telemetry.high_priority}</span></div>

            <div className="space-y-1.5 pt-2 border-t border-[#4AF626]/10">
              <span className="text-zinc-500 block text-[10px]">CORE ENERGY LEVEL:</span>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-zinc-900 border border-[#4AF626]/30 h-3 p-0.5 flex">
                  <div className="bg-[#4AF626] h-full w-[85%]"></div>
                </div>
                <span className="text-[10px]">85%</span>
              </div>
            </div>
          </div>

          <div className="border border-[#4AF626]/30 p-3 space-y-2 bg-zinc-950/50 min-h-[105px] select-text">
            <p className="text-[#4AF626]/70 font-bold border-b border-[#4AF626]/20 pb-1 flex items-center justify-between select-none">
              <span>● CONSOLE LOGS</span>
              <span className="inline-block w-1.5 h-3 bg-[#4AF626] animate-pulse"></span>
            </p>
            {logs.length === 0 ? (
              <p className="text-zinc-500 italic text-[10px] mt-1 select-none">[Listening for API metrics stream...]</p>
            ) : (
              <div className="flex flex-col gap-1 mt-1 text-[10px] text-green-400 leading-tight">
                {logs.map((log, index) => (
                  <div key={index} className="truncate">{log}</div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

    </div>
  );
}