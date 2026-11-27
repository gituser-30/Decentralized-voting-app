import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchElection, fetchCandidates, fetchWinner } from '../../services/contractService';
import type { Election, Candidate } from '../../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, ResponsiveContainer, Legend } from 'recharts';
import { Trophy, ArrowLeft, BarChart3 } from 'lucide-react';
import ErrorState from '../../components/ui/ErrorState';

const CHART_COLORS = ['#a78bfa', '#60a5fa', '#34d399', '#f472b6', '#fbbf24', '#fb923c', '#818cf8'];

function fmt(ts: number) {
  return new Date(ts * 1000).toLocaleString();
}

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const electionId = Number(id);

  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [winner, setWinner] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [el, cands] = await Promise.all([fetchElection(electionId), fetchCandidates(electionId)]);
      setElection(el);
      setCandidates(cands);
      if (el.status === 'completed') {
        try {
          const w = await fetchWinner(electionId);
          setWinner(w);
        } catch { /* no winner yet or no candidates */ }
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [electionId]);

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-purple" /></div>;
  if (error || !election) return <ErrorState message={error ?? 'Election not found'} retry={load} />;

  const totalVotes = candidates.reduce((s, c) => s + c.voteCount, 0);

  const chartData = candidates.map(c => ({
    name: c.name,
    votes: c.voteCount,
    pct: totalVotes > 0 ? Math.round((c.voteCount / totalVotes) * 100) : 0,
  }));

  return (
    <div className="container py-4" style={{ maxWidth: 900 }}>
      <Link to={`/elections/${electionId}`} className="btn dv-btn-ghost btn-sm mb-4">
        <ArrowLeft size={16} className="me-1" />Back to Election
      </Link>

      <div className="mb-4">
        <h2 className="dv-page-title mb-1"><BarChart3 size={24} className="me-2" />Election Results</h2>
        <p className="text-muted">{election.title}</p>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        <div className="col-sm-4">
          <div className="dv-stat-card dv-stat-purple p-4 text-center">
            <div className="dv-stat-value">{totalVotes}</div>
            <div className="dv-stat-label">Total Votes</div>
          </div>
        </div>
        <div className="col-sm-4">
          <div className="dv-stat-card dv-stat-blue p-4 text-center">
            <div className="dv-stat-value">{candidates.length}</div>
            <div className="dv-stat-label">Candidates</div>
          </div>
        </div>
        <div className="col-sm-4">
          <div className="dv-stat-card dv-stat-green p-4 text-center">
            <div className="dv-stat-value">{election.status === 'completed' ? 'Ended' : 'Live'}</div>
            <div className="dv-stat-label">Status</div>
          </div>
        </div>
      </div>

      {/* Winner Banner */}
      {election.status === 'completed' && winner && (
        <div className="dv-winner-banner p-4 mb-4">
          <div className="d-flex align-items-center gap-3">
            <Trophy size={32} color="#fbbf24" />
            <div>
              <div className="dv-winner-label">🏆 Winner</div>
              <div className="dv-winner-name">{winner.name}</div>
              <div className="text-muted small">{winner.voteCount} votes — {totalVotes > 0 ? Math.round((winner.voteCount / totalVotes) * 100) : 0}% of total</div>
            </div>
          </div>
        </div>
      )}

      {election.status === 'active' && (
        <div className="alert dv-alert-info mb-4">
          ⚡ This election is still active. Results are live and will update as votes are cast. The winner will be announced when it ends.
        </div>
      )}

      {candidates.length === 0 ? (
        <div className="dv-card p-5 text-center">
          <BarChart3 size={40} color="#a78bfa" className="mb-3" />
          <h5>No Candidates</h5>
          <p className="text-muted">No candidates were registered for this election.</p>
        </div>
      ) : (
        <>
          {/* Candidate Table */}
          <div className="dv-card p-4 mb-4">
            <h5 className="dv-section-heading mb-3">Vote Breakdown</h5>
            <div className="d-flex flex-column gap-3">
              {[...candidates]
                .sort((a, b) => b.voteCount - a.voteCount)
                .map((c, i) => {
                  const pct = totalVotes > 0 ? (c.voteCount / totalVotes) * 100 : 0;
                  const isWinner = winner?.id === c.id && election.status === 'completed';
                  return (
                    <div key={c.id} className={`dv-result-row ${isWinner ? 'dv-result-winner' : ''}`}>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <span className="dv-rank">{i + 1}</span>
                          <span className="fw-medium">{c.name}</span>
                          {isWinner && <span className="ms-1">🏆</span>}
                        </div>
                        <div className="d-flex align-items-center gap-3">
                          <span className="dv-vote-count">{c.voteCount} votes</span>
                          <span className="dv-pct-badge">{Math.round(pct)}%</span>
                        </div>
                      </div>
                      <div className="progress dv-progress" style={{ height: 8 }}>
                        <div
                          className="progress-bar dv-progress-bar"
                          style={{ width: `${pct}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Bar Chart */}
          <div className="dv-card p-4 mb-4">
            <h5 className="dv-section-heading mb-3">Vote Distribution (Bar Chart)</h5>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" tick={{ fill: '#9ca3af', fontSize: 12 }} />
                <YAxis tick={{ fill: '#9ca3af', fontSize: 12 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#1e1b4b', border: '1px solid #4c1d95', borderRadius: 8 }}
                  labelStyle={{ color: '#c4b5fd' }}
                  itemStyle={{ color: '#e5e7eb' }}
                />
                <Bar dataKey="votes" radius={[4, 4, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Pie Chart */}
          {totalVotes > 0 && (
            <div className="dv-card p-4 mb-4">
              <h5 className="dv-section-heading mb-3">Vote Share (Donut Chart)</h5>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="votes"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={110}
                    paddingAngle={3}
                    label={({ name, percent }) => `${name}: ${Math.round((percent ?? 0) * 100)}%`}
                    labelLine={{ stroke: '#6b7280' }}
                  >
                    {chartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ color: '#9ca3af' }} />
                  <Tooltip
                    contentStyle={{ background: '#1e1b4b', border: '1px solid #4c1d95', borderRadius: 8 }}
                    itemStyle={{ color: '#e5e7eb' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Election Info */}
          <div className="dv-card p-4">
            <h5 className="dv-section-heading mb-3">Election Information</h5>
            <div className="row g-3">
              <div className="col-sm-6">
                <div className="dv-info-label">Election ID</div>
                <div className="dv-info-value">#{election.id}</div>
              </div>
              <div className="col-sm-6">
                <div className="dv-info-label">Start Time</div>
                <div className="dv-info-value">{fmt(election.startTime)}</div>
              </div>
              <div className="col-sm-6">
                <div className="dv-info-label">End Time</div>
                <div className="dv-info-value">{fmt(election.endTime)}</div>
              </div>
              <div className="col-sm-6">
                <div className="dv-info-label">Contract Address</div>
                <div className="dv-mono small">0x5FbDB2315678afecb367f032d93F642f64180aa3</div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
