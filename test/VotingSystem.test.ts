import { expect } from "chai";
import { ethers } from "hardhat";
import { VotingSystem } from "../typechain-types";
import { describe, beforeEach, it } from "node:test";

describe("VotingSystem", function() {
  let votingSystem: VotingSystem;
  let owner: any;
  let voter1: any;
  let voter2: any;

  beforeEach(async function() {
    // get signers
    [owner, voter1, voter2] = await ethers.getSigners();

    // deploy contract
    const VotingSystem = await ethers.getContractFactory("VotingSystem");
    votingSystem = await VotingSystem.deploy();
    await votingSystem.waitForDeployment();

    // add candidates
    await votingSystem.addCandidate("Alice");
    await votingSystem.addCandidate("Bob");
  });

  describe("Candidate Management", function() {
    it("Should add candidates correctly", async function() {
      const candidatesCount = await votingSystem.getCandidatesCount();
      expect(candidatesCount).to.equal(2);

      const candidate = await votingSystem.getCandidate(0);
      expect(candidate.name).to.equal("Alice");
      expect(candidate.voteCount).to.equal(0);
    });

    it("Should only allow owner to add candidates", async function() {
      await expect(
        votingSystem.connect(voter1).addCandidate("Charlie")
      ).to.be.revertedWith("Only owner can perform this action");
    });
  });

  describe("Voting", function() {
    it("Should allow voting for valid candidates", async function() {
      await votingSystem.connect(voter1).vote(0);
      
      const candidate = await votingSystem.getCandidate(0);
      expect(candidate.voteCount).to.equal(1);
    });

    it("Should prevent double voting", async function() {
      await votingSystem.connect(voter1).vote(0);
      
      await expect(
        votingSystem.connect(voter1).vote(1)
      ).to.be.revertedWith("You have already voted");
    });

    it("Should prevent voting for invalid candidates", async function() {
      await expect(
        votingSystem.connect(voter1).vote(5)
      ).to.be.revertedWith("Invalid candidate index");
    });

    it("Should track voting status correctly", async function() {
      expect(await votingSystem.hasAddressVoted(voter1.address)).to.be.false;
      
      await votingSystem.connect(voter1).vote(0);
      
      expect(await votingSystem.hasAddressVoted(voter1.address)).to.be.true;
    });
  });

  describe("Results", function() {
    it("Should return correct voting results", async function() {
      await votingSystem.connect(voter1).vote(0);
      await votingSystem.connect(voter2).vote(1);

      const results = await votingSystem.getResults();
      expect(results.names[0]).to.equal("Alice");
      expect(results.votes[0]).to.equal(1);
      expect(results.names[1]).to.equal("Bob");
      expect(results.votes[1]).to.equal(1);
    });
  });
});
