// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

contract CronoxTimeToken1155 is ERC1155, AccessControl {
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    struct TokenConfig {
        uint64 slotStart;
        uint64 slotEnd;
        uint32 durationMinutes;
        uint16 focusScore;
        uint128 rateCents;
        bool consumed;
    }

    mapping(uint256 => TokenConfig) public tokenConfigs;
    mapping(uint256 => bytes32) public reservationHashes;
    mapping(uint256 => string) private tokenUris;

    constructor(address admin, string memory baseUri) ERC1155(baseUri) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(RELAYER_ROLE, admin);
    }

    function mintPreparedToken(
        address to,
        uint256 tokenId,
        uint64 slotStart,
        uint64 slotEnd,
        uint32 durationMinutes,
        uint16 focusScore,
        uint128 rateCents,
        string calldata tokenUri
    ) external onlyRole(RELAYER_ROLE) {
        require(bytes(tokenUris[tokenId]).length == 0, "TOKEN_ALREADY_MINTED");

        tokenConfigs[tokenId] = TokenConfig({
            slotStart: slotStart,
            slotEnd: slotEnd,
            durationMinutes: durationMinutes,
            focusScore: focusScore,
            rateCents: rateCents,
            consumed: false
        });
        tokenUris[tokenId] = tokenUri;

        _mint(to, tokenId, 1, "");
    }

    function reserveToken(
        uint256 tokenId,
        address holder,
        bytes32 reservationHash
    ) external onlyRole(RELAYER_ROLE) {
        require(balanceOf(holder, tokenId) == 1, "TOKEN_NOT_HELD");
        reservationHashes[tokenId] = reservationHash;
    }

    function consumeToken(uint256 tokenId) external onlyRole(RELAYER_ROLE) {
        require(bytes(tokenUris[tokenId]).length != 0, "TOKEN_NOT_MINTED");
        tokenConfigs[tokenId].consumed = true;
    }

    function uri(uint256 tokenId) public view override returns (string memory) {
        string memory tokenUri = tokenUris[tokenId];
        if (bytes(tokenUri).length != 0) {
            return tokenUri;
        }

        return string.concat(super.uri(tokenId), Strings.toString(tokenId));
    }
}
