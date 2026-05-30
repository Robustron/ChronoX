export const chronoxTimeTokenAbi = [
  {
    type: "function",
    name: "mintPreparedToken",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "tokenId", type: "uint256" },
      { name: "slotStart", type: "uint64" },
      { name: "slotEnd", type: "uint64" },
      { name: "durationMinutes", type: "uint32" },
      { name: "focusScore", type: "uint16" },
      { name: "rateCents", type: "uint128" },
      { name: "tokenUri", type: "string" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "reserveToken",
    stateMutability: "nonpayable",
    inputs: [
      { name: "tokenId", type: "uint256" },
      { name: "holder", type: "address" },
      { name: "reservationHash", type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "consumeToken",
    stateMutability: "nonpayable",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [],
  },
] as const;
