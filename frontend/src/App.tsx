import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { WalletProvider } from './contexts/WalletContext';
import { ToastProvider } from './contexts/ToastContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ToastContainer from './components/ui/ToastContainer';

// Pages
import LandingPage from './pages/LandingPage';
import ElectionsList from './pages/elections/ElectionsList';
import ElectionDetail from './pages/elections/ElectionDetail';
import VotingPage from './pages/elections/VotingPage';
import ResultsPage from './pages/elections/ResultsPage';
import VoterDashboard from './pages/voter/VoterDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import CreateElection from './pages/admin/CreateElection';
import CandidateManagement from './pages/admin/CandidateManagement';
import VoterApproval from './pages/admin/VoterApproval';

import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/global.css';

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <WalletProvider>
          <div className="dv-app">
            <Navbar />
            <main className="dv-main flex-grow-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/elections" element={<ElectionsList />} />
                <Route path="/elections/:id" element={<ElectionDetail />} />
                <Route path="/elections/:id/vote" element={<VotingPage />} />
                <Route path="/elections/:id/results" element={<ResultsPage />} />
                <Route path="/voter" element={<VoterDashboard />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/create-election" element={<CreateElection />} />
                <Route path="/admin/candidates" element={<CandidateManagement />} />
                <Route path="/admin/voters" element={<VoterApproval />} />
              </Routes>
            </main>
            <Footer />
            <ToastContainer />
          </div>
        </WalletProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
