
import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("Counter", function () {
  it("Should emit Increment event when calling inc()", async function () {
    const counter = await ethers.deployContract("Counter");

    await expect(counter.inc())
      .to.emit(counter, "Increment")
      .withArgs(1n);
  });

  it("Should correctly increment the counter", async function () {
    const counter = await ethers.deployContract("Counter");

    await counter.inc();
    await counter.inc();

    expect(await counter.x()).to.equal(2n);
  });
});
