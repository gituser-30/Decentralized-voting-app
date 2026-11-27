import type { Election } from '../../types';
import { Calendar, Clock, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

const statusConfig = {
  upcoming: { label: 'Upcoming', cls: 'dv-badge-upcoming' },
  active: { label: 'Active', cls: 'dv-badge-active' },
  completed: { label: 'Completed', cls: 'dv-badge-completed' },
};

function fmt(ts: number) {
  return new Date(ts * 1000).toLocaleString();
}

interface Props {
  election: Election;
  candidateCount?: number;
}

export default function ElectionCard({ election, candidateCount }: Props) {
  const cfg = statusConfig[election.status];
  return (
    <div className="dv-card dv-election-card h-100 p-4">
      <div className="d-flex justify-content-between align-items-start mb-3">
        <span className={`badge ${cfg.cls} dv-status-badge`}>{cfg.label}</span>
        <span className="dv-election-id">#{election.id}</span>
      </div>
      <h5 className="dv-election-title mb-3">{election.title}</h5>
      <div className="dv-election-meta">
        <div className="d-flex align-items-center gap-2 mb-2">
          <Calendar size={14} color="#a78bfa" />
          <small className="text-muted">Start: {fmt(election.startTime)}</small>
        </div>
        <div className="d-flex align-items-center gap-2 mb-2">
          <Clock size={14} color="#a78bfa" />
          <small className="text-muted">End: {fmt(election.endTime)}</small>
        </div>
        {candidateCount !== undefined && (
          <div className="d-flex align-items-center gap-2">
            <Users size={14} color="#a78bfa" />
            <small className="text-muted">{candidateCount} Candidates</small>
          </div>
        )}
      </div>
      <div className="mt-auto pt-3 d-flex gap-2">
        <Link to={`/elections/${election.id}`} className="btn dv-btn-outline flex-grow-1 btn-sm">
          View Details
        </Link>
        {election.status === 'active' && (
          <Link to={`/elections/${election.id}/vote`} className="btn dv-btn-primary flex-grow-1 btn-sm">
            Vote Now
          </Link>
        )}
        {election.status === 'completed' && (
          <Link to={`/elections/${election.id}/results`} className="btn dv-btn-secondary flex-grow-1 btn-sm">
            Results
          </Link>
        )}
      </div>
    </div>
  );
}
