export type NetworkId = "mainnet" | "testnet";

export const NETWORKS: Record<NetworkId, { rpcUrl: string; networkPassphrase: string }> = {
  mainnet: { rpcUrl: "https://mainnet.sorobanrpc.com", networkPassphrase: "Public Global Stellar Network ; September 2015" },
  testnet: { rpcUrl: "https://soroban-testnet.stellar.org", networkPassphrase: "Test SDF Network ; September 2015" },
};
