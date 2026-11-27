import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useWallet } from '../../contexts/WalletContext';
import { useToast } from '../../contexts/ToastContext';
import { fetchElection, fetchCandidates, fetchIsApprovedVoter, fetchHasVoterVoted, txVote } from '../../services/contractService';
import { ethers } from 'ethers';
import type { Election, Candidate, TxStatus } from '../../types';
import { Wallet, CheckCircle, XCircle, Loader, ArrowLeft, Vote } from 'lucide-react';
import ErrorState from '../../components/ui/ErrorState';

export default function VotingPage() {
  const { id } = useParams<{ id: string }>();
  const electionId = Number(id);
  const { isConnected, address, connect, getSigner, isConnecting } = useWallet();
  const { addToast } = useToast();

  const [election, setElection] = useState<Election | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isApproved, setIsApproved] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [tx, setTx] = useState<TxStatus>({ status: 'idle' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [el, cands] = await Promise.all([fetchElection(electionId), fetchCandidates(electionId)]);
      setElection(el);
      setCandidates(cands);
      if (address) {
        const [approved, voted] = await Promise.all([
          fetchIsApprovedVoter(electionId, address),
          fetchHasVoterVoted(electionId, address),
        ]);
        setIsApproved(approved);
        setHasVoted(voted);
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [electionId, address]);

  const handleVote = async () => {
    if (!selected || !getSigner()) return;
    setShowConfirm(false);
    setTx({ status: 'pending' });
    try {
      const signer = await getSigner()!.getSigner();
      const txResponse = await txVote(signer as unknown as ethers.Signer, electionId, selected);
      setTx({ status: 'pending', hash: txResponse.hash });
      await txResponse.wait();
      setTx({ status: 'success', hash: txResponse.hash });
      setHasVoted(true);
      addToast('success', 'Vote Cast!', 'Your vote has been recorded on-chain.');
      // Refresh candidates to show updated counts
      const updated = await fetchCandidates(electionId);
      setCandidates(updated);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed';
      setTx({ status: 'error', error: msg });
      addToast('error', 'Vote Failed', msg.slice(0, 100));
    }
  };

  if (loading) return <div className="text-center py-5"><div className="spinner-border text-purple" /></div>;
  if (error || !election) return <ErrorState message={error ?? 'Election not found'} retry={load} />;

  const selectedCandidate = candidates.find(c => c.id === selected);

  // Guard states
  if (election.status === 'upcoming') {
    return (
      <div className="container py-5" style={{ maxWidth: 500 }}>
        <div className="dv-card p-5 text-center">
          <span className="display-4 mb-3">⏳</span>
          <h4>Election Not Started</h4>
          <p className="text-muted">This election hasn't started yet.</p>
          <Link to={`/elections/${electionId}`} className="btn dv-btn-primary mt-3">View Details</Link>
        </div>
      </div>
    );
  }

  if (election.status === 'completed') {
    return (
      <div className="container py-5" style={{ maxWidth: 500 }}>
        <div className="dv-card p-5 text-center">
          <span className="display-4 mb-3">✅</span>
          <h4>Election Ended</h4>
          <p className="text-muted">This election has concluded. View the results.</p>
          <Link to={`/elections/${electionId}/results`} className="btn dv-btn-primary mt-3">View Results</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4" style={{ maxWidth: 800 }}>
      <Link to={`/elections/${electionId}`} className="btn dv-btn-ghost btn-sm mb-4">
        <ArrowLeft size={16} className="me-1" />Back to Election Details
      </Link>

      <div className="mb-4">
        <h2 className="dv-page-title mb-1"><Vote size={24} className="me-2" />Cast Your Vote</h2>
        <p className="text-muted">{election.title} — Election #{election.id}</p>
      </div>

      {/* Wallet / eligibility status */}
      <div className="dv-card p-4 mb-4">
        {!isConnected ? (
          <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
            <div className="d-flex align-items-center gap-2">
              <XCircle size={20} color="#f87171" />
              <span>Wallet not connected</span>
            </div>
            <button className="btn dv-btn-primary" onClick={connect} disabled={isConnecting}>
              <Wallet size={16} className="me-2" />Connect MetaMask
            </button>
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            <div className="d-flex align-items-center gap-2">
              <CheckCircle size={16} color="#4ade80" />
              <small className="text-muted">Connected: <span className="dv-mono">{address}</span></small>
            </div>
            <div className="d-flex align-items-center gap-2">
              {isApproved
                ? <><CheckCircle size={16} color="#4ade80" /><small className="text-success">Approved to vote in this election</small></>
                : <><XCircle size={16} color="#f87171" /><small className="text-danger">Not approved to vote. Contact the election admin.</small></>}
            </div>
            {hasVoted && (
              <div className="d-flex align-items-center gap-2">
                <CheckCircle size={16} color="#60a5fa" />
                <small className="text-info">You have already voted in this election.</small>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Vote success state */}
      {(hasVoted && tx.status === 'success') && (
        <div className="dv-card p-5 text-center mb-4">
          <div className="dv-tx-success mb-3">🎉</div>
          <h4 className="text-success mb-2">Vote Cast Successfully!</h4>
          <p className="text-muted mb-3">Your vote for <strong>{selectedCandidate?.name}</strong> has been recorded on the Ethereum blockchain.</p>
          {tx.hash && <div className="dv-tx-hash mb-3">Transaction: {tx.hash}</div>}
          <Link to={`/elections/${electionId}/results`} className="btn dv-btn-primary">View Live Results</Link>
        </div>
      )}

      {/* Voting form */}
      {isConnected && isApproved && !hasVoted && tx.status !== 'success' && (
        <>
          <h5 className="dv-section-heading mb-3">Select a Candidate</h5>
          <div className="row g-3 mb-4">
            {candidates.map(c => (
              <div key={c.id} className="col-sm-6 col-md-4">
                <button
                  className={`dv-vote-card w-100 p-4 text-center ${selected === c.id ? 'selected' : ''}`}
                  onClick={() => setSelected(c.id)}
                  disabled={tx.status === 'pending'}
                >
                  <div className="dv-candidate-avatar mb-3">{c.name.charAt(0).toUpperCase()}</div>
                  <h6 className="dv-card-title mb-1">{c.name}</h6>
                  <span className="dv-election-id small">#{c.id}</span>
                  {selected === c.id && (
                    <div className="mt-2"><CheckCircle size={16} color="#a78bfa" /></div>
                  )}
                </button>
              </div>
            ))}
          </div>

          {tx.status === 'pending' && (
            <div className="dv-tx-pending p-3 mb-3">
              <Loader size={16} className="me-2 spin" />
              {tx.hash ? 'Waiting for blockchain confirmation...' : 'Please confirm in MetaMask...'}
              {tx.hash && <div className="dv-tx-hash mt-2">{tx.hash}</div>}
            </div>
          )}

          {tx.status === 'error' && (
            <div className="alert dv-alert-danger mb-3">
              <strong>Vote failed:</strong> {tx.error?.slice(0, 150)}
            </div>
          )}

          <button
            className="btn dv-btn-primary w-100"
            disabled={!selected || tx.status === 'pending'}
            onClick={() => setShowConfirm(true)}
          >
            {tx.status === 'pending' ? <><Loader size={16} className="spin me-2" />Processing...</> : `Vote for ${selectedCandidate?.name ?? '...'}`}
          </button>
        </>
      )}

      {/* Already voted, not in success state */}
      {hasVoted && tx.status !== 'success' && (
        <div className="dv-card p-4 text-center">
          <CheckCircle size={40} color="#60a5fa" className="mb-3" />
          <h5>You've Already Voted</h5>
          <p className="text-muted">Your vote has been recorded on-chain for this election.</p>
          <Link to={`/elections/${electionId}/results`} className="btn dv-btn-primary mt-3">View Results</Link>
        </div>
      )}

      {/* Confirm Modal */}
      {showConfirm && selectedCandidate && (
        <div className="dv-modal-backdrop" onClick={() => setShowConfirm(false)}>
          <div className="dv-modal" onClick={e => e.stopPropagation()}>
            <h5 className="dv-modal-title mb-3">Confirm Your Vote</h5>
            <div className="dv-candidate-card p-4 text-center mb-4">
              <div className="dv-candidate-avatar mb-2">{selectedCandidate.name.charAt(0).toUpperCase()}</div>
              <h5>{selectedCandidate.name}</h5>
              <span className="dv-election-id">Candidate #{selectedCandidate.id}</span>
            </div>
            <p className="text-muted small mb-4">
              This action will submit a transaction to the Ethereum blockchain. It cannot be undone.
            </p>
            <div className="d-flex gap-2">
              <button className="btn dv-btn-ghost flex-grow-1" onClick={() => setShowConfirm(false)}>Cancel</button>
              <button className="btn dv-btn-primary flex-grow-1" onClick={handleVote}>Confirm Vote</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
