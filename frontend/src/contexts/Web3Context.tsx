/**
 * Sesión de cartera compartida por toda la app.
 * Antes cada componente tenía la suya y la barra podía decir "conectada"
 * mientras el panel pedía conectar de nuevo.
 */

"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { ethers } from "ethers";
import { ContractAddresses, UserState } from "@/types/contracts";

declare global {
  interface Window {
    ethereum?: any;
  }
}

interface Web3ContextValue {
  user: UserState;
  provider: ethers.Provider | null;
  signer: ethers.Signer | null;
  contracts: ContractAddresses | null;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  addAnvilNetwork: () => Promise<void>;
  getContract: (contractName: keyof ContractAddresses) => string;
}

const Web3Context = createContext<Web3ContextValue | null>(null);

const DISCONNECTED: UserState = {
  address: null,
  balance: BigInt(0),
  isConnected: false,
  chainId: 31337,
};

export function Web3Provider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserState>(DISCONNECTED);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [contracts, setContracts] = useState<ContractAddresses | null>(null);

  useEffect(() => {
    async function loadAddresses() {
      try {
        const response = await fetch("/config/contracts.local.json");
        const data = await response.json();
        setContracts(data.contracts);
      } catch {
        console.log("Local contracts config not found, using defaults");
      }
    }

    loadAddresses();
  }, []);

  const applyAccount = async (ethProvider: ethers.BrowserProvider, address: string) => {
    const ethSigner = await ethProvider.getSigner();
    const balance = await ethProvider.getBalance(address);
    const network = await ethProvider.getNetwork();

    setProvider(ethProvider);
    setSigner(ethSigner);
    setUser({
      address,
      balance,
      isConnected: true,
      chainId: Number(network.chainId),
    });
  };

  const disconnectWallet = () => {
    setUser(DISCONNECTED);
    setProvider(null);
    setSigner(null);
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask no está instalado");
      return;
    }

    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const ethProvider = new ethers.BrowserProvider(window.ethereum);
      await applyAccount(ethProvider, accounts[0]);
    } catch (error) {
      console.error("Failed to connect:", error);
    }
  };

  useEffect(() => {
    if (!window.ethereum) return;

    const ethereum = window.ethereum;

    const sync = async () => {
      try {
        const accounts = (await ethereum.request({ method: "eth_accounts" })) as string[];
        if (!accounts[0]) {
          disconnectWallet();
          return;
        }
        const ethProvider = new ethers.BrowserProvider(ethereum);
        await applyAccount(ethProvider, accounts[0]);
      } catch (error) {
        console.error("Failed to sync wallet:", error);
      }
    };

    sync();
    ethereum.on?.("accountsChanged", sync);
    ethereum.on?.("chainChanged", sync);

    return () => {
      ethereum.removeListener?.("accountsChanged", sync);
      ethereum.removeListener?.("chainChanged", sync);
    };
  }, []);

  const addAnvilNetwork = async () => {
    if (!window.ethereum) {
      alert("MetaMask no está instalado");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0x7a69",
            chainName: "Anvil Local",
            nativeCurrency: {
              name: "Ethereum",
              symbol: "ETH",
              decimals: 18,
            },
            rpcUrls: ["http://localhost:8545"],
            blockExplorerUrls: [],
          },
        ],
      });
    } catch (error) {
      console.error("Failed to add network:", error);
    }
  };

  const getContract = (contractName: keyof ContractAddresses) => {
    if (!signer || !contracts) {
      throw new Error("Not connected or contracts not loaded");
    }

    const address = contracts[contractName];
    if (!address) {
      throw new Error(`Contract ${contractName} not found`);
    }

    return address;
  };

  return (
    <Web3Context.Provider
      value={{
        user,
        provider,
        signer,
        contracts,
        connectWallet,
        disconnectWallet,
        addAnvilNetwork,
        getContract,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
}

export function useWeb3() {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error("useWeb3 debe usarse dentro de Web3Provider");
  }
  return context;
}
