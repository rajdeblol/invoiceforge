// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

struct Call {
    address to;
    uint256 value;
    bytes data;
}

struct PaymentContext {
    uint256 chainId;
    address sender;
    uint64 nonce;
    uint64 gasLimit;
    uint256 maxFeePerGas;
    uint256 maxPriorityFeePerGas;
    Call[] calls;
    bytes payerData;
}

library BudgetPolicy {
    struct Ledger {
        uint256 available;
        uint256 committed;
    }

    function allocate(Ledger storage ledger, uint256 oldCredit, uint256 newCredit) internal {
        ledger.available += oldCredit;
        require(newCredit <= ledger.available, "budget exhausted");
        ledger.available -= newCredit;
    }
}

library QuotaPolicy {
    struct User {
        uint256 limit;
        uint256 credit;
        uint256 epoch;
        uint256 used;
    }

    function usedNow(User storage user, uint256 epoch) internal view returns (uint256) {
        return user.epoch == epoch ? user.used : 0;
    }
}

library FeeCapPolicy {
    function boundedCost(uint256 gasLimit, uint256 price, uint256 cap) internal pure returns (uint256) {
        if (gasLimit == 0 || price == 0 || price > cap / gasLimit) return 0;
        return gasLimit * price;
    }
}

library AllowlistPolicy {
    function permits(mapping(address => mapping(bytes4 => bool)) storage allowed, Call calldata action)
        internal
        view
        returns (bool)
    {
        return action.to != address(0) && action.value == 0 && action.data.length >= 4
            && allowed[action.to][bytes4(action.data[:4])];
    }
}

library PausePolicy {
    struct Switch {
        bool paused;
    }

    function set(Switch storage control, bool paused) internal {
        control.paused = paused;
    }
}

interface IAtlanticVault {
    function setMaxGasPrice(uint256 cap) external;
    function withdraw(uint256 amount) external;
    function claim() external;
}

contract InvoiceForgeSponsorV1 {
    IAtlanticVault constant VAULT = IAtlanticVault(0x6971878D08a820dCd2ac83a879752788aDE4F6C5);

    receive() external payable {
        require(msg.sender == address(VAULT), "registry only");
    }

    function setVaultPriceCap(uint256 cap) external onlyOwner {
        VAULT.setMaxGasPrice(cap);
    }

    function requestWithdrawal(uint256 amount) external onlyOwner {
        VAULT.withdraw(amount);
    }

    function collectWithdrawal() external onlyOwner {
        VAULT.claim();
        (bool ok,) = payable(owner).call{value: address(this).balance}("");
        require(ok, "owner transfer failed");
    }

    address public immutable owner;
    address public immutable escrow;
    uint64 public immutable maxGasLimit;
    uint256 public immutable maxGasPrice;
    uint256 public immutable cooldown;
    mapping(address => uint256) public nextCallAt;
    uint256 public immutable budget;
    uint256 public immutable feeCap;
    uint256 public immutable epochSeconds;
    BudgetPolicy.Ledger public ledger;
    PausePolicy.Switch public control;
    mapping(address => QuotaPolicy.User) public users;
    mapping(address => mapping(bytes4 => bool)) public allowed;

    event Authorized(address indexed sender, uint64 indexed nonce, uint256 epoch, uint256 reservedWei);
    event UserConfigured(address indexed user, uint256 callsPerEpoch, uint256 remainingCredit);
    event PermissionChanged(address indexed target, bytes4 indexed selector, bool enabled);
    event PauseChanged(bool paused);

    constructor(
        address operator,
        uint256 totalBudget,
        uint256 maxFee,
        uint256 duration,
        address target,
        uint64 gasCap,
        uint256 priceCap,
        uint256 delaySeconds
    ) {
        require(target.code.length > 0 && gasCap > 0 && priceCap > 0, "configuration");
        escrow = target;
        maxGasLimit = gasCap;
        maxGasPrice = priceCap;
        cooldown = delaySeconds;
        require(operator != address(0) && totalBudget > 0 && maxFee > 0 && duration > 0, "invalid configuration");
        owner = operator;
        budget = totalBudget;
        feeCap = maxFee;
        epochSeconds = duration;
        ledger.available = totalBudget;
    }
    modifier onlyOwner() {
        require(msg.sender == owner, "owner only");
        _;
    }

    function supportsInterface(bytes4 id) external pure returns (bool) {
        return id == 0x01ffc9a7 || id == this.willPay.selector;
    }

    function configureUser(address user, uint256 callsPerEpoch, uint256 remainingCredit) external onlyOwner {
        QuotaPolicy.User storage account = users[user];
        BudgetPolicy.allocate(ledger, account.credit, remainingCredit);
        account.limit = callsPerEpoch;
        account.credit = remainingCredit;
        emit UserConfigured(user, callsPerEpoch, remainingCredit);
    }

    function setAllowed(address target, bytes4 selector, bool enabled) external onlyOwner {
        require(target == escrow, "escrow only");
        allowed[target][selector] = enabled;
        emit PermissionChanged(target, selector, enabled);
    }

    function setPaused(bool paused) external onlyOwner {
        PausePolicy.set(control, paused);
        emit PauseChanged(paused);
    }

    function preview(PaymentContext calldata c) public view returns (bool) {
        if (control.paused || c.chainId != block.chainid || c.calls.length != 1 || c.payerData.length != 0) {
            return false;
        }
        if (c.gasLimit > maxGasLimit || c.maxFeePerGas > maxGasPrice || block.timestamp < nextCallAt[c.sender]) {
            return false;
        }
        if (!AllowlistPolicy.permits(allowed, c.calls[0])) return false;
        uint256 cost = FeeCapPolicy.boundedCost(c.gasLimit, c.maxFeePerGas, feeCap);
        QuotaPolicy.User storage user = users[c.sender];
        return cost > 0 && cost <= user.credit && QuotaPolicy.usedNow(user, block.timestamp / epochSeconds) < user.limit;
    }

    function willPay(PaymentContext calldata c) external returns (bool) {
        if (msg.sender != c.sender || !preview(c)) return false;
        uint256 epoch = block.timestamp / epochSeconds;
        uint256 cost = uint256(c.gasLimit) * c.maxFeePerGas;
        QuotaPolicy.User storage user = users[c.sender];
        user.used = QuotaPolicy.usedNow(user, epoch) + 1;
        user.epoch = epoch;
        user.credit -= cost;
        nextCallAt[c.sender] = block.timestamp + cooldown;
        ledger.committed += cost;
        emit Authorized(c.sender, c.nonce, epoch, cost);
        return true;
    }
}
