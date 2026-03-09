/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import { 
  LayoutDashboard, 
  Film, 
  Tv, 
  Globe, 
  BarChart3, 
  Search, 
  Filter, 
  TrendingUp, 
  Users, 
  Clock,
  ChevronRight,
  Menu,
  X,
  Info,
  Upload,
  FileText,
  AlertCircle,
  Database
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  AreaChart, 
  Area,
  TooltipProps
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import Papa from 'papaparse';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface NetflixTitle {
  show_id: string;
  type: 'Movie' | 'TV Show';
  title: string;
  director: string;
  cast: string;
  country: string;
  date_added: string;
  release_year: number;
  rating: string;
  duration: string;
  listed_in: string;
  description: string;
}

export default function App() {
  const [data, setData] = useState<NetflixTitle[] | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'All' | 'Movie' | 'TV Show'>('All');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const parsedData = results.data as any[];
          // Basic validation and transformation
          const validatedData: NetflixTitle[] = parsedData.map((item, index) => ({
            show_id: item.show_id || `row-${index}`,
            type: (item.type === 'Movie' || item.type === 'TV Show') ? item.type : 'Movie',
            title: item.title || 'Untitled',
            director: item.director || 'Unknown',
            cast: item.cast || 'Unknown',
            country: item.country || 'Unknown',
            date_added: item.date_added || '',
            release_year: parseInt(item.release_year) || 0,
            rating: item.rating || 'Unrated',
            duration: item.duration || '',
            listed_in: item.listed_in || 'Uncategorized',
            description: item.description || ''
          }));

          if (validatedData.length === 0) {
            throw new Error("The CSV file appears to be empty or invalid.");
          }

          setData(validatedData);
          setIsLoading(false);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Failed to parse CSV file.");
          setIsLoading(false);
        }
      },
      error: (err) => {
        setError("Error reading file: " + err.message);
        setIsLoading(false);
      }
    });
  };

  // Filtered Data
  const filteredData = useMemo(() => {
    if (!data) return [];
    return data.filter(item => {
      const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           item.cast.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = filterType === 'All' || item.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [data, searchQuery, filterType]);

  // KPI Metrics
  const metrics = useMemo(() => {
    if (!filteredData.length) return { total: 0, movies: 0, tvShows: 0, countries: 0, topGenre: 'N/A' };
    
    const total = filteredData.length;
    const movies = filteredData.filter(d => d.type === 'Movie').length;
    const tvShows = filteredData.filter(d => d.type === 'TV Show').length;
    const countries = new Set(filteredData.map(d => d.country)).size;
    
    const genreCounts: Record<string, number> = {};
    filteredData.forEach(d => {
      d.listed_in.split(', ').forEach(g => {
        genreCounts[g] = (genreCounts[g] || 0) + 1;
      });
    });
    const topGenre = Object.entries(genreCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

    return { total, movies, tvShows, countries, topGenre };
  }, [filteredData]);

  // Chart Data: Content Growth
  const growthData = useMemo(() => {
    const counts: Record<number, { year: number, Movies: number, TVShows: number }> = {};
    filteredData.forEach(d => {
      if (d.release_year < 1900) return; // Filter out invalid years
      if (!counts[d.release_year]) {
        counts[d.release_year] = { year: d.release_year, Movies: 0, TVShows: 0 };
      }
      if (d.type === 'Movie') counts[d.release_year].Movies++;
      else counts[d.release_year].TVShows++;
    });
    return Object.values(counts).sort((a, b) => a.year - b.year).slice(-20); // Last 20 years for clarity
  }, [filteredData]);

  // Chart Data: Genre Popularity
  const genreData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredData.forEach(d => {
      d.listed_in.split(', ').forEach(g => {
        counts[g] = (counts[g] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [filteredData]);

  const typeDistribution = [
    { name: 'Movies', value: metrics.movies },
    { name: 'TV Shows', value: metrics.tvShows },
  ];

  const countryData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredData.forEach(d => {
      if (!d.country || d.country === 'Unknown') return;
      // Handle multiple countries
      d.country.split(', ').forEach(c => {
        counts[c] = (counts[c] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [filteredData]);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0f0f0f] text-white flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl w-full text-center space-y-8"
        >
          <div className="space-y-4">
            <div className="w-20 h-20 bg-[#E50914] rounded-2xl flex items-center justify-center mx-auto shadow-2xl shadow-[#E50914]/40">
              <Database className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight">
              Netflix <span className="text-[#E50914]">Intelligence</span>
            </h1>
            <p className="text-white/60 text-lg">
              Upload your Netflix dataset (CSV) to unlock deep content insights and trends.
            </p>
          </div>

          <div 
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-white/10 rounded-3xl p-12 hover:border-[#E50914]/50 hover:bg-white/[0.02] transition-all cursor-pointer group"
          >
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept=".csv" 
              onChange={handleFileUpload}
            />
            <div className="space-y-4">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                <Upload className="w-8 h-8 text-[#E50914]" />
              </div>
              <div>
                <p className="text-xl font-semibold">Click to upload CSV</p>
                <p className="text-sm text-white/40 mt-1">or drag and drop your file here</p>
              </div>
              <div className="flex items-center justify-center gap-4 pt-4">
                <div className="flex items-center gap-2 text-xs text-white/40">
                  <FileText className="w-4 h-4" />
                  <span>netflix_titles.csv</span>
                </div>
              </div>
            </div>
          </div>

          {isLoading && (
            <div className="flex items-center justify-center gap-3 text-[#E50914]">
              <div className="w-5 h-5 border-2 border-[#E50914] border-t-transparent rounded-full animate-spin" />
              <span className="font-medium">Analyzing dataset...</span>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center gap-2 text-red-400 bg-red-400/10 p-4 rounded-xl">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-8 grid grid-cols-3 gap-4 text-xs text-white/40">
            <div className="space-y-2">
              <p className="font-bold text-white/60 uppercase">Step 1</p>
              <p>Download Netflix dataset from Kaggle</p>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-white/60 uppercase">Step 2</p>
              <p>Upload the CSV file to this dashboard</p>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-white/60 uppercase">Step 3</p>
              <p>Explore trends, genres, and global patterns</p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-white font-sans selection:bg-[#E50914] selection:text-white">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 bg-[#0f0f0f]/80 backdrop-blur-md border-b border-white/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-white/5 rounded-lg transition-colors"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#E50914] rounded-lg flex items-center justify-center shadow-lg shadow-[#E50914]/20">
              <Film className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight hidden sm:block">
              Netflix <span className="text-[#E50914]">Intelligence</span>
            </h1>
          </div>
        </div>

        <div className="flex-1 max-w-xl mx-8 relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-[#E50914] transition-colors" />
          <input 
            type="text"
            placeholder="Search titles, actors, or directors..."
            className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 focus:outline-none focus:border-[#E50914] focus:ring-1 focus:ring-[#E50914] transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setData(null)}
            className="hidden md:flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>New Dataset</span>
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#E50914] to-[#ff5f6d] cursor-pointer" />
        </div>
      </nav>

      <div className="flex">
        {/* Sidebar */}
        <AnimatePresence mode="wait">
          {isSidebarOpen && (
            <motion.aside 
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="h-[calc(100vh-73px)] border-r border-white/10 overflow-hidden sticky top-[73px]"
            >
              <div className="p-6 space-y-8">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-wider px-2">Main Menu</p>
                  <SidebarItem 
                    icon={<LayoutDashboard className="w-5 h-5" />} 
                    label="Overview" 
                    active={activeTab === 'overview'} 
                    onClick={() => setActiveTab('overview')}
                  />
                  <SidebarItem 
                    icon={<BarChart3 className="w-5 h-5" />} 
                    label="Genre Intelligence" 
                    active={activeTab === 'genre'} 
                    onClick={() => setActiveTab('genre')}
                  />
                  <SidebarItem 
                    icon={<Globe className="w-5 h-5" />} 
                    label="Global Analysis" 
                    active={activeTab === 'global'} 
                    onClick={() => setActiveTab('global')}
                  />
                </div>

                <div className="space-y-4">
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-wider px-2">Quick Filters</p>
                  <div className="space-y-2">
                    <label className="block text-sm text-white/60 px-2">Content Type</label>
                    <select 
                      className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm focus:outline-none focus:border-[#E50914]"
                      value={filterType}
                      onChange={(e) => setFilterType(e.target.value as any)}
                    >
                      <option value="All">All Content</option>
                      <option value="Movie">Movies Only</option>
                      <option value="TV Show">TV Shows Only</option>
                    </select>
                  </div>
                </div>

                <div className="pt-8">
                  <div className="bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Info className="w-4 h-4 text-[#E50914]" />
                      <span className="text-sm font-medium">Data Insight</span>
                    </div>
                    <p className="text-xs text-white/60 leading-relaxed">
                      This dashboard dynamically analyzes your uploaded CSV. Ensure your file has columns like 'type', 'title', 'country', and 'release_year'.
                    </p>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 p-6 lg:p-10 space-y-8 overflow-x-hidden">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <KPICard title="Total Titles" value={metrics.total} icon={<Film className="text-[#E50914]" />} />
            <KPICard title="Movies" value={metrics.movies} icon={<Film className="text-blue-400" />} />
            <KPICard title="TV Shows" value={metrics.tvShows} icon={<Tv className="text-green-400" />} />
            <KPICard title="Countries" value={metrics.countries} icon={<Globe className="text-purple-400" />} />
            <KPICard title="Top Genre" value={metrics.topGenre} icon={<TrendingUp className="text-orange-400" />} isText />
          </div>

          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Content Growth */}
                  <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-3xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold">Content Growth (Last 20 Years)</h3>
                      <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-[#E50914]" />
                          <span className="text-white/60">Movies</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-blue-400" />
                          <span className="text-white/60">TV Shows</span>
                        </div>
                      </div>
                    </div>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={growthData}>
                          <defs>
                            <linearGradient id="colorMovies" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#E50914" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#E50914" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorTV" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#60a5fa" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                          <XAxis dataKey="year" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip content={<CustomTooltip />} />
                          <Area type="monotone" dataKey="Movies" stroke="#E50914" fillOpacity={1} fill="url(#colorMovies)" strokeWidth={2} />
                          <Area type="monotone" dataKey="TVShows" stroke="#60a5fa" fillOpacity={1} fill="url(#colorTV)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Type Distribution */}
                  <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
                    <h3 className="text-lg font-semibold mb-6">Content Split</h3>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={typeDistribution}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {typeDistribution.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={index === 0 ? '#E50914' : '#60a5fa'} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-4 mt-4">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-white/60">Movies</span>
                        <span className="font-semibold">{metrics.total > 0 ? Math.round((metrics.movies / metrics.total) * 100) : 0}%</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-white/60">TV Shows</span>
                        <span className="font-semibold">{metrics.total > 0 ? Math.round((metrics.tvShows / metrics.total) * 100) : 0}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Titles Table */}
                <div className="bg-white/5 border border-white/10 rounded-3xl overflow-hidden">
                  <div className="p-6 border-b border-white/10 flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Dataset Explorer</h3>
                    <span className="text-xs text-white/40">Showing top results for current filters</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-white/[0.02] text-xs text-white/40 uppercase tracking-wider">
                          <th className="px-6 py-4 font-medium">Title</th>
                          <th className="px-6 py-4 font-medium">Type</th>
                          <th className="px-6 py-4 font-medium">Country</th>
                          <th className="px-6 py-4 font-medium">Release</th>
                          <th className="px-6 py-4 font-medium">Rating</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {filteredData.slice(0, 10).map((item) => (
                          <tr key={item.show_id} className="hover:bg-white/[0.02] transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-medium group-hover:text-[#E50914] transition-colors">{item.title}</span>
                                <span className="text-xs text-white/40 truncate max-w-[200px]">{item.listed_in}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={cn(
                                "text-xs px-2 py-1 rounded-full",
                                item.type === 'Movie' ? "bg-red-500/10 text-red-400" : "bg-blue-500/10 text-blue-400"
                              )}>
                                {item.type}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-white/60 truncate max-w-[150px]">{item.country}</td>
                            <td className="px-6 py-4 text-sm text-white/60">{item.release_year}</td>
                            <td className="px-6 py-4">
                              <span className="text-xs border border-white/20 px-1.5 py-0.5 rounded uppercase">
                                {item.rating}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'genre' && (
              <motion.div 
                key="genre"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                  <h3 className="text-xl font-bold mb-8">Genre Popularity Index</h3>
                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={genreData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                        <XAxis type="number" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis dataKey="name" type="category" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} width={150} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                        <Bar dataKey="value" fill="#E50914" radius={[0, 4, 4, 0]} barSize={24} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'global' && (
              <motion.div 
                key="global"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="bg-white/5 border border-white/10 rounded-3xl p-8">
                  <h3 className="text-xl font-bold mb-8">Top Producing Countries</h3>
                  <div className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={countryData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                        <YAxis stroke="rgba(255,255,255,0.4)" fontSize={12} tickLine={false} axisLine={false} />
                        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                        <Bar dataKey="value" fill="#60a5fa" radius={[4, 4, 0, 0]} barSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group",
        active ? "bg-[#E50914] text-white shadow-lg shadow-[#E50914]/20" : "text-white/60 hover:bg-white/5 hover:text-white"
      )}
    >
      <span className={cn("transition-transform group-hover:scale-110", active ? "text-white" : "text-white/40 group-hover:text-[#E50914]")}>
        {icon}
      </span>
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
}

function KPICard({ title, value, icon, trend, isText }: { title: string, value: string | number, icon: React.ReactNode, trend?: string, isText?: boolean }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <div className="p-2 bg-white/5 rounded-lg">
          {icon}
        </div>
        {trend && (
          <span className="text-[10px] font-bold text-green-400 bg-green-400/10 px-1.5 py-0.5 rounded">
            {trend}
          </span>
        )}
      </div>
      <p className="text-xs text-white/40 font-medium uppercase tracking-wider mb-1">{title}</p>
      <h4 className={cn("font-bold tracking-tight", isText ? "text-lg" : "text-2xl")}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </h4>
    </div>
  );
}

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1a1a1a] border border-white/10 p-3 rounded-xl shadow-2xl backdrop-blur-md">
        <p className="text-xs font-bold text-white/40 uppercase mb-2">{label}</p>
        <div className="space-y-1">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-white/60">{entry.name}:</span>
              <span className="font-bold">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}
