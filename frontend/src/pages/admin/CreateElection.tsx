import { useState } from 'react';
import { useWallet } from '../../contexts/WalletContext';
import { useToast } from '../../contexts/ToastContext';
import { txCreateElection } from '../../services/contractService';
import { ethers } from 'ethers';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Vote, ArrowLeft, Loader } from 'lucide-react';
import type { TxStatus } from '../../types';

export default function CreateElection() {
  const { isAdmin, isConnected, getSigner } = useWallet();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ title: '', startDate: '', startTime: '', endDate: '', endTime: '' });
  const [tx, setTx] = useState<TxStatus>({ status: 'idle' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = 'Election title is required';
    if (!form.startDate) errs.startDate = 'Start date is required';
    if (!form.startTime) errs.startTime = 'Start time is required';
    if (!form.endDate) errs.endDate = 'End date is required';
    if (!form.endTime) errs.endTime = 'End time is required';
    const startTs = getTimestamp(form.startDate, form.startTime);
    const endTs = getTimestamp(form.endDate, form.endTime);
    if (startTs && endTs && endTs <= startTs) errs.endDate = 'End time must be after start time';
    if (startTs && startTs < Math.floor(Date.now() / 1000)) errs.startDate = 'Start time must be in the future';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const getTimestamp = (date: string, time: string) => {
    if (!date || !time) return 0;
    return Math.floor(new Date(`${date}T${time}:00`).getTime() / 1000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const provider = getSigner();
    if (!provider) { addToast('error', 'No Wallet', 'Please connect your wallet'); return; }
    const startTs = getTimestamp(form.startDate, form.startTime);
    const endTs = getTimestamp(form.endDate, form.endTime);
    setTx({ status: 'pending' });
    try {
      const signer = await provider.getSigner();
      const txResponse = await txCreateElection(signer as unknown as ethers.Signer, form.title, startTs, endTs);
      setTx({ status: 'pending', hash: txResponse.hash });
      await txResponse.wait();
      setTx({ status: 'success', hash: txResponse.hash });
      addToast('success', 'Election Created!', `"${form.title}" has been created on-chain.`);
      setTimeout(() => navigate('/admin'), 2000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Transaction failed';
      setTx({ status: 'error', error: msg });
      addToast('error', 'Transaction Failed', msg.slice(0, 100));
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
        <h2 className="dv-page-title mb-1"><Vote size={24} className="me-2" />Create Election</h2>
        <p className="text-muted">Submit a transaction to deploy a new election on Ethereum.</p>
      </div>

      <div className="dv-card p-4">
        {tx.status === 'success' ? (
          <div className="text-center py-4">
            <div className="dv-tx-success mb-3">✅</div>
            <h5 className="text-success mb-2">Election Created Successfully!</h5>
            <p className="text-muted small mb-3">Transaction confirmed on-chain.</p>
            {tx.hash && <div className="dv-tx-hash mb-3">Tx: {tx.hash.slice(0, 20)}...{tx.hash.slice(-6)}</div>}
            <Link to="/admin" className="btn dv-btn-primary">Back to Dashboard</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="dv-label">Election Title *</label>
              <input
                type="text"
                className={`form-control dv-input ${errors.title ? 'is-invalid' : ''}`}
                placeholder="e.g. Student Council Election 2025"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              />
              {errors.title && <div className="invalid-feedback">{errors.title}</div>}
            </div>

            <div className="row g-2 mb-3">
              <div className="col-7">
                <label className="dv-label">Start Date *</label>
                <input type="date" className={`form-control dv-input ${errors.startDate ? 'is-invalid' : ''}`}
                  value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
                {errors.startDate && <div className="invalid-feedback">{errors.startDate}</div>}
              </div>
              <div className="col-5">
                <label className="dv-label">Start Time *</label>
                <input type="time" className={`form-control dv-input ${errors.startTime ? 'is-invalid' : ''}`}
                  value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} />
                {errors.startTime && <div className="invalid-feedback">{errors.startTime}</div>}
              </div>
            </div>

            <div className="row g-2 mb-4">
              <div className="col-7">
                <label className="dv-label">End Date *</label>
                <input type="date" className={`form-control dv-input ${errors.endDate ? 'is-invalid' : ''}`}
                  value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
                {errors.endDate && <div className="invalid-feedback">{errors.endDate}</div>}
              </div>
              <div className="col-5">
                <label className="dv-label">End Time *</label>
                <input type="time" className={`form-control dv-input ${errors.endTime ? 'is-invalid' : ''}`}
                  value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} />
                {errors.endTime && <div className="invalid-feedback">{errors.endTime}</div>}
              </div>
            </div>

            {tx.status === 'pending' && (
              <div className="dv-tx-pending mb-3 p-3">
                <Loader size={16} className="me-2 spin" />
                {tx.hash ? 'Waiting for confirmation...' : 'Submitting to MetaMask...'}
                {tx.hash && <div className="dv-tx-hash mt-2">Tx: {tx.hash.slice(0, 20)}...{tx.hash.slice(-6)}</div>}
              </div>
            )}

            {tx.status === 'error' && (
              <div className="alert dv-alert-danger mb-3">
                <strong>Transaction failed:</strong> {tx.error?.slice(0, 350)}
              </div>
            )}

            <button type="submit" className="btn dv-btn-primary w-100" disabled={tx.status === 'pending'}>
              {tx.status === 'pending' ? <><Loader size={16} className="me-2 spin" />Processing...</> : 'Create Election via MetaMask'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
