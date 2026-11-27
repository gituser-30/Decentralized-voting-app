import { useEffect, useState } from 'react';
import { useWallet } from '../../contexts/WalletContext';
import { fetchAllElections, fetchHasVoterVoted, fetchIsApprovedVoter } from '../../services/contractService';
import type { Election } from '../../types';
import { Link } from 'react-router-dom';
import { Wallet, Vote, CheckCircle, XCircle, Clock, Loader } from 'lucide-react';
import ElectionCard from '../../components/elections/ElectionCard';

export default function VoterDashboard() {
  const { isConnected, address, chainId, connect, isConnecting } = useWallet();
  const [elections, setElections] = useState<Election[]>([]);
  const [loading, setLoading] = useState(true);
  const [approvalMap, setApprovalMap] = useState<Record<number, boolean>>({});
  const [votedMap, setVotedMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!isConnected || !address) return;
    setLoading(true);
    fetchAllElections().then(async (all) => {
      setElections(all);
      const approvals: Record<number, boolean> = {};
      const voted: Record<number, boolean> = {};
      await Promise.all(all.map(async e => {
        try {
          approvals[e.id] = await fetchIsApprovedVoter(e.id, address);
          voted[e.id] = await fetchHasVoterVoted(e.id, address);
        } catch { /* skip */ }
      }));
      setApprovalMap(approvals);
      setVotedMap(voted);
    }).finally(() => setLoading(false));
  }, [isConnected, address]);

  function getNetworkName(id: number | null) {
    if (id === 31337) return 'Localhost (Hardhat)';
    if (id === 11155111) return 'Sepolia Testnet';
    return id ? `Chain ${id}` : 'Unknown';
  }

  if (!isConnected) {
    return (
      <div className="container py-5" style={{ maxWidth: 500 }}>
        <div className="dv-card p-5 text-center">
          <Wallet size={48} color="#a78bfa" className="mb-3" />
          <h4 className="mb-2">Connect Your Wallet</h4>
          <p className="text-muted mb-4">Connect MetaMask to view your voter dashboard and participate in elections.</p>
          <button className="btn dv-btn-primary" onClick={connect} disabled={isConnecting}>
            {isConnecting ? <><Loader size={16} className="spin me-2" />Connecting...</> : <><Wallet size={16} className="me-2" />Connect MetaMask</>}
          </button>
        </div>
      </div>
    );
  }

  const upcoming = elections.filter(e => e.status === 'upcoming');
  const active = elections.filter(e => e.status === 'active');
  const completed = elections.filter(e => e.status === 'completed');

  return (
    <div className="container-fluid py-4 px-4">
      <div className="mb-4">
        <h2 className="dv-page-title mb-1"><Vote size={24} className="me-2" />Voter Dashboard</h2>
        <p className="text-muted">Your personal voting portal</p>
      </div>

      {/* Wallet Card */}
      <div className="dv-card p-4 mb-4">
        <div className="row align-items-center">
          <div className="col-md-6 mb-3 mb-md-0">
            <div className="d-flex align-items-center gap-3">
              <div className="dv-wallet-avatar">
                <Wallet size={22} />
              </div>
              <div>
                <div className="dv-label mb-0">Connected Wallet</div>
                <div className="dv-wallet-addr-full">{address}</div>
                <small className="text-muted">{getNetworkName(chainId)}</small>
              </div>
            </div>
          </div>
          <div className="col-md-6">
            <div className="row g-2">
              <div className="col-4 text-center">
                <div className="dv-mini-stat">{active.filter(e => approvalMap[e.id]).length}</div>
                <small className="text-muted">Can Vote</small>
              </div>
              <div className="col-4 text-center">
                <div className="dv-mini-stat">{Object.values(votedMap).filter(Boolean).length}</div>
                <small className="text-muted">Votes Cast</small>
              </div>
              <div className="col-4 text-center">
                <div className="dv-mini-stat">{elections.length}</div>
                <small className="text-muted">Elections</small>
              </div>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-purple" /></div>
      ) : (
        <>
          {/* Active elections with voting status */}
          {active.length > 0 && (
            <div className="mb-4">
              <h5 className="dv-section-heading mb-3">🟢 Active Elections</h5>
              <div className="row g-3">
                {active.map(e => (
                  <div key={e.id} className="col-md-6 col-lg-4">
                    <div className="dv-card p-4 h-100">
                      <div className="d-flex justify-content-between mb-3">
                        <span className="badge dv-badge-active">Active</span>
                        <span className="dv-election-id">#{e.id}</span>
                      </div>
                      <h6 className="dv-election-title mb-3">{e.title}</h6>
                      <div className="d-flex flex-column gap-2 mb-3">
                        <div className="d-flex align-items-center gap-2">
                          {approvalMap[e.id] ? (
                            <><CheckCircle size={14} color="#4ade80" /><small className="text-success">Approved to vote</small></>
                          ) : (
                            <><XCircle size={14} color="#f87171" /><small className="text-danger">Not approved</small></>
                          )}
                        </div>
                        {votedMap[e.id] && (
                          <div className="d-flex align-items-center gap-2">
                            <CheckCircle size={14} color="#60a5fa" />
                            <small className="text-info">Vote already cast</small>
                          </div>
                        )}
                      </div>
                      <div className="d-flex gap-2 mt-auto">
                        <Link to={`/elections/${e.id}`} className="btn dv-btn-outline btn-sm flex-grow-1">Details</Link>
                        {approvalMap[e.id] && !votedMap[e.id] && (
                          <Link to={`/elections/${e.id}/vote`} className="btn dv-btn-primary btn-sm flex-grow-1">Vote</Link>
                        )}
                        {votedMap[e.id] && (
                          <Link to={`/elections/${e.id}/results`} className="btn dv-btn-secondary btn-sm flex-grow-1">Results</Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming */}
          {upcoming.length > 0 && (
            <div className="mb-4">
              <h5 className="dv-section-heading mb-3"><Clock size={16} className="me-1" />Upcoming Elections</h5>
              <div className="row g-3">
                {upcoming.map(e => (
                  <div key={e.id} className="col-md-4">
                    <ElectionCard election={e} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Completed */}
          {completed.length > 0 && (
            <div className="mb-4">
              <h5 className="dv-section-heading mb-3">✅ Completed Elections</h5>
              <div className="row g-3">
                {completed.map(e => (
                  <div key={e.id} className="col-md-4">
                    <div className="dv-card p-4 h-100">
                      <div className="d-flex justify-content-between mb-3">
                        <span className="badge dv-badge-completed">Completed</span>
                        <span className="dv-election-id">#{e.id}</span>
                      </div>
                      <h6 className="dv-election-title mb-3">{e.title}</h6>
                      {votedMap[e.id] && (
                        <div className="d-flex align-items-center gap-2 mb-3">
                          <CheckCircle size={14} color="#4ade80" />
                          <small className="text-success">You voted in this election</small>
                        </div>
                      )}
                      <div className="d-flex gap-2 mt-auto">
                        <Link to={`/elections/${e.id}/results`} className="btn dv-btn-secondary btn-sm flex-grow-1">Results</Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {elections.length === 0 && (
            <div className="dv-card p-5 text-center">
              <Vote size={48} color="#a78bfa" className="mb-3" />
              <h5>No Elections Yet</h5>
              <p className="text-muted">No elections have been created yet. Check back soon!</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
