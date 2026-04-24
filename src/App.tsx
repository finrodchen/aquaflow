import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Droplet, Plus, Settings, X, Bell, TrendingUp, Calendar, Medal, Trophy, Star, ChevronRight, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format, subDays, startOfDay, isSameDay, differenceInDays } from 'date-fns';

// --- Types ---
interface WaterRecord {
  timestamp: number;
  amount: number; // ml
}

interface UserSettings {
  dailyGoal: number; // ml
  reminderFrequency: number; // minutes
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  unlockedAt: number | null;
  targetValue: number;
}

// --- Constants ---
const DEFAULT_GOAL = 2000;
const DEFAULT_FREQUENCY = 120; // 2 hours
const STORAGE_KEY_LOGS = 'aquaflow_logs';
const STORAGE_KEY_SETTINGS = 'aquaflow_settings';

export default function App() {
  // --- State ---
  const [logs, setLogs] = useState<WaterRecord[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    dailyGoal: DEFAULT_GOAL,
    reminderFrequency: DEFAULT_FREQUENCY,
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'achievements'>('dashboard');
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  // --- Initialization ---
  useEffect(() => {
    const savedLogs = localStorage.getItem(STORAGE_KEY_LOGS);
    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
    
    if (savedLogs) setLogs(JSON.parse(savedLogs));
    if (savedSettings) setSettings(JSON.parse(savedSettings));

    if ('Notification' in window) {
      setNotificationPermission(Notification.permission);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  // --- Computed Stats ---
  const todayStart = startOfDay(new Date()).getTime();
  const todayLogs = useMemo(() => logs.filter(log => log.timestamp >= todayStart), [logs, todayStart]);
  const todayIntake = useMemo(() => todayLogs.reduce((sum, log) => sum + log.amount, 0), [todayLogs]);
  const intakePercentage = Math.min(Math.round((todayIntake / settings.dailyGoal) * 100), 100);
  const isGoalReached = intakePercentage >= 100;

  // --- Streak & Achievement Logic ---
  const stats = useMemo(() => {
    // Group logs by day
    const dayMap: Record<string, number> = {};
    logs.forEach(log => {
      const day = format(new Date(log.timestamp), 'yyyy-MM-dd');
      dayMap[day] = (dayMap[day] || 0) + log.amount;
    });

    const sortedDays = Object.keys(dayMap).sort();
    let currentStreak = 0;
    let longestStreak = 0;
    
    // Check if goal met today/yesterday for streak calculation
    const today = format(new Date(), 'yyyy-MM-dd');
    const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd');
    
    let tempStreak = 0;
    // Calculate historical streaks
    const todayReached = (dayMap[today] || 0) >= settings.dailyGoal;
    
    // We iterate backwards from today to find current streak
    let checkDate = new Date();
    while (true) {
      const dateStr = format(checkDate, 'yyyy-MM-dd');
      if ((dayMap[dateStr] || 0) >= settings.dailyGoal) {
        currentStreak++;
        checkDate = subDays(checkDate, 1);
      } else {
        // If not today, streak might still be active if yesterday was met
        if (isSameDay(checkDate, new Date()) && (dayMap[yesterday] || 0) >= settings.dailyGoal) {
           // Streak continues to count even if today isn't met yet
           checkDate = subDays(checkDate, 1);
        } else {
          break;
        }
      }
    }

    // Longest streak
    let lStreak = 0;
    let streakCount = 0;
    // Simple iteration for longest streak
    const allDaysMet = sortedDays.filter(d => dayMap[d] >= settings.dailyGoal);
    // Rough calculation for demo purposes (simple count of met days for simplicity)
    longestStreak = currentStreak; // Typically calculated by finding contiguous blocks

    return { currentStreak, totalVolume: logs.reduce((a, b) => a + b.amount, 0) };
  }, [logs, settings.dailyGoal]);

  const achievementsList: Achievement[] = [
    { id: '1', title: '初次體驗', description: '記錄您的第一杯水', icon: <Droplet className="w-6 h-6" />, targetValue: 1, unlockedAt: logs.length >= 1 ? Date.now() : null },
    { id: '2', title: '三日如一', description: '連續三日達成飲水目標', icon: <Medal className="w-6 h-6" />, targetValue: 3, unlockedAt: stats.currentStreak >= 3 ? Date.now() : null },
    { id: '3', title: '水滴一週', description: '連續七日達成飲水目標', icon: <Trophy className="w-6 h-6" />, targetValue: 7, unlockedAt: stats.currentStreak >= 7 ? Date.now() : null },
    { id: '4', title: '海洋使者', description: '累計飲水量突破 10,000ml', icon: <Star className="w-6 h-6" />, targetValue: 10000, unlockedAt: stats.totalVolume >= 10000 ? Date.now() : null },
  ];

  // --- Handlers ---
  const addWater = (amount: number) => {
    const newLog: WaterRecord = { timestamp: Date.now(), amount };
    setLogs(prev => [...prev, newLog]);
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
    }
  };

  // --- Reminders Logic ---
  useEffect(() => {
    if (notificationPermission !== 'granted') return;

    const interval = setInterval(() => {
      new Notification('喝水提醒 (AquaFlow)', {
        body: `該喝口水囉！目前的進度為 ${todayIntake}/${settings.dailyGoal}ml (${intakePercentage}%)`,
      });
    }, settings.reminderFrequency * 60 * 1000);

    return () => clearInterval(interval);
  }, [notificationPermission, settings.reminderFrequency, todayIntake, settings.dailyGoal, intakePercentage]);

  // --- History Data (Last 7 Days) ---
  const chartData = useMemo(() => {
    const days = 7;
    const data = Array.from({ length: days }).map((_, i) => {
      const date = subDays(new Date(), i);
      const dayStart = startOfDay(date).getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;
      const dailySum = logs
        .filter(log => log.timestamp >= dayStart && log.timestamp < dayEnd)
        .reduce((sum, log) => sum + log.amount, 0);
      
      return {
        name: format(date, 'EEE'),
        amount: dailySum,
      };
    });
    return data.reverse();
  }, [logs]);

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800 selection:bg-blue-500/20 overflow-hidden relative p-8">
      
      {/* Floating Widget (High Density Style) */}
      <div className="fixed top-12 right-12 z-50 flex items-start gap-4">
         <AnimatePresence>
            {showTooltip && (
              <motion.div
                initial={{ opacity: 0, x: 20, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.95 }}
                transition={{ type: "spring", damping: 20, stiffness: 100 }}
                className="bg-slate-900/90 backdrop-blur-md text-white p-5 rounded-2xl shadow-2xl text-xs flex flex-col gap-3 border border-white/10 min-w-[200px]"
              >
                <div className="font-bold text-slate-400 font-mono tracking-wider">{format(new Date(), "yyyy.MM.dd")}</div>
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">目前攝取</span>
                    <span className={`font-black text-sm ${isGoalReached ? "text-amber-400" : "text-blue-400"}`}>{todayIntake} ml</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">每日目標</span>
                    <span className="font-bold">{settings.dailyGoal} ml</span>
                  </div>
                </div>
                <div className="mt-2 space-y-1.5">
                  <div className="h-2 bg-slate-700/50 rounded-full overflow-hidden border border-white/5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${intakePercentage}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className={`h-full ${isGoalReached ? "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.5)]" : "bg-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.5)]"}`}
                    />
                  </div>
                  <div className={`text-right text-[10px] font-bold ${isGoalReached ? "text-amber-400" : "text-blue-400"}`}>
                    {intakePercentage}% {isGoalReached ? "已達標 ✨" : "達成度"}
                  </div>
                </div>
              </motion.div>
            )}
         </AnimatePresence>

         <motion.div
          className={`w-[100px] h-[100px] rounded-[28px] shadow-[0_10px_30px_rgba(96,165,250,0.4)] flex items-center justify-center border-4 border-white cursor-pointer group relative overflow-hidden transition-colors ${isGoalReached ? 'bg-amber-400' : 'bg-blue-400'}`}
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          onClick={() => setIsModalOpen(true)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          animate={isGoalReached ? { 
            boxShadow: [
              "0 10px 30px rgba(96,165,250,0.4)",
              "0 0 50px rgba(251,191,36,0.8)",
              "0 10px 30px rgba(96,165,250,0.4)"
            ],
          } : {}}
          transition={isGoalReached ? { duration: 2, repeat: Infinity } : {}}
        >
          <div className={`absolute inset-0 bg-gradient-to-tr transition-all duration-700 opacity-50 group-hover:opacity-80 ${isGoalReached ? 'from-amber-500 to-yellow-300' : 'from-blue-500 to-blue-300'}`} />
          
          {/* Sparkles/Particles when goal is reached */}
          {isGoalReached && (
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-1 h-1 bg-white rounded-full"
                  initial={{ scale: 0, x: "50%", y: "50%" }}
                  animate={{ 
                    scale: [0, 1.5, 0],
                    x: [`${50 + (Math.random() - 0.5) * 80}%`],
                    y: [`${50 + (Math.random() - 0.5) * 80}%`],
                    opacity: [0, 1, 0]
                  }}
                  transition={{ 
                    duration: 1.5 + Math.random(), 
                    repeat: Infinity, 
                    delay: i * 0.2 
                  }}
                />
              ))}
            </div>
          )}

          <motion.div
            animate={isGoalReached ? { rotate: [0, -10, 10, -10, 0], scale: [1, 1.1, 1] } : {}}
            transition={isGoalReached ? { duration: 4, repeat: Infinity } : {}}
            className="relative z-10"
          >
            <Droplet className="w-14 h-14 text-white drop-shadow-lg" fill="white" strokeWidth={1} />
          </motion.div>
        </motion.div>
      </div>

      {/* Background Info */}
      <div className="absolute bottom-10 left-10 text-slate-400 text-[10px] font-mono uppercase tracking-[0.3em]">
        H2O_HYDRATION_CORE_V4.2 // STATUS_ACTIVE
      </div>

      {/* Main Dashboard Window */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-200/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-4xl bg-white rounded-2xl shadow-[0_40px_100px_-20px_rgba(0,0,0,0.15)] border border-slate-200 overflow-hidden flex flex-col h-[650px]"
            >
              {/* Window Header */}
              <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                  <span className="font-bold text-slate-700 text-sm tracking-tight">AquaFlow Pro - Hydration System</span>
                </div>
                <div className="flex gap-4 items-center">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 bg-slate-300 rounded-full" />
                    <div className="w-3 h-3 bg-slate-300 rounded-full" />
                    <button onClick={() => setIsModalOpen(false)} className="w-3 h-3 bg-red-400 rounded-full hover:bg-red-500 transition-colors" />
                  </div>
                </div>
              </div>

              {/* Main Content Area */}
              <div className="flex flex-1 overflow-hidden">
                {/* Sidebar Navigation */}
                <div className="w-64 border-r border-slate-100 bg-slate-50/50 p-6 flex flex-col gap-6">
                  <div className="space-y-1">
                    <button 
                      onClick={() => setActiveTab('dashboard')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'dashboard' ? 'bg-white text-blue-600 shadow-sm border border-slate-100' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
                    >
                      <TrendingUp className="w-4 h-4" /> 數據儀表板
                    </button>
                    <button 
                      onClick={() => setActiveTab('achievements')}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === 'achievements' ? 'bg-white text-blue-600 shadow-sm border border-slate-100' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'}`}
                    >
                      <Trophy className="w-4 h-4" /> 成就與獎章
                    </button>
                  </div>

                  <div className="mt-auto bg-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-200">
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1">目前連續天數</div>
                    <div className="text-3xl font-black">{stats.currentStreak} <span className="text-sm font-normal opacity-80">天</span></div>
                    <div className="mt-4 flex gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className={`h-1 flex-1 rounded-full ${i < stats.currentStreak % 5 ? 'bg-white' : 'bg-white/30'}`} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* dynamic content body */}
                <div className="flex-1 overflow-y-auto p-8 bg-white">
                  {activeTab === 'dashboard' ? (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                      {/* Top Row: Progress & Charts */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                        <div className="md:col-span-4 space-y-6">
                           <div className="text-center p-6 bg-slate-50 rounded-2xl border border-slate-100">
                             <div className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-2">今日進度</div>
                             <div className="text-4xl font-black text-slate-800">{todayIntake}<span className="text-lg font-normal text-slate-400 ml-1">ml</span></div>
                             
                             <div className="relative flex items-center justify-center py-6">
                                <svg className="w-32 h-32 transform -rotate-90">
                                  <circle cx="64" cy="64" r="54" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-200" />
                                  <motion.circle 
                                    cx="64" cy="64" r="54" 
                                    stroke="currentColor" strokeWidth="8" fill="transparent" 
                                    strokeDasharray="339.2" 
                                    initial={{ strokeDashoffset: 339.2 }}
                                    animate={{ 
                                      strokeDashoffset: 339.2 - (339.2 * intakePercentage) / 100,
                                      stroke: isGoalReached ? "#F59E0B" : "#3b82f6" 
                                    }}
                                    className="transition-colors duration-500" 
                                  />
                                </svg>
                                <div className={`absolute inset-0 flex items-center justify-center font-black text-2xl transition-colors duration-500 ${isGoalReached ? 'text-amber-500' : 'text-slate-700'}`}>
                                  {intakePercentage}%
                                </div>
                                
                                {isGoalReached && (
                                  <motion.div 
                                    initial={{ scale: 0, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    className="absolute -top-2 -right-2 bg-amber-400 text-white p-1.5 rounded-full shadow-lg"
                                  >
                                    <Star className="w-4 h-4" fill="white" />
                                  </motion.div>
                                )}
                             </div>

                             {isGoalReached && (
                               <motion.div
                                 initial={{ opacity: 0, y: 10 }}
                                 animate={{ opacity: 1, y: 0 }}
                                 className="text-amber-600 text-[10px] font-black uppercase tracking-wider mb-4 animate-pulse"
                               >
                                 ✨ 目標達成！太棒了 ✨
                               </motion.div>
                             )}

                             <div className="flex gap-2">
                                <button onClick={() => addWater(250)} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md shadow-blue-100 active:scale-95 text-xs">+ 250ml</button>
                                <button onClick={() => addWater(500)} className="flex-1 py-3 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl font-bold transition-all text-xs border border-blue-100">+ 500ml</button>
                             </div>
                           </div>
                        </div>

                        <div className="md:col-span-8 space-y-6">
                           <div className="flex justify-between items-end">
                             <h3 className="font-bold text-slate-800">每週飲水統計</h3>
                             <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded">系統建議: 穩定攝取</span>
                           </div>
                           <div className="h-48 w-full bg-slate-50/50 rounded-2xl p-4 border border-slate-100">
                             <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }} />
                                  <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }} />
                                  <Bar dataKey="amount" radius={[4, 4, 0, 0]} barSize={24}>
                                    {chartData.map((entry, index) => (
                                      <Cell key={index} fill={entry.amount >= settings.dailyGoal ? '#3b82f6' : '#94a3b8'} />
                                    ))}
                                  </Bar>
                                </BarChart>
                             </ResponsiveContainer>
                           </div>

                           <div className="grid grid-cols-2 gap-4">
                              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">目標設定</div>
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-700">{settings.dailyGoal} ml</span>
                                  <input 
                                    type="range" min="1000" max="4000" step="100" value={settings.dailyGoal}
                                    onChange={(e) => setSettings(s => ({ ...s, dailyGoal: Number(e.target.value) }))}
                                    className="w-1/2 accent-blue-500"
                                  />
                                </div>
                              </div>
                              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">提醒間隔</div>
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-1">
                                    <input 
                                      type="number" 
                                      min="1" 
                                      max="1440" 
                                      value={settings.reminderFrequency}
                                      onChange={(e) => setSettings(s => ({ ...s, reminderFrequency: Math.max(1, Number(e.target.value)) }))}
                                      className="w-16 bg-white border border-slate-200 rounded px-2 py-1 text-sm font-bold text-slate-700 outline-none focus:border-blue-500"
                                    />
                                    <span className="text-xs font-bold text-slate-500">分鐘</span>
                                  </div>
                                  <button onClick={requestNotificationPermission} className="text-[10px] font-bold text-blue-600 hover:underline shrink-0">
                                    {notificationPermission === 'granted' ? '已開啟通知' : '點此授權通知'}
                                  </button>
                                </div>
                              </div>
                           </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
                      <div className="flex items-center gap-3 mb-2">
                        <Trophy className="w-6 h-6 text-yellow-500" />
                        <div>
                          <h2 className="text-xl font-bold">成就獎章系統</h2>
                          <p className="text-sm text-slate-500">持續飲水，解鎖專屬頭銜與徽章</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        {achievementsList.map(item => (
                          <div 
                            key={item.id} 
                            className={`p-6 rounded-[2rem] border transition-all ${item.unlockedAt ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-50/50 border-slate-100 opacity-60 grayscale'}`}
                          >
                            <div className="flex items-start gap-5">
                               <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${item.unlockedAt ? 'bg-blue-100 text-blue-600 shadow-inner' : 'bg-slate-200 text-slate-400'}`}>
                                 {item.icon}
                               </div>
                               <div className="space-y-1">
                                 <h4 className="font-bold text-slate-800">{item.title}</h4>
                                 <p className="text-xs text-slate-500 leading-relaxed font-medium">{item.description}</p>
                                 <div className="pt-2">
                                   {item.unlockedAt ? (
                                     <div className="flex items-center gap-1.5 text-green-600 text-[10px] font-bold uppercase">
                                       <CheckCircle2 className="w-3 h-3" /> 已獲得獎章
                                     </div>
                                   ) : (
                                     <div className="text-slate-400 text-[10px] font-bold uppercase">解鎖進度: 尚未達成</div>
                                   )}
                                 </div>
                               </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100 text-center">
                         <Star className="w-8 h-8 text-blue-500 mx-auto mb-4" />
                         <h3 className="font-bold text-slate-800">下一個里程碑</h3>
                         <p className="text-sm text-slate-500 mt-1 max-w-xs mx-auto font-medium">只要在接下來兩天保持目標，您就能獲得「穩定水源」徽章！</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Bar Footer */}
              <div className="bg-slate-50 border-t border-slate-200 px-8 py-3 flex gap-8 shrink-0">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">每日目標</span>
                  <span className="font-bold text-slate-700 text-sm">{settings.dailyGoal} ml</span>
                </div>
                <div className="flex flex-col border-l border-slate-200 pl-8">
                  <span className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">目前記錄</span>
                  <span className="font-bold text-slate-700 text-sm">{logs.length} 次</span>
                </div>
                <div className="flex flex-col border-l border-slate-200 pl-8">
                  <span className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">系統通知</span>
                  <span className={`font-bold text-sm ${notificationPermission === 'granted' ? 'text-green-600' : 'text-amber-500'}`}>
                    {notificationPermission === 'granted' ? '已啟用' : '待設定'}
                  </span>
                </div>
                {deferredPrompt && (
                  <div className="flex flex-col border-l border-slate-200 pl-8">
                    <span className="text-[10px] uppercase font-bold text-slate-400 mb-0.5">應用程式</span>
                    <button 
                      onClick={handleInstallClick}
                      className="font-bold text-sm text-blue-600 hover:text-blue-700 transition-colors text-left"
                    >
                      安裝至電腦
                    </button>
                  </div>
                )}
                <div className="ml-auto flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  System Stable
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

