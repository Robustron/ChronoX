export type BlockchainMode = "shadow" | "live";

export interface PublicBlockchainConfig {
  mode: BlockchainMode;
  chainId: number;
  chainName: string;
  tokenStandard: "ERC1155";
  collectionName: string;
  contractAddress: string;
  custodyAddress: string;
  explorerBaseUrl: string;
}

const DEFAULT_CONTRACT_ADDRESS = "0x0000000000000000000000000000000000000000";
const DEFAULT_EXPLORER_BASE_URL = "https://sepolia.basescan.org";

export function getPublicBlockchainConfig(): PublicBlockchainConfig {
  return {
    mode: process.env.NEXT_PUBLIC_BLOCKCHAIN_MODE === "live" ? "live" : "shadow",
    chainId: Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? "84532"),
    chainName: process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Base Sepolia",
    tokenStandard: "ERC1155",
    collectionName: process.env.NEXT_PUBLIC_TOKEN_COLLECTION_NAME ?? "CronoX Time Tokens",
    contractAddress: process.env.NEXT_PUBLIC_TOKEN_CONTRACT_ADDRESS ?? DEFAULT_CONTRACT_ADDRESS,
    custodyAddress:
      process.env.NEXT_PUBLIC_TOKEN_CUSTODY_ADDRESS ?? DEFAULT_CONTRACT_ADDRESS,
    explorerBaseUrl: process.env.NEXT_PUBLIC_CHAIN_EXPLORER_URL ?? DEFAULT_EXPLORER_BASE_URL,
  };
}

export function getTokenExplorerUrl(onchainTokenId: string | null | undefined) {
  const config = getPublicBlockchainConfig();
  if (
    !onchainTokenId ||
    !config.contractAddress ||
    config.contractAddress === DEFAULT_CONTRACT_ADDRESS
  ) {
    return null;
  }

  return `${config.explorerBaseUrl}/token/${config.contractAddress}?a=${onchainTokenId}`;
}
