// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title BlindPot — a confidential raffle on the Zama Protocol (FHEVM)
/// @author kace21
/// @notice Tickets are plain Sepolia ETH. The winning ticket is drawn as an
/// ENCRYPTED random number on-chain (FHE.randEuint32 + FHE.rem), so nobody —
/// not even the deployer or any player — can know the winner before the
/// public-decryption reveal. The reveal is verified on-chain with
/// FHE.checkSignatures, so anyone can verify the outcome is the true
/// decrypted draw and not a value the caller invented.
/// @dev No encrypted user inputs are needed: players only send ETH, which
/// keeps the frontend a plain ethers dApp (no relayer SDK in the browser).
/// The only FHE operations are randomness (free) and one public decryption
/// (0.1 Sepolia $ZAMA, paid by whoever triggers the reveal off-chain).
contract BlindPot is ZamaEthereumConfig {
    uint256 public constant TICKET_PRICE = 0.001 ether;
    uint256 public constant MAX_TICKETS = 50;
    uint256 public constant MIN_TICKETS_TO_DRAW = 5;
    uint256 public constant DRAW_DELAY = 1 hours;

    enum Phase {
        Open,
        Drawn,
        Revealed,
        Claimed
    }

    Phase public phase;

    address[] public tickets;
    mapping(address => uint256) public ticketsOwned;
    uint256 public pot;
    uint256 public firstTicketAt;

    euint32 private _winningIndex;
    bytes32 public winningIndexHandle;
    uint256 public winningIndex;

    event TicketBought(address indexed buyer, uint256 indexed ticketId, uint256 totalTickets);
    event Drawn(bytes32 indexed winningIndexHandle);
    event Revealed(uint256 indexed winningTicketId, address indexed winner);
    event Claimed(address indexed winner, uint256 amount);

    /// @notice Buy one raffle ticket for exactly TICKET_PRICE.
    function buyTicket() external payable {
        require(phase == Phase.Open, "BlindPot: round not open");
        require(msg.value == TICKET_PRICE, "BlindPot: wrong ticket price");
        require(tickets.length < MAX_TICKETS, "BlindPot: sold out");

        tickets.push(msg.sender);
        ticketsOwned[msg.sender] += 1;
        pot += msg.value;
        if (tickets.length == 1) {
            firstTicketAt = block.timestamp;
        }

        emit TicketBought(msg.sender, tickets.length - 1, tickets.length);
    }

    /// @notice Draw the winner. The winning ticket index is generated as an
    /// encrypted random number and marked publicly decryptable. Anyone can
    /// call this once enough tickets are sold (or the delay has passed).
    /// @dev FHE.rem by the ticket count has a negligible modulo bias for a
    /// demo raffle; the bias is documented in the README.
    function draw() external {
        require(phase == Phase.Open, "BlindPot: round not open");
        require(tickets.length >= MIN_TICKETS_TO_DRAW, "BlindPot: not enough tickets");
        require(
            tickets.length == MAX_TICKETS || block.timestamp >= firstTicketAt + DRAW_DELAY,
            "BlindPot: draw too early"
        );

        phase = Phase.Drawn;

        euint32 rand = FHE.randEuint32();
        _winningIndex = FHE.rem(rand, uint32(tickets.length));
        FHE.allowThis(_winningIndex);
        FHE.makePubliclyDecryptable(_winningIndex);
        winningIndexHandle = FHE.toBytes32(_winningIndex);

        emit Drawn(winningIndexHandle);
    }

    /// @notice Reveal the winner. Anyone can submit the off-chain public
    /// decryption result (from the Zama relayer) for the encrypted winning
    /// index. The KMS signatures are verified on-chain, so a forged result
    /// reverts.
    /// @param cleartexts ABI-encoded decrypted value(s) for the winning index handle.
    /// @param decryptionProof KMS public-decryption proof from the relayer.
    function reveal(bytes memory cleartexts, bytes memory decryptionProof) external {
        require(phase == Phase.Drawn, "BlindPot: not drawn");

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = winningIndexHandle;
        FHE.checkSignatures(handles, cleartexts, decryptionProof);

        (uint32 idx) = abi.decode(cleartexts, (uint32));
        require(idx < tickets.length, "BlindPot: bad winning index");

        winningIndex = idx;
        phase = Phase.Revealed;

        emit Revealed(idx, tickets[idx]);
    }

    /// @notice The winner claims the whole pot.
    function claim() external {
        require(phase == Phase.Revealed, "BlindPot: not revealed");
        address winnerAddr = tickets[winningIndex];
        require(msg.sender == winnerAddr, "BlindPot: not the winner");

        phase = Phase.Claimed;
        uint256 amount = pot;
        pot = 0;

        (bool ok, ) = winnerAddr.call{value: amount}("");
        require(ok, "BlindPot: payout failed");

        emit Claimed(winnerAddr, amount);
    }

    /// @notice Number of tickets sold in the current round.
    function ticketCount() external view returns (uint256) {
        return tickets.length;
    }

    /// @notice All ticket owners in ticket-id order.
    function getTickets() external view returns (address[] memory) {
        return tickets;
    }

    /// @notice The winner's address (only after reveal).
    function winner() external view returns (address) {
        require(phase == Phase.Revealed || phase == Phase.Claimed, "BlindPot: not revealed yet");
        return tickets[winningIndex];
    }
}
