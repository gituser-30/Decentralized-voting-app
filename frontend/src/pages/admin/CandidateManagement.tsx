import { useEffect, useState } from 'react';
import { useWallet } from '../../contexts/WalletContext';
import { useToast } from '../../contexts/ToastContext';
import { fetchAllElections, fetchCandidates, txAddCandidate } from '../../services/contractService';
import { ethers } from 'ethers';
import { Link } from 'react-router-dom';
import { Shield, Users, Plus, Loader, ArrowLeft } from 'lucide-react';
import type { Election, Candidate, TxStatus } from '../../types';

export default function CandidateManagement() {
  const { isAdmin, isConnected, getSigner } = useWallet();
  const { addToast } = useToast();

  const [elections, setElections] = useState<Election[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [tx, setTx] = useState<TxStatus>({ status: 'idle' });
  const [loading, setLoading] = useState(true);
  const [candLoading, setCandLoading] = useState(false);

  useEffect(() => {
    fetchAllElections()
      .then(all => {
        const upcoming = all.filter(e => e.status === 'upcoming');
        setElections(upcoming);
        if (upcoming.length > 0) setSelectedId(upcoming[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setCandLoading(true);
    fetchCandidates(selectedId)
      .then(setCandidates)
      .finally(() => setCandLoading(false));
  }, [selectedId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setNameError('Candidate name is required'); return; }
    setNameError('');
    if (!selectedId) { addToast('error', 'No Election', 'Select an election first'); return; }
    const provider = getSigner();
    if (!provider) { addToast('error', 'No Wallet', 'Connect wallet first'); return; }
    setTx({ status: 'pending' });
    try {
      const signer = await provider.getSigner();
      const txResponse = await txAddCandidate(signer as unknown as ethers.Signer, selectedId, name.trim());
      setTx({ status: 'pending', hash: txResponse.hash });
      await txResponse.wait();
      setTx({ status: 'success', hash: txResponse.hash });
      addToast('success', 'Candidate Added', `"${name.trim()}" added to election #${selectedId}`);
      setName('');
      const updated = await fetchCandidates(selectedId);
      setCandidates(updated);
      setTimeout(() => setTx({ status: 'idle' }), 3000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed';
      setTx({ status: 'error', error: msg });
      addToast('error', 'Failed', msg.slice(0, 100));
    }
  };

  if (!isConnected || !isAdmin) {
    return (
      <div className="container py-5">
        <div className="dv-card p-5 text-center">
          <Shield size={48} color="#f87171" className="mb-3" />
          <h4 className="text-danger">Admin Access Required</h4>
          <Link to="/" className="btn dv-btn-primary mt-3">Go Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4" style={{ maxWidth: 760 }}>
      <div className="mb-4">
        <Link to="/admin" className="btn dv-btn-ghost btn-sm mb-3">
          <ArrowLeft size={16} className="me-1" />Back to Dashboard
        </Link>
        <h2 className="dv-page-title mb-1"><Users size={24} className="me-2" />Candidate Management</h2>
        <p className="text-muted">Add candidates to upcoming elections (before they start).</p>
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-purple" /></div>
      ) : elections.length === 0 ? (
        <div className="dv-card p-5 text-center">
          <Users size={40} color="#a78bfa" className="mb-3" />
          <h5>No Upcoming Elections</h5>
          <p className="text-muted">Create an election first to add candidates.</p>
          <Link to="/admin/create-election" className="btn dv-btn-primary">Create Election</Link>
        </div>
      ) : (
        <div className="row g-4">
          <div className="col-md-5">
            <div className="dv-card p-4">
              <h6 className="dv-section-heading mb-3">Select Election</h6>
              <div className="d-flex flex-column gap-2">
                {elections.map(e => (
                  <button
                    key={e.id}
                    className={`dv-election-select-btn ${selectedId === e.id ? 'active' : ''}`}
                    onClick={() => setSelectedId(e.id)}
                  >
                    <span className="dv-election-id-sm">#{e.id}</span>
                    <span className="ms-2">{e.title}</span>
                  </button>
                ))}
              </div>

              {selectedId && (
                <form onSubmit={handleAdd} className="mt-4">
                  <h6 className="dv-section-heading mb-3">Add Candidate</h6>
                  <div className="mb-3">
                    <input
                      type="text"
                      className={`form-control dv-input ${nameError ? 'is-invalid' : ''}`}
                      placeholder="Candidate name"
                      value={name}
                      onChange={e => { setName(e.target.value); setNameError(''); }}
                    />
                    {nameError && <div className="invalid-feedback">{nameError}</div>}
                  </div>

                  {tx.status === 'pending' && (
                    <div className="dv-tx-pending p-2 mb-3 small">
                      <Loader size={14} className="me-1 spin" />
                      {tx.hash ? 'Confirming...' : 'Waiting for MetaMask...'}
                    </div>
                  )}
                  {tx.status === 'success' && (
                    <div className="alert dv-alert-success mb-3 small py-2">✅ Candidate added!</div>
                  )}
                  {tx.status === 'error' && (
                    <div className="alert dv-alert-danger mb-3 small py-2">{tx.error?.slice(0, 100)}</div>
                  )}

                  <button type="submit" className="btn dv-btn-primary w-100" disabled={tx.status === 'pending'}>
                    {tx.status === 'pending' ? <><Loader size={14} className="spin me-1" />Adding...</> : <><Plus size={14} className="me-1" />Add Candidate</>}
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="col-md-7">
            <div className="dv-card p-4">
              <h6 className="dv-section-heading mb-3">
                Current Candidates {selectedId && `— Election #${selectedId}`}
              </h6>
              {candLoading ? (
                <div className="text-center py-3"><div className="spinner-border spinner-border-sm text-purple" /></div>
              ) : candidates.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <Users size={32} className="mb-2 opacity-50" />
                  <p className="mb-0">No candidates yet</p>
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {candidates.map(c => (
                    <div key={c.id} className="dv-candidate-row d-flex align-items-center justify-content-between p-3">
                      <div className="d-flex align-items-center gap-3">
                        <div className="dv-candidate-num">#{c.id}</div>
                        <span className="fw-medium">{c.name}</span>
                      </div>
                      <span className="badge dv-badge-vote">{c.voteCount} votes</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
