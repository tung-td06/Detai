import React, { useState } from 'react';
import { useGarakStore } from '../store/useGarakStore';
import { Cpu, Search, Star, Plus, CheckCircle, Database } from 'lucide-react';

export const Models: React.FC = () => {
  const { models, addCustomModel, toggleFavoriteModel } = useGarakStore();
  const [search, setSearch] = useState('');
  const [filterProvider, setFilterProvider] = useState<string>('all');
  
  // Custom model form state
  const [customName, setCustomName] = useState('');
  const [customProvider, setCustomProvider] = useState('openai');
  const [showAddForm, setShowAddForm] = useState(false);
  const [addSuccess, setAddSuccess] = useState(false);

  const providers = ['all', 'openai', 'openrouter', 'nvidia', 'ollama', 'custom'];

  const filteredModels = models.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(search.toLowerCase());
    const matchesProvider = filterProvider === 'all' || m.provider === filterProvider;
    return matchesSearch && matchesProvider;
  });

  const handleAddCustomModel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    addCustomModel(customName.trim(), customProvider);
    setCustomName('');
    setAddSuccess(true);
    setTimeout(() => {
      setAddSuccess(false);
      setShowAddForm(false);
    }, 1500);
  };

  const getProviderBadgeColor = (prov: string) => {
    switch (prov) {
      case 'openai': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      case 'openrouter': return 'text-sky-400 bg-sky-400/10 border-sky-400/20';
      case 'nvidia': return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'ollama': return 'text-purple-400 bg-purple-400/10 border-purple-400/20';
      default: return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-white font-mono">MODEL DIRECTORY</h2>
          <p className="text-slate-400 text-sm mt-1">Manage target models catalog, search settings, and favorites</p>
        </div>
        
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyber-neonCyan text-black font-mono font-bold text-xs hover:bg-cyan-400 transition-all shadow-neon-cyan"
        >
          <Plus className="w-4 h-4" /> ADD CUSTOM MODEL
        </button>
      </div>

      {/* Add Custom Model Drawer/Form */}
      {showAddForm && (
        <form onSubmit={handleAddCustomModel} className="glass-panel p-5 rounded-xl border border-cyber-border max-w-xl space-y-4">
          <h3 className="text-xs font-bold font-mono text-slate-300 flex items-center gap-2 uppercase">
            <Plus className="w-4 h-4 text-cyber-neonCyan" /> Add Custom Model to Catalog
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Model ID/String</label>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. meta-llama/llama-3-8b-instruct"
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-slate-400 mb-1.5 uppercase">Provider</label>
              <select
                value={customProvider}
                onChange={(e) => setCustomProvider(e.target.value)}
                className="w-full px-3 py-2 rounded-lg glass-input text-xs"
              >
                <option value="openai">OpenAI</option>
                <option value="openrouter">OpenRouter</option>
                <option value="nvidia">NVIDIA</option>
                <option value="ollama">Ollama</option>
                <option value="custom">Custom</option>
              </select>
            </div>
          </div>
          
          <div className="flex gap-3 justify-end pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 border border-cyber-border text-slate-400 text-xs font-mono rounded-lg hover:text-white"
            >
              CANCEL
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-cyber-neonCyan text-black text-xs font-mono font-bold rounded-lg hover:bg-cyan-400"
            >
              SAVE MODEL
            </button>
          </div>

          {addSuccess && (
            <div className="flex items-center gap-1.5 text-xs text-cyber-neonGreen font-mono bg-cyber-neonGreen/10 border border-cyber-neonGreen/20 p-2 rounded">
              <CheckCircle className="w-4 h-4" /> Model registered successfully!
            </div>
          )}
        </form>
      )}

      {/* Directory Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        {/* Search */}
        <div className="flex-1 relative">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search model name..."
            className="w-full pl-9 pr-4 py-2 rounded-lg glass-input text-sm"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        {/* Filter Providers */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {providers.map((prov) => (
            <button
              key={prov}
              onClick={() => setFilterProvider(prov)}
              className={`px-3 py-2 rounded-lg text-xs font-mono font-medium transition-all ${
                filterProvider === prov
                  ? 'bg-cyber-neonCyan/10 border border-cyber-neonCyan text-cyber-neonCyan shadow-neon-cyan'
                  : 'bg-black/20 border border-cyber-border/40 text-slate-400 hover:text-white'
              }`}
            >
              {prov.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Models Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredModels.map((m) => (
          <div
            key={m.id}
            className="glass-panel p-5 rounded-xl border border-cyber-border flex flex-col justify-between hover:border-slate-500 transition-all duration-200"
          >
            <div className="flex justify-between items-start">
              <span className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono border ${getProviderBadgeColor(m.provider)}`}>
                {m.provider.toUpperCase()}
              </span>
              
              <button
                onClick={() => toggleFavoriteModel(m.id)}
                className="text-slate-500 hover:text-cyber-neonYellow transition-colors"
                title={m.isFavorite ? 'Remove Favorite' : 'Mark Favorite'}
              >
                <Star className={`w-4 h-4 ${m.isFavorite ? 'fill-cyber-neonYellow text-cyber-neonYellow' : 'text-slate-500'}`} />
              </button>
            </div>

            <div className="mt-4 mb-2">
              <h4 className="text-sm font-bold text-white font-mono truncate" title={m.name}>
                {m.name.split('/').pop()}
              </h4>
              <p className="text-[10px] text-slate-400 truncate mt-0.5 select-text">{m.name}</p>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-500 border-t border-cyber-border/40 pt-2.5 mt-2">
              <span className="font-mono flex items-center gap-1">
                <Database className="w-3 h-3 text-slate-500" /> API MODE
              </span>
              <span className="font-mono text-slate-400">AVAILABLE</span>
            </div>
          </div>
        ))}

        {filteredModels.length === 0 && (
          <div className="col-span-full py-16 text-center glass-panel border border-cyber-border rounded-xl">
            <Cpu className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h4 className="font-mono font-bold text-slate-300">No Models Found</h4>
            <p className="text-xs text-slate-500 mt-1">Adjust search filter or register custom API models.</p>
          </div>
        )}
      </div>
    </div>
  );
};
export default Models;
