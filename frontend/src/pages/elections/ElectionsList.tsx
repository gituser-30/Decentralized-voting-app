import { useEffect, useState } from 'react';
import { fetchAllElections, fetchCandidates } from '../../services/contractService';
import type { Election } from '../../types';
import ElectionCard from '../../components/elections/ElectionCard';
import { Search, Filter } from 'lucide-react';
import LoadingSkeleton from '../../components/ui/LoadingSkeleton';
import ErrorState from '../../components/ui/ErrorState';

type FilterType = 'all' | 'upcoming' | 'active' | 'completed';

export default function ElectionsList() {
  const [elections, setElections] = useState<Election[]>([]);
  const [candidateCounts, setCandidateCounts] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const all = await fetchAllElections();
      setElections(all);
      // Load candidate counts in parallel
      const counts: Record<number, number> = {};
      await Promise.all(all.map(async e => {
        try {
          const cands = await fetchCandidates(e.id);
          counts[e.id] = cands.length;
        } catch { counts[e.id] = 0; }
      }));
      setCandidateCounts(counts);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load elections. Is your Hardhat node running?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = elections.filter(e => {
    const matchFilter = filter === 'all' || e.status === filter;
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase()) || String(e.id).includes(search);
    return matchFilter && matchSearch;
  });

  const counts = {
    all: elections.length,
    upcoming: elections.filter(e => e.status === 'upcoming').length,
    active: elections.filter(e => e.status === 'active').length,
    completed: elections.filter(e => e.status === 'completed').length,
  };

  return (
    <div className="container py-4">
      <div className="mb-4">
        <h2 className="dv-page-title mb-1">Elections</h2>
        <p className="text-muted">All elections recorded on the Ethereum blockchain</p>
      </div>

      {/* Filter Bar */}
      <div className="dv-filter-bar d-flex align-items-center gap-3 mb-4 flex-wrap">
        <div className="dv-search-box flex-grow-1">
          <Search size={16} className="dv-search-icon" />
          <input
            type="text"
            className="dv-search-input"
            placeholder="Search elections..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="d-flex gap-2 flex-wrap align-items-center">
          <Filter size={16} color="#a78bfa" />
          {(['all', 'upcoming', 'active', 'completed'] as FilterType[]).map(f => (
            <button
              key={f}
              className={`btn btn-sm dv-filter-btn ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              <span className="ms-1 dv-filter-count">{counts[f]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="row g-4">
          {[1, 2, 3].map(i => <div key={i} className="col-md-4"><LoadingSkeleton rows={1} /></div>)}
        </div>
      ) : error ? (
        <ErrorState
          title="Cannot Connect to Blockchain"
          message={error}
          retry={load}
        />
      ) : filtered.length === 0 ? (
        <div className="dv-card p-5 text-center">
          <div className="display-4 mb-3">🗳️</div>
          <h5>{search ? 'No results found' : 'No elections yet'}</h5>
          <p className="text-muted">{search ? `No elections match "${search}"` : 'Elections created on-chain will appear here.'}</p>
          {search && <button className="btn dv-btn-secondary mt-2" onClick={() => setSearch('')}>Clear Search</button>}
        </div>
      ) : (
        <div className="row g-4">
          {filtered.map(e => (
            <div key={e.id} className="col-md-6 col-lg-4">
              <ElectionCard election={e} candidateCount={candidateCounts[e.id]} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
