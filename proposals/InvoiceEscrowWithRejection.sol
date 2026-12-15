// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transferFrom(address, address, uint256) external returns (bool);
    function transfer(address, uint256) external returns (bool);
    function balanceOf(address) external view returns (uint256);
}

/// @notice Undeployed proposal. Not used by the audited v2 sponsor.
contract InvoiceEscrowWithRejection {
    struct Invoice {
        address creator;
        address client;
        uint256 total;
        uint256 dueDate;
        bytes32 descriptionHash;
        bool funded;
        bool cancelled;
    }

    struct Milestone {
        uint256 amount;
        bool delivered;
        bool approved;
        bool released;
    }
    IERC20 public immutable token;
    uint256 public count;
    mapping(uint256 => Invoice) public invoices;
    mapping(uint256 => Milestone[]) private milestones;
    uint256 private entered;
    event InvoiceCreated(uint256 indexed id, address indexed creator, address indexed client, uint256 total);
    event Funded(uint256 indexed id);
    event Delivered(uint256 indexed id, uint256 indexed milestone);
    event DeliveryRejected(uint256 indexed id, uint256 indexed milestone);
    event Approved(uint256 indexed id, uint256 indexed milestone);
    event Released(uint256 indexed id, uint256 indexed milestone, uint256 amount);
    event Cancelled(uint256 indexed id, uint256 refund);

    constructor(address asset) {
        require(asset.code.length > 0, "token");
        token = IERC20(asset);
    }
    modifier lock() {
        require(entered == 0, "reentry");
        entered = 1;
        _;
        entered = 0;
    }

    function createInvoice(address client, uint256[] calldata amounts, uint256 dueDate, bytes32 descriptionHash)
        external
        returns (uint256 id)
    {
        require(
            client != address(0) && client != msg.sender && dueDate > block.timestamp && amounts.length > 0
                && amounts.length <= 24,
            "invoice"
        );
        id = ++count;
        uint256 total;
        for (uint256 i; i < amounts.length; i++) {
            require(amounts[i] > 0, "amount");
            total += amounts[i];
            milestones[id].push(Milestone(amounts[i], false, false, false));
        }
        invoices[id] = Invoice(msg.sender, client, total, dueDate, descriptionHash, false, false);
        emit InvoiceCreated(id, msg.sender, client, total);
    }

    function getMilestones(uint256 id) external view returns (Milestone[] memory) {
        return milestones[id];
    }

    function fundEscrow(uint256 id) external lock {
        Invoice storage inv = invoices[id];
        require(msg.sender == inv.client && !inv.funded && !inv.cancelled, "fund");
        inv.funded = true;
        uint256 beforeBalance = token.balanceOf(address(this));
        require(token.transferFrom(msg.sender, address(this), inv.total), "transfer");
        require(token.balanceOf(address(this)) == beforeBalance + inv.total, "unsupported token");
        emit Funded(id);
    }

    function markDelivered(uint256 id, uint256 index) external {
        Invoice storage inv = invoices[id];
        Milestone storage m = milestones[id][index];
        require(msg.sender == inv.creator && inv.funded && !inv.cancelled && !m.delivered, "deliver");
        m.delivered = true;
        emit Delivered(id, index);
    }

    function rejectMilestone(uint256 id, uint256 index) external {
        Invoice storage inv = invoices[id];
        Milestone storage m = milestones[id][index];
        require(msg.sender == inv.client && inv.funded && !inv.cancelled, "client");
        require(m.delivered && !m.approved && !m.released, "reject");
        m.delivered = false;
        emit DeliveryRejected(id, index);
    }

    function approveMilestone(uint256 id, uint256 index) external {
        Invoice storage inv = invoices[id];
        Milestone storage m = milestones[id][index];
        require(msg.sender == inv.client && m.delivered && !m.approved && !inv.cancelled, "approve");
        m.approved = true;
        emit Approved(id, index);
    }

    function releaseMilestone(uint256 id, uint256 index) external lock {
        Invoice storage inv = invoices[id];
        Milestone storage m = milestones[id][index];
        require(
            (msg.sender == inv.creator || msg.sender == inv.client) && m.approved && !m.released && !inv.cancelled,
            "release"
        );
        m.released = true;
        require(token.transfer(inv.creator, m.amount), "transfer");
        emit Released(id, index, m.amount);
    }

    function cancelInvoice(uint256 id) external lock {
        Invoice storage inv = invoices[id];
        require(msg.sender == inv.client && !inv.cancelled, "client");
        uint256 refund;
        for (uint256 i; i < milestones[id].length; i++) {
            Milestone storage m = milestones[id][i];
            require(!m.delivered || m.released, "unsettled delivery");
            if (!m.released) refund += m.amount;
        }
        inv.cancelled = true;
        if (inv.funded) require(token.transfer(inv.client, refund), "refund");
        emit Cancelled(id, inv.funded ? refund : 0);
    }
}
