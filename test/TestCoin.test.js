const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TestCoin", function () {
  let token;
  let owner;
  let user1;
  let user2;
  let pair;

  const TOTAL_SUPPLY = ethers.parseEther("1000000000"); // 1 billion

  beforeEach(async function () {
    [owner, user1, user2, pair] = await ethers.getSigners();

    const TestCoin = await ethers.getContractFactory("TestCoin");
    token = await TestCoin.deploy();
  });

  describe("Deployment", function () {
    it("Should set correct name and symbol", async function () {
      expect(await token.name()).to.equal("TestCoin");
      expect(await token.symbol()).to.equal("TST");
    });

    it("Should mint total supply to owner", async function () {
      expect(await token.balanceOf(owner.address)).to.equal(TOTAL_SUPPLY);
    });

    it("Should set owner as exempt", async function () {
      expect(await token.isExempt(owner.address)).to.be.true;
    });

    it("Should set correct initial taxes", async function () {
      const [buyTax, sellTax] = await token.getTaxes();
      expect(buyTax).to.equal(100); // 1%
      expect(sellTax).to.equal(200); // 2%
    });

    it("Should have limits disabled by default", async function () {
      const [, , enabled] = await token.getLimits();
      expect(enabled).to.be.false;
    });
  });

  describe("Basic Transfers", function () {
    it("Should transfer tokens without tax when no pair set", async function () {
      const amount = ethers.parseEther("1000");
      await token.transfer(user1.address, amount);
      expect(await token.balanceOf(user1.address)).to.equal(amount);
    });

    it("Should allow user to user transfers", async function () {
      const amount = ethers.parseEther("1000");
      await token.transfer(user1.address, amount);
      await token.connect(user1).transfer(user2.address, amount);
      expect(await token.balanceOf(user2.address)).to.equal(amount);
    });
  });

  describe("Tax System", function () {
    beforeEach(async function () {
      // Set up pair and transfer tokens to user1
      await token.setPair(pair.address);
      await token.transfer(user1.address, ethers.parseEther("10000"));
    });

    it("Should apply buy tax", async function () {
      // Simulate buy: transfer from pair to user
      await token.transfer(pair.address, ethers.parseEther("1000"));
      await token.connect(pair).transfer(user2.address, ethers.parseEther("1000"));

      // 1% tax = 10 tokens
      const expected = ethers.parseEther("990");
      expect(await token.balanceOf(user2.address)).to.equal(expected);
      expect(await token.pendingTaxes()).to.equal(ethers.parseEther("10"));
    });

    it("Should apply sell tax", async function () {
      // Simulate sell: transfer from user to pair
      await token.connect(user1).transfer(pair.address, ethers.parseEther("1000"));

      // 2% tax = 20 tokens
      const pairBalance = await token.balanceOf(pair.address);
      expect(pairBalance).to.equal(ethers.parseEther("980"));
      expect(await token.pendingTaxes()).to.equal(ethers.parseEther("20"));
    });

    it("Should not tax exempt addresses", async function () {
      await token.setExempt(user1.address, true);
      await token.connect(user1).transfer(pair.address, ethers.parseEther("1000"));

      expect(await token.balanceOf(pair.address)).to.equal(ethers.parseEther("1000"));
      expect(await token.pendingTaxes()).to.equal(0);
    });

    it("Should allow owner to withdraw taxes", async function () {
      // Generate some taxes
      await token.transfer(pair.address, ethers.parseEther("1000"));
      await token.connect(pair).transfer(user2.address, ethers.parseEther("1000"));

      const pendingTaxes = await token.pendingTaxes();
      const ownerBalanceBefore = await token.balanceOf(owner.address);

      await token.withdrawTaxes();

      expect(await token.balanceOf(owner.address)).to.equal(ownerBalanceBefore + pendingTaxes);
      expect(await token.pendingTaxes()).to.equal(0);
    });

    it("Should respect max tax limit", async function () {
      await expect(token.setTaxes(1001, 200)).to.be.revertedWith("Buy tax too high");
      await expect(token.setTaxes(100, 1001)).to.be.revertedWith("Sell tax too high");
    });
  });

  describe("Limit System", function () {
    beforeEach(async function () {
      await token.setLimitsEnabled(true);
      await token.transfer(user1.address, ethers.parseEther("50000000")); // 50M tokens
    });

    it("Should enforce max transaction limit", async function () {
      // Max tx is 1% = 10M tokens
      const tooMuch = ethers.parseEther("11000000"); // 11M
      await expect(
        token.connect(user1).transfer(user2.address, tooMuch)
      ).to.be.revertedWith("Exceeds max transaction");
    });

    it("Should allow transactions within limit", async function () {
      const withinLimit = ethers.parseEther("9000000"); // 9M
      await token.connect(user1).transfer(user2.address, withinLimit);
      expect(await token.balanceOf(user2.address)).to.equal(withinLimit);
    });

    it("Should enforce max wallet limit", async function () {
      // Max wallet is 2% = 20M tokens
      // User2 already has 0, try to receive 25M
      const tooMuch = ethers.parseEther("9000000");
      await token.connect(user1).transfer(user2.address, tooMuch);
      await token.connect(user1).transfer(user2.address, tooMuch);

      // Third transfer would put user2 over 20M
      await expect(
        token.connect(user1).transfer(user2.address, tooMuch)
      ).to.be.revertedWith("Exceeds max wallet");
    });

    it("Should exempt owner from limits", async function () {
      const bigAmount = ethers.parseEther("100000000"); // 100M
      await token.transfer(user1.address, bigAmount);
      expect(await token.balanceOf(user1.address)).to.be.gt(ethers.parseEther("100000000"));
    });

    it("Should allow owner to adjust limits", async function () {
      const newMaxTx = ethers.parseEther("50000000"); // 5%
      const newMaxWallet = ethers.parseEther("100000000"); // 10%

      await token.setLimits(newMaxTx, newMaxWallet);

      const [maxTx, maxWallet] = await token.getLimits();
      expect(maxTx).to.equal(newMaxTx);
      expect(maxWallet).to.equal(newMaxWallet);
    });
  });

  describe("Blacklist", function () {
    it("Should prevent blacklisted address from sending", async function () {
      await token.transfer(user1.address, ethers.parseEther("1000"));
      await token.setBlacklisted(user1.address, true);

      await expect(
        token.connect(user1).transfer(user2.address, ethers.parseEther("100"))
      ).to.be.revertedWith("Sender is blacklisted");
    });

    it("Should prevent transfers to blacklisted address", async function () {
      await token.setBlacklisted(user2.address, true);

      await expect(
        token.transfer(user2.address, ethers.parseEther("100"))
      ).to.be.revertedWith("Recipient is blacklisted");
    });

    it("Should not allow blacklisting owner", async function () {
      await expect(
        token.setBlacklisted(owner.address, true)
      ).to.be.revertedWith("Cannot blacklist owner");
    });

    it("Should allow removing from blacklist", async function () {
      await token.transfer(user1.address, ethers.parseEther("1000"));
      await token.setBlacklisted(user1.address, true);
      await token.setBlacklisted(user1.address, false);

      await token.connect(user1).transfer(user2.address, ethers.parseEther("100"));
      expect(await token.balanceOf(user2.address)).to.equal(ethers.parseEther("100"));
    });
  });

  describe("Pause", function () {
    it("Should prevent transfers when paused", async function () {
      await token.transfer(user1.address, ethers.parseEther("1000"));
      await token.pause();

      await expect(
        token.connect(user1).transfer(user2.address, ethers.parseEther("100"))
      ).to.be.revertedWith("Token transfers paused");
    });

    it("Should allow owner transfers when paused", async function () {
      await token.pause();
      await token.transfer(user1.address, ethers.parseEther("1000"));
      expect(await token.balanceOf(user1.address)).to.equal(ethers.parseEther("1000"));
    });

    it("Should resume transfers after unpause", async function () {
      await token.transfer(user1.address, ethers.parseEther("1000"));
      await token.pause();
      await token.unpause();

      await token.connect(user1).transfer(user2.address, ethers.parseEther("100"));
      expect(await token.balanceOf(user2.address)).to.equal(ethers.parseEther("100"));
    });
  });

  describe("Burn", function () {
    it("Should allow users to burn their tokens", async function () {
      await token.transfer(user1.address, ethers.parseEther("1000"));
      await token.connect(user1).burn(ethers.parseEther("500"));

      expect(await token.balanceOf(user1.address)).to.equal(ethers.parseEther("500"));
      expect(await token.totalSupply()).to.equal(TOTAL_SUPPLY - ethers.parseEther("500"));
    });
  });

  describe("Ownership", function () {
    it("Should allow ownership transfer", async function () {
      await token.transferOwnership(user1.address);
      expect(await token.owner()).to.equal(user1.address);
    });

    it("Should allow ownership renouncement", async function () {
      await token.renounceOwnership();
      expect(await token.owner()).to.equal(ethers.ZeroAddress);
    });

    it("Should prevent non-owner from calling owner functions", async function () {
      await expect(
        token.connect(user1).setTaxes(0, 0)
      ).to.be.revertedWithCustomError(token, "OwnableUnauthorizedAccount");
    });
  });
});
