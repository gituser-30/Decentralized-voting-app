import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { ethers } from 'ethers';
import { SUPPORTED_CHAIN_IDS } from '../constants/contract';
import { fetchOwner } from '../services/contractService';
import type { WalletState } from '../types';

interface WalletContextType extends WalletState {
  connect: () => Promise<void>;
  disconnect: () => void;
  switchToLocalhost: () => Promise<void>;
  getSigner: () => ethers.BrowserProvider | null;
}

const WalletContext = createContext<WalletContextType | null>(null);

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener: (event: string, handler: (...args: unknown[]) => void) => void;
      isMetaMask?: boolean;
    };
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WalletState>({
    address: null,
    chainId: null,
    isConnected: false,
    isAdmin: false,
    isConnecting: false,
    error: null,
  });

  const browserProvider = React.useRef<ethers.BrowserProvider | null>(null);

  const checkAdmin = useCallback(async (address: string) => {
    try {
      const owner = await fetchOwner();
      return owner.toLowerCase() === address.toLowerCase();
    } catch {
      return false;
    }
  }, []);

  const updateState = useCallback(async (address: string | null, chainId: number | null) => {
    if (!address) {
      setState(prev => ({ ...prev, address: null, chainId: null, isConnected: false, isAdmin: false, isConnecting: false }));
      return;
    }
    const isAdmin = await checkAdmin(address);
    setState(prev => ({
      ...prev,
      address,
      chainId,
      isConnected: true,
      isAdmin,
      isConnecting: false,
      error: !SUPPORTED_CHAIN_IDS.includes(chainId ?? 0) ? `Unsupported network (chain ID: ${chainId}). Switch to Localhost 8545 or Sepolia.` : null,
    }));
  }, [checkAdmin]);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setState(prev => ({ ...prev, error: 'MetaMask not detected. Please install MetaMask.' }));
      return;
    }
    setState(prev => ({ ...prev, isConnecting: true, error: null }));
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      const provider = new ethers.BrowserProvider(window.ethereum);
      browserProvider.current = provider;
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const network = await provider.getNetwork();
      await updateState(address, Number(network.chainId));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      setState(prev => ({ ...prev, isConnecting: false, error: msg }));
    }
  }, [updateState]);

  const disconnect = useCallback(() => {
    browserProvider.current = null;
    setState({ address: null, chainId: null, isConnected: false, isAdmin: false, isConnecting: false, error: null });
  }, []);

  const getSigner = useCallback(() => {
    if (!window.ethereum) return null;
    const provider = new ethers.BrowserProvider(window.ethereum);
    browserProvider.current = provider;
    return provider;
  }, []);

  const switchToLocalhost = useCallback(async () => {
    if (!window.ethereum) return;
    const chainIdHex = '0x7a69'; // 31337
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }],
      });
    } catch (err: unknown) {
      const code = (err as { code?: number })?.code;
      if (code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: chainIdHex,
            chainName: 'Hardhat Localhost',
            rpcUrls: ['http://127.0.0.1:8545'],
            nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
          }],
        });
      }
    }
  }, []);

  // Auto-detect existing connection
  useEffect(() => {
    if (!window.ethereum) return;
    (async () => {
      try {
        const accounts = await window.ethereum!.request({ method: 'eth_accounts' }) as string[];
        if (accounts.length > 0) {
          const provider = new ethers.BrowserProvider(window.ethereum!);
          browserProvider.current = provider;
          const network = await provider.getNetwork();
          await updateState(accounts[0], Number(network.chainId));
        }
      } catch { /* silent */ }
    })();
  }, [updateState]);

  // Listen for account/chain changes
  useEffect(() => {
    if (!window.ethereum) return;
    const handleAccountsChanged = async (accounts: unknown) => {
      const accs = accounts as string[];
      if (accs.length === 0) {
        disconnect();
      } else {
        const provider = new ethers.BrowserProvider(window.ethereum!);
        browserProvider.current = provider;
        const network = await provider.getNetwork();
        await updateState(accs[0], Number(network.chainId));
      }
    };
    const handleChainChanged = () => window.location.reload();
    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);
    return () => {
      window.ethereum?.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener('chainChanged', handleChainChanged);
    };
  }, [disconnect, updateState]);

  return (
    <WalletContext.Provider value={{ ...state, connect, disconnect, switchToLocalhost, getSigner }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
}
