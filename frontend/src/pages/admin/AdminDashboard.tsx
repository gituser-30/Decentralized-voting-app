import { useEffect, useState } from 'react';
import { useWallet } from '../../contexts/WalletContext';
import { fetchAllElections } from '../../services/contractService';
import type { Election } from '../../types';
import { Link } from 'react-router-dom';
import { Shield, Vote, UserCheck, BarChart3, Plus, Clock, CheckCircle, Loader } from 'lucide-react';
import ElectionCard from '../../components/elections/ElectionCard';
import ErrorState from '../../components/ui/ErrorState';

export default function AdminDashboard() {
  const { isAdmin, isConnected } = useWallet();
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = () => {
    setLoading(true);
    setError(null);
    fetchAllElections()
      .then(setElections)
      .catch(e => setError(e.message || 'Failed to load elections'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadData(); }, []);

  if (!isConnected) {
    return (
      <div className="container py-5">
        <div className="dv-card p-5 text-center">
          <Shield size={48} color="#a78bfa" className="mb-3" />
          <h4 className="mb-2">Admin Access Required</h4>
          <p className="text-muted">Please connect your MetaMask wallet to access the admin panel.</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="container py-5">
        <div className="dv-card p-5 text-center">
          <Shield size={48} color="#f87171" className="mb-3" />
          <h4 className="mb-2 text-danger">Unauthorized</h4>
          <p className="text-muted">Only the contract owner can access the admin dashboard.</p>
          <Link to="/" className="btn dv-btn-primary mt-3">Go Home</Link>
        </div>
      </div>
    );
  }

  const upcoming = elections.filter(e => e.status === 'upcoming');
  const active = elections.filter(e => e.status === 'active');
  const completed = elections.filter(e => e.status === 'completed');

  return (
    <div className="container-fluid py-4 px-4">
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h2 className="dv-page-title mb-1"><Shield size={24} className="me-2" />Admin Dashboard</h2>
          <p className="text-muted mb-0">Manage elections, candidates, and voters</p>
        </div>
        <Link to="/admin/create-election" className="btn dv-btn-primary">
          <Plus size={16} className="me-2" />Create Election
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Elections', value: elections.length, icon: <Vote size={22} />, cls: 'purple' },
          { label: 'Upcoming', value: upcoming.length, icon: <Clock size={22} />, cls: 'blue' },
          { label: 'Active', value: active.length, icon: <Loader size={22} />, cls: 'green' },
          { label: 'Completed', value: completed.length, icon: <CheckCircle size={22} />, cls: 'gray' },
        ].map(s => (
          <div key={s.label} className="col-6 col-md-3">
            <div className={`dv-stat-card dv-stat-${s.cls} p-4`}>
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="dv-stat-value">{loading ? '—' : s.value}</div>
                  <div className="dv-stat-label">{s.label}</div>
                </div>
                <div className="dv-stat-icon">{s.icon}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="row g-3 mb-4">
        <div className="col-12">
          <h5 className="dv-section-heading mb-3">Quick Actions</h5>
        </div>
        {[
          { to: '/admin/create-election', icon: <Vote size={20} />, label: 'Create Election', desc: 'Set up a new election with title and time' },
          { to: '/admin/candidates', icon: <BarChart3 size={20} />, label: 'Manage Candidates', desc: 'Add candidates to upcoming elections' },
          { to: '/admin/voters', icon: <UserCheck size={20} />, label: 'Approve Voters', desc: 'Whitelist wallet addresses for elections' },
        ].map(a => (
          <div key={a.to} className="col-md-4">
            <Link to={a.to} className="text-decoration-none">
              <div className="dv-action-card p-4 h-100">
                <div className="dv-action-icon mb-2">{a.icon}</div>
                <h6 className="dv-card-title mb-1">{a.label}</h6>
                <p className="text-muted small mb-0">{a.desc}</p>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Elections */}
      {error ? (
        <ErrorState message={error} retry={loadData} />
      ) : loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-purple" />
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <div className="mb-4">
              <h5 className="dv-section-heading mb-3">🟢 Active Elections</h5>
              <div className="row g-3">
                {active.map(e => <div key={e.id} className="col-md-4"><ElectionCard election={e} /></div>)}
              </div>
            </div>
          )}
          {upcoming.length > 0 && (
            <div className="mb-4">
              <h5 className="dv-section-heading mb-3">⏳ Upcoming Elections</h5>
              <div className="row g-3">
                {upcoming.map(e => <div key={e.id} className="col-md-4"><ElectionCard election={e} /></div>)}
              </div>
            </div>
          )}
          {completed.length > 0 && (
            <div className="mb-4">
              <h5 className="dv-section-heading mb-3">✅ Completed Elections</h5>
              <div className="row g-3">
                {completed.map(e => <div key={e.id} className="col-md-4"><ElectionCard election={e} /></div>)}
              </div>
            </div>
          )}
          {elections.length === 0 && (
            <div className="dv-card p-5 text-center">
              <Vote size={48} color="#a78bfa" className="mb-3" />
              <h5 className="mb-2">No Elections Yet</h5>
              <p className="text-muted mb-3">Create your first election to get started.</p>
              <Link to="/admin/create-election" className="btn dv-btn-primary">Create Election</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
