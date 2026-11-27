import { Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useEffect, useState } from 'react';
import { fetchAllElections } from '../services/contractService';
import type { Election } from '../types';
import { Shield, Zap, Lock, Globe, ChevronRight, Wallet, CheckCircle, BarChart3 } from 'lucide-react';
import ElectionCard from '../components/elections/ElectionCard';

export default function LandingPage() {
  const { isConnected, connect, isConnecting, error, switchToLocalhost } = useWallet();
  const [activeElections, setActiveElections] = useState<Election[]>([]);
  const [loadingElections, setLoadingElections] = useState(true);

  useEffect(() => {
    fetchAllElections()
      .then(all => setActiveElections(all.filter(e => e.status === 'active').slice(0, 3)))
      .catch(() => setActiveElections([]))
      .finally(() => setLoadingElections(false));
  }, []);

  return (
    <div className="dv-landing">
      {/* Hero Section */}
      <section className="dv-hero py-5">
        <div className="container text-center">
          <div className="dv-hero-badge mb-3">
            <Shield size={14} className="me-1" />
            Powered by Ethereum Blockchain
          </div>
          <h1 className="dv-hero-title">
            Decentralized Voting,
            <br />
            <span className="dv-gradient-text">Truly Transparent</span>
          </h1>
          <p className="dv-hero-subtitle mx-auto mb-4">
            DecentraVote brings democratic elections on-chain. Every vote is immutably recorded
            on Ethereum — verifiable by anyone, controlled by no single authority.
          </p>
          {error && (
            <div className="alert dv-alert-warning mb-3 mx-auto d-flex align-items-center justify-content-center gap-3 flex-wrap" style={{ maxWidth: 580 }}>
              <span>{error}</span>
              {isConnected && (
                <button className="btn btn-sm dv-btn-primary" onClick={switchToLocalhost}>
                  Switch to Localhost 8545
                </button>
              )}
            </div>
          )}
          <div className="d-flex gap-3 justify-content-center flex-wrap">
            {!isConnected ? (
              <button className="btn dv-btn-hero" onClick={connect} disabled={isConnecting}>
                <Wallet size={18} className="me-2" />
                {isConnecting ? 'Connecting...' : 'Connect MetaMask'}
              </button>
            ) : (
              <Link to="/elections" className="btn dv-btn-hero">
                View Elections <ChevronRight size={18} />
              </Link>
            )}
            <Link to="/elections" className="btn dv-btn-hero-outline">
              Browse Elections
            </Link>
          </div>
          <div className="dv-hero-stats d-flex justify-content-center gap-5 mt-5 flex-wrap">
            <div className="text-center">
              <div className="dv-stat-num">100%</div>
              <div className="dv-stat-label">On-Chain</div>
            </div>
            <div className="text-center">
              <div className="dv-stat-num">0</div>
              <div className="dv-stat-label">Central Servers</div>
            </div>
            <div className="text-center">
              <div className="dv-stat-num">∞</div>
              <div className="dv-stat-label">Verifiable</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="dv-section py-5">
        <div className="container">
          <h2 className="dv-section-title text-center mb-2">How It Works</h2>
          <p className="text-center text-muted mb-5">Three simple steps to participate in a blockchain election</p>
          <div className="row g-4">
            {[
              { icon: <Wallet size={28} />, step: '01', title: 'Connect Wallet', desc: 'Connect your MetaMask wallet to prove your identity. No personal data required — just your Ethereum address.' },
              { icon: <CheckCircle size={28} />, step: '02', title: 'Get Approved', desc: 'The election admin approves your wallet address for a specific election, granting you voting rights on-chain.' },
              { icon: <Zap size={28} />, step: '03', title: 'Cast Your Vote', desc: 'Select your candidate and confirm the transaction in MetaMask. Your vote is permanently recorded on Ethereum.' },
            ].map(item => (
              <div key={item.step} className="col-md-4">
                <div className="dv-card dv-how-card p-4 h-100 text-center">
                  <div className="dv-how-step">{item.step}</div>
                  <div className="dv-how-icon mb-3">{item.icon}</div>
                  <h5 className="dv-card-title mb-2">{item.title}</h5>
                  <p className="text-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Active Elections Preview */}
      {!loadingElections && activeElections.length > 0 && (
        <section className="dv-section py-5 dv-section-alt">
          <div className="container">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <h2 className="dv-section-title mb-1">Active Elections</h2>
                <p className="text-muted mb-0">Live elections happening right now</p>
              </div>
              <Link to="/elections" className="btn dv-btn-outline">
                View All <ChevronRight size={16} />
              </Link>
            </div>
            <div className="row g-4">
              {activeElections.map(e => (
                <div key={e.id} className="col-md-4">
                  <ElectionCard election={e} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Features */}
      <section className="dv-section py-5">
        <div className="container">
          <h2 className="dv-section-title text-center mb-2">Why Blockchain Voting?</h2>
          <p className="text-center text-muted mb-5">Built on Ethereum for maximum transparency and security</p>
          <div className="row g-4">
            {[
              { icon: <Lock size={24} />, title: 'Tamper-Proof', desc: 'Smart contracts enforce voting rules automatically. No admin can alter results once recorded on-chain.' },
              { icon: <Globe size={24} />, title: 'Publicly Verifiable', desc: 'Every vote transaction is visible on the Ethereum blockchain. Anyone can independently audit the results.' },
              { icon: <Shield size={24} />, title: 'Permission-Controlled', desc: 'Only the contract owner can create elections. Only approved wallets can vote. Enforced by code, not policy.' },
              { icon: <BarChart3 size={24} />, title: 'Real-Time Results', desc: 'Vote counts are retrieved directly from the blockchain. No delays, no manipulation possible.' },
              { icon: <Zap size={24} />, title: 'Instant Confirmation', desc: 'MetaMask confirms your transaction. Once mined, your vote is immutably part of Ethereum history.' },
              { icon: <CheckCircle size={24} />, title: 'One Vote Per Wallet', desc: 'The smart contract enforces one vote per approved wallet per election. No double-voting possible.' },
            ].map(f => (
              <div key={f.title} className="col-md-4 col-sm-6">
                <div className="dv-feature-card d-flex gap-3 p-4">
                  <div className="dv-feature-icon flex-shrink-0">{f.icon}</div>
                  <div>
                    <h6 className="dv-card-title mb-1">{f.title}</h6>
                    <p className="text-muted small mb-0">{f.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="dv-section py-5 dv-section-cta">
        <div className="container text-center">
          <h2 className="dv-section-title mb-3">Ready to Vote on the Blockchain?</h2>
          <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 500 }}>
            Connect your MetaMask wallet and participate in transparent, verifiable democratic elections.
          </p>
          <div className="d-flex gap-3 justify-content-center flex-wrap">
            {!isConnected && (
              <button className="btn dv-btn-hero" onClick={connect} disabled={isConnecting}>
                <Wallet size={18} className="me-2" />
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            )}
            <Link to="/elections" className="btn dv-btn-hero-outline">
              Browse Elections
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
