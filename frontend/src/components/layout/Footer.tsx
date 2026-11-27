import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="dv-footer mt-auto">
      <div className="container-fluid px-4 py-4">
        <div className="row align-items-center">
          <div className="col-md-4 mb-3 mb-md-0">
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="dv-brand-icon">⬡</span>
              <span className="dv-brand-text fw-bold">DecentraVote</span>
            </div>
            <small className="text-muted">Decentralized E-Voting on Ethereum</small>
          </div>
          <div className="col-md-4 text-center mb-3 mb-md-0">
            <div className="d-flex justify-content-center gap-4">
              <Link to="/elections" className="dv-footer-link">Elections</Link>
              <Link to="/voter" className="dv-footer-link">Voter Portal</Link>
              <Link to="/admin" className="dv-footer-link">Admin</Link>
            </div>
          </div>
          <div className="col-md-4 text-md-end">
            <small className="text-muted">
              Powered by Ethereum &amp; Hardhat &bull; Built with React + Vite
            </small>
          </div>
        </div>
        <hr className="dv-footer-divider my-3" />
        <div className="text-center">
          <small className="text-muted">
            ⚠️ Votes are publicly recorded on-chain. This system does not provide anonymous ballots.
          </small>
        </div>
      </div>
    </footer>
  );
}
