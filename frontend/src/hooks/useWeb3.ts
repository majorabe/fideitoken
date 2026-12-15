/**
 * @title useWeb3 Hook
 * @dev Handle Web3 connection and contract interactions
 */

import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { ContractAddresses, UserState } from "@/types/contracts";

declare global {
  interface Window {
    ethereum?: any;
  }
}

export function useWeb3() {
  const [user, setUser] = useState<UserState>({
    address: null,
    balance: BigInt(0),
    isConnected: false,
    chainId: 31337, // Anvil default
  });

  const [provider, setProvider] = useState<ethers.Provider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [contracts, setContracts] = useState<ContractAddresses | null>(null);

  // Load contract addresses
  useEffect(() => {
    async function loadAddresses() {
      try {
        const response = await fetch("/config/contracts.local.json");
        const data = await response.json();
        setContracts(data.contracts);
      } catch (error) {
        console.log("Local contracts config not found, using defaults");
      }
    }

    loadAddresses();
  }, []);

  // Connect to MetaMask
  const connectWallet = async () => {
    if (!window.ethereum) {
      alert("MetaMask not installed");
      return;
    }

    try {
      // Request accounts
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      // Create provider and signer
      const ethProvider = new ethers.BrowserProvider(window.ethereum);
      const ethSigner = await ethProvider.getSigner();
      const address = accounts[0];

      // Get balance
      const balance = await ethProvider.getBalance(address);

      // Get chain ID
      const network = await ethProvider.getNetwork();

      setProvider(ethProvider);
      setSigner(ethSigner);
      setUser({
        address,
        balance: balance,
        isConnected: true,
        chainId: Number(network.chainId),
      });

      console.log(`✅ Connected to ${address}`);
      console.log(`Chain ID: ${network.chainId}`);
    } catch (error) {
      console.error("Failed to connect:", error);
    }
  };

  // Disconnect wallet
  const disconnectWallet = () => {
    setUser({
      address: null,
      balance: BigInt(0),
      isConnected: false,
      chainId: 31337,
    });
    setProvider(null);
    setSigner(null);
  };

  // Add Anvil network to MetaMask
  const addAnvilNetwork = async () => {
    if (!window.ethereum) {
      alert("MetaMask not installed");
      return;
    }

    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: "0x7a69", // 31337 in hex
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

      console.log("✅ Anvil network added");
    } catch (error) {
      console.error("Failed to add network:", error);
    }
  };

  // Get contract instance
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

  return {
    user,
    provider,
    signer,
    contracts,
    connectWallet,
    disconnectWallet,
    addAnvilNetwork,
    getContract,
  };
}
