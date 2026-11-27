import { expect } from "chai";
import { network } from "hardhat";
const connection = await network.create();
const { ethers } = connection;

describe("Voting Contract", function () {
  async function deployVoting() {
    const [admin, voter1, voter2, outsider] = await ethers.getSigners();

    const voting = await ethers.deployContract("Voting");

    await voting.waitForDeployment();

    return { voting, admin, voter1, voter2, outsider };
  }

  it("Should set the deployer as admin", async function () {
    const { voting, admin } = await deployVoting();

    expect(await voting.owner()).to.equal(admin.address);
  });

  it("Should create an election", async function () {
    const { voting } = await deployVoting();

    const now = Math.floor(Date.now() / 1000);

    await voting.createElection("College Election", now + 100, now + 1000);

    expect(await voting.electionCount()).to.equal(1n);
  });

  it("Should allow admin to add candidates", async function () {
    const { voting } = await deployVoting();

    const now = Math.floor(Date.now() / 1000);

    await voting.createElection("College Election", now + 100, now + 1000);

    await voting.addCandidate(1, "Candidate A");

    expect(await voting.getCandidateCount(1)).to.equal(1n);
  });

  it("Should approve voters", async function () {
    const { voting, voter1 } = await deployVoting();

    const now = Math.floor(Date.now() / 1000);

    await voting.createElection("College Election", now + 100, now + 1000);

    await voting.approveVoter(1, voter1.address);

    expect(await voting.isApprovedVoter(1, voter1.address)).to.equal(true);
  });

  it("Should prevent unauthorized election creation", async function () {
    const { voting, voter1 } = await deployVoting();

    const now = Math.floor(Date.now() / 1000);

    await expect(
      voting
        .connect(voter1)
        .createElection("Unauthorized Election", now + 100, now + 1000),
    ).to.be.revertedWith("Only admin allowed");
  });

  it("Should prevent duplicate voting", async function () {
    const { voting, voter1 } = await deployVoting();

    const now = Math.floor(Date.now() / 1000);

    // Create election with future start time
    await voting.createElection("College Election", now + 100, now + 1000);

    // Add candidate before election starts
    await voting.addCandidate(1, "Candidate A");

    // Approve voter before election starts
    await voting.approveVoter(1, voter1.address);

    // Advance local blockchain time
    await connection.provider.request({
      method: "evm_increaseTime",
      params: [101],
    });

    await connection.provider.request({
      method: "evm_mine",
      params: [],
    });

    // First vote should succeed
    await voting.connect(voter1).vote(1, 1);

    // Second vote should fail
    await expect(voting.connect(voter1).vote(1, 1)).to.be.revertedWith(
      "Already voted",
    );
  });

  it("Should reject votes from unapproved voters", async function () {
    const { voting, outsider } = await deployVoting();

    // Use a sufficiently large future time window
    const now = Math.floor(Date.now() / 1000);

    const startTime = now + 3600;
    const endTime = now + 7200;

    // Create election
    await voting.createElection("College Election", startTime, endTime);

    // Register candidate before election starts
    await voting.addCandidate(1, "Candidate A");

    // Move local blockchain time into election period
    await connection.provider.request({
      method: "evm_increaseTime",
      params: [3601],
    });

    await connection.provider.request({
      method: "evm_mine",
      params: [],
    });

    // Unapproved voter attempts to vote
    await expect(voting.connect(outsider).vote(1, 1)).to.be.revertedWith(
      "Not an approved voter",
    );
  });
});
