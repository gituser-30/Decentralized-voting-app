import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useWallet } from '../../contexts/WalletContext';
import { Wallet, Shield, ChevronDown, Menu, X, LogOut, LayoutDashboard, Vote } from 'lucide-react';
import { useState } from 'react';

function shortenAddress(addr: string) {
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function getNetworkName(chainId: number | null) {
  if (chainId === 31337) return 'Localhost';
  if (chainId === 11155111) return 'Sepolia';
  return chainId ? `Chain ${chainId}` : 'Unknown';
}

export default function Navbar() {
  const { address, chainId, isConnected, isAdmin, isConnecting, connect, disconnect, switchToLocalhost } = useWallet();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const handleDisconnect = () => {
    disconnect();
    setDropdownOpen(false);
    navigate('/');
  };

  return (
    <nav className="dv-navbar navbar navbar-expand-lg">
      <div className="container-fluid px-4">
        <Link className="navbar-brand dv-brand" to="/">
          <span className="dv-brand-icon">⬡</span>
          <span className="dv-brand-text">DecentraVote</span>
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X size={22} color="#a78bfa" /> : <Menu size={22} color="#a78bfa" />}
        </button>

        <div className={`collapse navbar-collapse ${mobileOpen ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link dv-nav-link" to="/elections" onClick={() => setMobileOpen(false)}>
                Elections
              </NavLink>
            </li>
            {isConnected && !isAdmin && (
              <li className="nav-item">
                <NavLink className="nav-link dv-nav-link" to="/voter" onClick={() => setMobileOpen(false)}>
                  My Dashboard
                </NavLink>
              </li>
            )}
            {isAdmin && (
              <li className="nav-item dropdown">
                <span className="nav-link dv-nav-link dv-admin-link d-flex align-items-center gap-1" style={{ cursor: 'pointer' }}>
                  <Shield size={14} />
                  Admin
                </span>
                <ul className="dropdown-menu dv-dropdown">
                  <li><NavLink className="dropdown-item dv-dropdown-item" to="/admin" onClick={() => setMobileOpen(false)}><LayoutDashboard size={14} className="me-2" />Dashboard</NavLink></li>
                  <li><NavLink className="dropdown-item dv-dropdown-item" to="/admin/create-election" onClick={() => setMobileOpen(false)}><Vote size={14} className="me-2" />Create Election</NavLink></li>
                  <li><NavLink className="dropdown-item dv-dropdown-item" to="/admin/candidates" onClick={() => setMobileOpen(false)}><span className="me-2">👤</span>Add Candidates</NavLink></li>
                  <li><NavLink className="dropdown-item dv-dropdown-item" to="/admin/voters" onClick={() => setMobileOpen(false)}><span className="me-2">✅</span>Approve Voters</NavLink></li>
                </ul>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2">
            {isConnected && chainId && (
              chainId === 31337 || chainId === 11155111 ? (
                <span className="dv-network-badge badge dv-badge-green">
                  {getNetworkName(chainId)}
                </span>
              ) : (
                <button
                  className="btn btn-sm dv-network-badge badge dv-badge-red"
                  onClick={switchToLocalhost}
                  title="Click to switch to Hardhat Localhost (31337)"
                  style={{ cursor: 'pointer' }}
                >
                  {getNetworkName(chainId)} — Switch to Localhost
                </button>
              )
            )}

            {!isConnected ? (
              <button className="btn dv-btn-connect" onClick={connect} disabled={isConnecting}>
                <Wallet size={16} className="me-2" />
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            ) : (
              <div className="position-relative">
                <button
                  className="btn dv-btn-wallet d-flex align-items-center gap-2"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                >
                  <span className="dv-wallet-dot" />
                  {shortenAddress(address!)}
                  {isAdmin && <Shield size={12} color="#a78bfa" />}
                  <ChevronDown size={14} />
                </button>
                {dropdownOpen && (
                  <div className="dv-wallet-dropdown position-absolute end-0 mt-1">
                    <div className="dv-wallet-info">
                      <small className="text-muted">Connected as</small>
                      <div className="dv-wallet-addr">{address}</div>
                      {isAdmin && <span className="badge dv-badge-admin mt-1">Admin</span>}
                    </div>
                    <hr className="my-2 border-secondary" />
                    <button className="dv-dropdown-btn w-100" onClick={handleDisconnect}>
                      <LogOut size={14} className="me-2" />
                      Disconnect
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
