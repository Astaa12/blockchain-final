import { ethers } from "hardhat";

async function main() {
  console.log("Deploying VotingSystem contract...");

  // get signers
  const VotingSystem = await ethers.getContractFactory("VotingSystem");
  
  // deploy contract
  const votingSystem = await VotingSystem.deploy();
  
  await votingSystem.deployed();
  
  const contractAddress = votingSystem.address;
  console.log("VotingSystem deployed to:", contractAddress);
  
  // add candidates
  console.log("Adding initial candidates...");
  await votingSystem.addCandidate("Alice Johnson");
  await votingSystem.addCandidate("Bob Smith");
  await votingSystem.addCandidate("Carol Davis");
  
  console.log("Initial candidates added successfully!");
  
  // save contract address
  const fs = require("fs");
  const contractInfo = {
    address: contractAddress,
    abi: JSON.parse(VotingSystem.interface.format("json"))
  };
  
  fs.writeFileSync("frontend/contractInfo.js", 
    `const CONTRACT_ADDRESS = "${contractAddress}";\nconst CONTRACT_ABI = ${JSON.stringify(contractInfo.abi, null, 2)};\n`
  );
  
  console.log("Contract info saved to frontend/contractInfo.js");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
