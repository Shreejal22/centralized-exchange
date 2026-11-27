import { Routes, Route, Navigate } from 'react-router-dom';
import { LandingPage } from './pages/landing/LandingPage';
import { TerminalPage } from './pages/terminal/TerminalPage';
import { MarketsPage } from './pages/markets/MarketsPage';
import { FuturesPage } from './pages/futures/FuturesPage';
import { EarnPage } from './pages/earn/EarnPage';
import { FeesPage } from './pages/fees/FeesPage';
import { InstitutionsPage } from './pages/institutions/InstitutionsPage';
import { SolvencyPage } from './pages/solvency/SolvencyPage';
import { AuthPage } from './pages/auth/AuthPage';
import { LearnPage } from './pages/learn/LearnPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/signup" element={<AuthPage initialMode="signup" />} />
      <Route path="/login" element={<AuthPage initialMode="login" />} />
      <Route path="/trade/:pair" element={<TerminalPage />} />
      <Route path="/markets" element={<MarketsPage />} />
      <Route path="/futures" element={<TerminalPage defaultFutures />} />
      <Route path="/futures/:pair" element={<TerminalPage defaultFutures />} />
      <Route path="/futures-overview" element={<FuturesPage />} />
      <Route path="/earn" element={<EarnPage />} />
      <Route path="/learn" element={<LearnPage />} />
      <Route path="/fees" element={<FeesPage />} />
      <Route path="/institutions" element={<InstitutionsPage />} />
      <Route path="/solvency" element={<SolvencyPage />} />
      <Route path="/reserves" element={<SolvencyPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;