import { useEffect, useState } from 'react';
import { useWallet } from '../../contexts/WalletContext';
import { useToast } from '../../contexts/ToastContext';
import { fetchAllElections, fetchIsApprovedVoter, txApproveVoter } from '../../services/contractService';
import { ethers } from 'ethers';
import { Link } from 'react-router-dom';
import { Shield, UserCheck, Loader, ArrowLeft, CheckCircle } from 'lucide-react';
import type { Election, TxStatus } from '../../types';

function isValidAddress(addr: string) {
  return /^0x[0-9a-fA-F]{40}$/.test(addr);
}

export default function VoterApproval() {
  const { isAdmin, isConnected, getSigner } = useWallet();
  const { addToast } = useToast();

  const [elections, setElections] = useState<Election[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [voterAddr, setVoterAddr] = useState('');
  const [addrError, setAddrError] = useState('');
  const [approvalStatus, setApprovalStatus] = useState<boolean | null>(null);
  const [checkingApproval, setCheckingApproval] = useState(false);
  const [tx, setTx] = useState<TxStatus>({ status: 'idle' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllElections()
      .then(all => {
        const eligible = all.filter(e => e.status === 'upcoming' || e.status === 'active');
        setElections(eligible);
        if (eligible.length > 0) setSelectedId(eligible[0].id);
      })
      .finally(() => setLoading(false));
  }, []);

  const checkApproval = async () => {
    if (!isValidAddress(voterAddr) || !selectedId) return;
    setCheckingApproval(true);
    try {
      const approved = await fetchIsApprovedVoter(selectedId, voterAddr);
      setApprovalStatus(approved);
    } catch { setApprovalStatus(null); }
    finally { setCheckingApproval(false); }
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voterAddr.trim()) { setAddrError('Wallet address required'); return; }
    if (!isValidAddress(voterAddr)) { setAddrError('Invalid Ethereum address'); return; }
    setAddrError('');
    if (!selectedId) { addToast('error', 'No Election', 'Select an election'); return; }
    const provider = getSigner();
    if (!provider) { addToast('error', 'No Wallet', 'Connect wallet first'); return; }
    setTx({ status: 'pending' });
    try {
      const signer = await provider.getSigner();
      const txResponse = await txApproveVoter(signer as unknown as ethers.Signer, selectedId, voterAddr.trim());
      setTx({ status: 'pending', hash: txResponse.hash });
      await txResponse.wait();
      setTx({ status: 'success', hash: txResponse.hash });
      setApprovalStatus(true);
      addToast('success', 'Voter Approved', `${voterAddr.slice(0, 10)}... approved for election #${selectedId}`);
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
    <div className="container py-4" style={{ maxWidth: 640 }}>
      <div className="mb-4">
        <Link to="/admin" className="btn dv-btn-ghost btn-sm mb-3">
          <ArrowLeft size={16} className="me-1" />Back to Dashboard
        </Link>
        <h2 className="dv-page-title mb-1"><UserCheck size={24} className="me-2" />Voter Approval</h2>
        <p className="text-muted">Approve wallet addresses to vote in specific elections.</p>
      </div>

      {loading ? (
        <div className="text-center py-5"><div className="spinner-border text-purple" /></div>
      ) : elections.length === 0 ? (
        <div className="dv-card p-5 text-center">
          <UserCheck size={40} color="#a78bfa" className="mb-3" />
          <h5>No Eligible Elections</h5>
          <p className="text-muted">Voters can only be approved before an election starts.</p>
        </div>
      ) : (
        <div className="dv-card p-4">
          <form onSubmit={handleApprove}>
            {/* Election select */}
            <div className="mb-4">
              <label className="dv-label">Select Election</label>
              <select
                className="form-select dv-input"
                value={selectedId ?? ''}
                onChange={e => { setSelectedId(Number(e.target.value)); setApprovalStatus(null); }}
              >
                {elections.map(e => (
                  <option key={e.id} value={e.id}>#{e.id} — {e.title} ({e.status})</option>
                ))}
              </select>
            </div>

            {/* Voter address */}
            <div className="mb-3">
              <label className="dv-label">Voter Wallet Address</label>
              <div className="input-group">
                <input
                  type="text"
                  className={`form-control dv-input ${addrError ? 'is-invalid' : ''}`}
                  placeholder="0x..."
                  value={voterAddr}
                  onChange={e => { setVoterAddr(e.target.value); setAddrError(''); setApprovalStatus(null); setTx({ status: 'idle' }); }}
                />
                <button
                  type="button"
                  className="btn dv-btn-secondary"
                  onClick={checkApproval}
                  disabled={!isValidAddress(voterAddr) || !selectedId || checkingApproval}
                >
                  {checkingApproval ? <Loader size={14} className="spin" /> : 'Check'}
                </button>
                {addrError && <div className="invalid-feedback">{addrError}</div>}
              </div>
            </div>

            {/* Approval status */}
            {approvalStatus !== null && (
              <div className={`alert ${approvalStatus ? 'dv-alert-success' : 'dv-alert-info'} mb-3`}>
                {approvalStatus
                  ? <><CheckCircle size={16} className="me-2" />This address is already approved for this election.</>
                  : '⚪ This address is not yet approved.'}
              </div>
            )}

            {/* Tx states */}
            {tx.status === 'pending' && (
              <div className="dv-tx-pending p-3 mb-3">
                <Loader size={16} className="me-2 spin" />
                {tx.hash ? 'Waiting for confirmation...' : 'Waiting for MetaMask...'}
                {tx.hash && <div className="dv-tx-hash mt-2">Tx: {tx.hash.slice(0, 20)}...{tx.hash.slice(-6)}</div>}
              </div>
            )}
            {tx.status === 'success' && (
              <div className="alert dv-alert-success mb-3">
                <CheckCircle size={16} className="me-2" />Voter approved successfully!
                {tx.hash && <div className="dv-tx-hash mt-1">Tx: {tx.hash.slice(0, 20)}...{tx.hash.slice(-6)}</div>}
              </div>
            )}
            {tx.status === 'error' && (
              <div className="alert dv-alert-danger mb-3">{tx.error?.slice(0, 150)}</div>
            )}

            <button
              type="submit"
              className="btn dv-btn-primary w-100"
              disabled={tx.status === 'pending' || approvalStatus === true}
            >
              {tx.status === 'pending'
                ? <><Loader size={16} className="spin me-2" />Processing...</>
                : approvalStatus === true
                  ? 'Already Approved'
                  : <><UserCheck size={16} className="me-2" />Approve Voter via MetaMask</>}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
