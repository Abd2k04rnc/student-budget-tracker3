/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Search, 
  History, 
  PieChart as PieChartIcon, 
  Settings, 
  MessageSquare,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Target
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { 
  cn, 
  Transaction, 
  CategoryBudget, 
  CATEGORIES, 
  parseSms, 
  optimizeBudget,
  OptimizationResult 
} from './lib/utils';
import { format } from 'date-fns';

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function App() {
  // State
  const [balance, setBalance] = useState<number>(() => {
    const saved = localStorage.getItem('budget_balance');
    return saved ? parseFloat(saved) : 5000;
  });
  
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('budget_transactions');
    return saved ? JSON.parse(saved) : [];
  });

  const [categoryLimits, setCategoryLimits] = useState<Record<string, number>>(() => {
    const saved = localStorage.getItem('budget_limits');
    return saved ? JSON.parse(saved) : {
      'Groceries': 2000,
      'Food & Dining': 1500,
      'Entertainment': 1000,
      'Transport': 800,
      'Others': 500
    };
  });

  const [smsInput, setSmsInput] = useState('');
  const [smsError, setSmsError] = useState('');
  
  // Optimizer State
  const [targetSavings, setTargetSavings] = useState(2000);
  const [timeframe, setTimeframe] = useState(30);
  const [tiers, setTiers] = useState<number[]>([0, 150, 300]);
  const [optimizationResult, setOptimizationResult] = useState<OptimizationResult | null>(null);

  // Persist state
  useEffect(() => {
    localStorage.setItem('budget_balance', balance.toString());
    localStorage.setItem('budget_transactions', JSON.stringify(transactions));
    localStorage.setItem('budget_limits', JSON.stringify(categoryLimits));
  }, [balance, transactions, categoryLimits]);

  // Derived Data
  const totalSpent = useMemo(() => {
    return transactions
      .filter(t => t.type === 'debit')
      .reduce((acc, t) => acc + t.amount, 0);
  }, [transactions]);

  const categoryData = useMemo(() => {
    return CATEGORIES.map(cat => {
      const spent = transactions
        .filter(t => t.type === 'debit' && t.category === cat)
        .reduce((acc, t) => acc + t.amount, 0);
      return {
        name: cat,
        value: spent,
        limit: categoryLimits[cat] || 0,
        remaining: Math.max((categoryLimits[cat] || 0) - spent, 0)
      };
    });
  }, [transactions, categoryLimits]);

  const totalLimit = useMemo(() => {
    return Object.values(categoryLimits).reduce((acc, val) => acc + val, 0);
  }, [categoryLimits]);

  const totalUtilization = totalLimit > 0 ? Math.min((totalSpent / totalLimit) * 100, 100) : 0;

  // Handlers
  const handleSmsParse = () => {
    if (!smsInput.trim()) return;
    
    const parsed = parseSms(smsInput);
    if (!parsed || !parsed.amount) {
      setSmsError('Could not parse SMS. Please check the format.');
      return;
    }

    const newTransaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      date: parsed.date || Date.now(),
      amount: parsed.amount,
      merchant: parsed.merchant || 'Unknown',
      type: parsed.type || 'debit',
      category: parsed.category || 'Others',
      rawSms: smsInput
    };

    setTransactions(prev => [newTransaction, ...prev]);
    if (newTransaction.type === 'credit') {
      setBalance(prev => prev + newTransaction.amount);
    } else {
      setBalance(prev => prev - newTransaction.amount);
    }

    setSmsInput('');
    setSmsError('');
  };

  const handleOptimize = () => {
    const result = optimizeBudget(balance, targetSavings, timeframe, tiers);
    setOptimizationResult(result);
  };

  const updateLimit = (category: string, limit: number) => {
    setCategoryLimits(prev => ({ ...prev, [category]: limit }));
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-gray-100 font-sans p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
              <Wallet className="text-blue-500" /> Smart Budget Tracker
            </h1>
            <p className="text-gray-400 mt-1">Intelligent expense management & optimization</p>
          </div>
          <div className="flex items-center gap-4 bg-[#141414] p-2 rounded-xl border border-white/5">
            <div className="px-4 py-2">
              <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Available Balance</p>
              <p className="text-2xl font-mono text-blue-400">₹{balance.toLocaleString()}</p>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div className="px-4 py-2">
              <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">Total Spent</p>
              <p className="text-2xl font-mono text-red-400">₹{totalSpent.toLocaleString()}</p>
            </div>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Dashboard & Categories */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Charts Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#141414] p-6 rounded-2xl border border-white/5"
              >
                <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <PieChartIcon className="w-5 h-5 text-blue-500" /> Spending Distribution
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData.filter(d => d.value > 0)}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: '#1A1A1A', border: 'none', borderRadius: '8px' }}
                        itemStyle={{ color: '#FFF' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4">
                  {categoryData.map((cat, i) => (
                    <div key={cat.name} className="flex items-center gap-2 text-xs">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-gray-400">{cat.name}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-[#141414] p-6 rounded-2xl border border-white/5"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-500" /> Budget Progress
                  </h3>
                  <div className="text-right">
                    <p className="text-[10px] text-gray-500 uppercase font-bold">Total Utilization</p>
                    <p className={cn(
                      "text-sm font-mono font-bold",
                      totalSpent > totalLimit ? "text-red-400" : "text-green-400"
                    )}>
                      {totalUtilization.toFixed(1)}%
                    </p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Total Progress Bar */}
                  <div className="pb-4 border-b border-white/5">
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-gray-400 font-medium">OVERALL BUDGET</span>
                      <span className="text-gray-300">₹{totalSpent} / ₹{totalLimit}</span>
                    </div>
                    <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${totalUtilization}%` }}
                        className={cn(
                          "h-full rounded-full transition-colors duration-500",
                          totalSpent > totalLimit ? "bg-red-500" : "bg-green-500"
                        )}
                      />
                    </div>
                  </div>

                  {categoryData.map((cat, i) => {
                    const percentage = cat.limit > 0 ? Math.min((cat.value / cat.limit) * 100, 100) : 0;
                    const isOver = cat.value > cat.limit;
                    return (
                      <div key={cat.name} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <div className="flex flex-col">
                            <span className="text-gray-300 font-medium">{cat.name}</span>
                            <span className="text-[10px] text-gray-500">
                              {isOver ? "Limit Exceeded" : `₹${cat.remaining} remaining`}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className={cn("font-mono block", isOver ? "text-red-400" : "text-gray-400")}>
                              ₹{cat.value} / ₹{cat.limit}
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${percentage}%` }}
                            className={cn(
                              "h-full rounded-full transition-all duration-300",
                              isOver ? "bg-red-500" : "bg-blue-500"
                            )}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </div>

            {/* SMS Parser Section */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-[#141414] p-6 rounded-2xl border border-white/5"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-purple-500" /> Smart SMS Parser
                </h3>
                <span className="text-xs text-gray-500 bg-white/5 px-2 py-1 rounded">Auto-Categorization Active</span>
              </div>
              <div className="space-y-4">
                <textarea
                  value={smsInput}
                  onChange={(e) => setSmsInput(e.target.value)}
                  placeholder="Paste your bank SMS alert here... (e.g., Rs. 500 debited at Zomato)"
                  className="w-full h-32 bg-[#0A0A0A] border border-white/10 rounded-xl p-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                {smsError && (
                  <div className="flex items-center gap-2 text-red-400 text-sm bg-red-400/10 p-3 rounded-lg">
                    <AlertCircle className="w-4 h-4" /> {smsError}
                  </div>
                )}
                <button
                  onClick={handleSmsParse}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" /> Add Transaction
                </button>
              </div>
            </motion.div>

            {/* Recent Transactions */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-[#141414] p-6 rounded-2xl border border-white/5"
            >
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <History className="w-5 h-5 text-gray-400" /> Recent Transactions
              </h3>
              <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                <AnimatePresence initial={false}>
                  {transactions.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      No transactions yet. Paste an SMS to get started.
                    </div>
                  ) : (
                    transactions.map((t) => (
                      <motion.div
                        key={t.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="flex items-center justify-between p-4 bg-[#0A0A0A] rounded-xl border border-white/5 hover:border-white/10 transition-all"
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "p-3 rounded-full",
                            t.type === 'credit' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
                          )}>
                            {t.type === 'credit' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-medium text-white">{t.merchant}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-gray-500">{format(t.date, 'MMM dd, HH:mm')}</span>
                              <span className="text-[10px] uppercase tracking-wider bg-white/5 px-1.5 py-0.5 rounded text-gray-400">{t.category}</span>
                            </div>
                          </div>
                        </div>
                        <p className={cn(
                          "text-lg font-mono font-semibold",
                          t.type === 'credit' ? "text-green-400" : "text-red-400"
                        )}>
                          {t.type === 'credit' ? '+' : '-'}₹{t.amount.toLocaleString()}
                        </p>
                      </motion.div>
                    ))
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Optimizer & Settings */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Optimizer Section */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-[#141414] p-6 rounded-2xl border border-white/5"
            >
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Target className="w-5 h-5 text-orange-500" /> A* Budget Optimizer
              </h3>
              <div className="space-y-6">
                <div>
                  <label className="text-xs text-gray-500 uppercase font-semibold block mb-2">Target Savings (₹)</label>
                  <input 
                    type="number" 
                    value={targetSavings}
                    onChange={(e) => setTargetSavings(Number(e.target.value))}
                    className="w-full bg-[#0A0A0A] border border-white/10 rounded-lg p-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase font-semibold block mb-2">Timeframe (Days)</label>
                  <input 
                    type="number" 
                    value={timeframe}
                    onChange={(e) => setTimeframe(Number(e.target.value))}
                    className="w-full bg-[#0A0A0A] border border-white/10 rounded-lg p-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-500 uppercase font-semibold block mb-2">Spending Tiers (₹)</label>
                  <div className="flex gap-2">
                    {tiers.map((tier, idx) => (
                      <input 
                        key={idx}
                        type="number" 
                        value={tier}
                        onChange={(e) => {
                          const newTiers = [...tiers];
                          newTiers[idx] = Number(e.target.value);
                          setTiers(newTiers);
                        }}
                        className="w-full bg-[#0A0A0A] border border-white/10 rounded-lg p-2 text-center text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    ))}
                  </div>
                </div>
                <button
                  onClick={handleOptimize}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Search className="w-5 h-5" /> Generate Plan
                </button>

                {optimizationResult && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-6 p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl space-y-3"
                  >
                    <div className="flex items-center gap-2 text-orange-400 font-semibold">
                      <CheckCircle2 className="w-5 h-5" /> Optimal Plan Found
                    </div>
                    <div className="text-sm text-gray-300">
                      To reach ₹{targetSavings} in {timeframe} days:
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {Array.from(new Set(optimizationResult.plan)).map(tier => (
                        <div key={tier} className="bg-[#0A0A0A] p-2 rounded-lg text-center">
                          <p className="text-xs text-gray-500">Tier ₹{tier}</p>
                          <p className="text-lg font-mono text-white">
                            {optimizationResult.plan.filter(t => t === tier).length} Days
                          </p>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-orange-500/20 flex justify-between text-xs text-gray-400">
                      <span>Total Spending: ₹{optimizationResult.totalSpent}</span>
                      <span>Est. Savings: ₹{optimizationResult.savings}</span>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>

            {/* Category Limits Settings */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-[#141414] p-6 rounded-2xl border border-white/5"
            >
              <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                <Settings className="w-5 h-5 text-gray-400" /> Budget Limits
              </h3>
              <div className="space-y-6">
                {CATEGORIES.map(cat => (
                  <div key={cat} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-xs text-gray-500 uppercase font-semibold">{cat}</label>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs">₹</span>
                        <input 
                          type="number"
                          value={categoryLimits[cat]}
                          onChange={(e) => updateLimit(cat, Number(e.target.value))}
                          className="bg-[#0A0A0A] border border-white/10 rounded-md py-1 pl-5 pr-2 text-xs font-mono text-blue-400 w-24 focus:ring-1 focus:ring-blue-500 outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <input 
                        type="range"
                        min="0"
                        max="10000"
                        step="100"
                        value={categoryLimits[cat]}
                        onChange={(e) => updateLimit(cat, Number(e.target.value))}
                        className="flex-1 h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

          </div>
        </main>
      </div>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
