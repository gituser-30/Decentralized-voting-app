import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchElection, fetchCandidates } from '../../services/contractService';
import type { Election, Candidate } from '../../types';
import { Calendar, Clock, Users, ArrowLeft } from 'lucide-react';
import ErrorState from '../../components/ui/ErrorState';

function fmt(ts: number) {
  return new Date(ts * 1000).toLocaleString();
}

const statusConfig = {
  upcoming: { label: 'Upcoming', cls: 'dv-badge-upcoming' },
  active: { label: 'Active', cls: 'dv-badge-active' },
  completed: { label: 'Completed', cls: 'dv-badge-completed' },
};

export default function ElectionDetail() {
  const { id } = useParams<{ id: string }>();
  const electionId = Number(id);

  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([fetchElection(electionId), fetchCandidates(electionId)])
      .then(([el, cands]) => { setElection(el); setCandidates(cands); })
      .catch(e => setError(e.message || 'Failed to load election'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [electionId]);

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-purple" /></div>;
  if (error || !election) return <ErrorState message={error ?? 'Election not found'} retry={load} />;

  const cfg = statusConfig[election.status];

  return (
    <div className="container py-4" style={{ maxWidth: 800 }}>
      <Link to="/elections" className="btn dv-btn-ghost btn-sm mb-4">
        <ArrowLeft size={16} className="me-1" />Back to Elections
      </Link>

      <div className="dv-card p-4 mb-4">
        <div className="d-flex justify-content-between align-items-start mb-3 flex-wrap gap-2">
          <span className={`badge ${cfg.cls} dv-status-badge`}>{cfg.label}</span>
          <span className="dv-election-id">Election #{election.id}</span>
        </div>
        <h2 className="dv-page-title mb-4">{election.title}</h2>

        <div className="row g-3 mb-4">
          <div className="col-sm-6">
            <div className="dv-info-row">
              <Calendar size={16} color="#a78bfa" />
              <div>
                <div className="dv-info-label">Start Time</div>
                <div className="dv-info-value">{fmt(election.startTime)}</div>
              </div>
            </div>
          </div>
          <div className="col-sm-6">
            <div className="dv-info-row">
              <Clock size={16} color="#a78bfa" />
              <div>
                <div className="dv-info-label">End Time</div>
                <div className="dv-info-value">{fmt(election.endTime)}</div>
              </div>
            </div>
          </div>
          <div className="col-sm-6">
            <div className="dv-info-row">
              <Users size={16} color="#a78bfa" />
              <div>
                <div className="dv-info-label">Candidates</div>
                <div className="dv-info-value">{candidates.length}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="d-flex gap-2 flex-wrap">
          {election.status === 'active' && (
            <Link to={`/elections/${election.id}/vote`} className="btn dv-btn-primary">
              Cast Your Vote
            </Link>
          )}
          {election.status === 'completed' && (
            <Link to={`/elections/${election.id}/results`} className="btn dv-btn-secondary">
              View Results
            </Link>
          )}
        </div>
      </div>

      {/* Candidates */}
      <div className="dv-card p-4">
        <h5 className="dv-section-heading mb-3">Candidates ({candidates.length})</h5>
        {candidates.length === 0 ? (
          <div className="text-center py-4 text-muted">
            <Users size={32} className="mb-2 opacity-50" />
            <p>No candidates have been added yet.</p>
          </div>
        ) : (
          <div className="row g-3">
            {candidates.map(c => (
              <div key={c.id} className="col-sm-6 col-md-4">
                <div className="dv-candidate-card p-3 text-center h-100">
                  <div className="dv-candidate-avatar mb-2">{c.name.charAt(0).toUpperCase()}</div>
                  <h6 className="dv-card-title mb-1">{c.name}</h6>
                  <span className="dv-election-id small">Candidate #{c.id}</span>
                  {election.status !== 'upcoming' && (
                    <div className="mt-2">
                      <span className="badge dv-badge-vote">{c.voteCount} votes</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
