const hre = require("hardhat");

async function main() {
  console.log("Deploying TestCoin...");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "MATIC");

  // Deploy contract
  const TestCoin = await hre.ethers.getContractFactory("TestCoin");
  const token = await TestCoin.deploy();
  await token.waitForDeployment();

  const address = await token.getAddress();
  console.log("\n✅ TestCoin deployed to:", address);

  // Log initial configuration
  const totalSupply = await token.totalSupply();
  const [buyTax, sellTax] = await token.getTaxes();
  const [maxTx, maxWallet, limitsEnabled] = await token.getLimits();

  console.log("\n📊 Token Configuration:");
  console.log("  Total Supply:", hre.ethers.formatEther(totalSupply), "TST");
  console.log("  Buy Tax:", Number(buyTax) / 100, "%");
  console.log("  Sell Tax:", Number(sellTax) / 100, "%");
  console.log("  Max Transaction:", hre.ethers.formatEther(maxTx), "TST");
  console.log("  Max Wallet:", hre.ethers.formatEther(maxWallet), "TST");
  console.log("  Limits Enabled:", limitsEnabled);

  console.log("\n📝 Next Steps:");
  console.log("  1. Verify contract on PolygonScan:");
  console.log(`     npx hardhat verify --network polygon ${address}`);
  console.log("  2. Add liquidity on Uniswap V3");
  console.log("  3. Call setPair() with the pool address");

  // Save deployment info
  const fs = require("fs");
  const deploymentInfo = {
    network: hre.network.name,
    address: address,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    totalSupply: hre.ethers.formatEther(totalSupply)
  };

  fs.writeFileSync(
    `deployment-${hre.network.name}.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log(`\n💾 Deployment info saved to deployment-${hre.network.name}.json`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
