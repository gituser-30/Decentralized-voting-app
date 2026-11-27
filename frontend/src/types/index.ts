export interface Election {
  id: number;
  title: string;
  startTime: number;
  endTime: number;
  exists: boolean;
  status: 'upcoming' | 'active' | 'completed';
  candidateCount?: number;
}

export interface Candidate {
  id: number;
  name: string;
  voteCount: number;
}

export interface WalletState {
  address: string | null;
  chainId: number | null;
  isConnected: boolean;
  isAdmin: boolean;
  isConnecting: boolean;
  error: string | null;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
}

export interface TxStatus {
  status: 'idle' | 'pending' | 'success' | 'error';
  hash?: string;
  error?: string;
}
