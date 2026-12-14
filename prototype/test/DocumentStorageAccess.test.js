const hre = require("hardhat");
const { expect } = require("chai");
const { ethers } = hre;

// pins how purchases behave today, so the lease work knows what it is changing
describe("DocumentStorage purchase persistence", function () {
  let documentStorage;
  let seller, buyer, newSeller;
  const ipfsHash = "QmTestAccess123";
  const price = ethers.utils.parseEther("1.0");

  beforeEach(async function () {
    [seller, buyer, newSeller] = await ethers.getSigners();
    const DocumentStorage = await ethers.getContractFactory("DocumentStorage");
    documentStorage = await DocumentStorage.deploy();
    await documentStorage.deployed();

    await documentStorage.connect(seller).storeDocument(ipfsHash, price, "meta");
    await documentStorage.connect(buyer).purchaseDocument(ipfsHash, { value: price });
  });

  it("keeps the buyer's access after the owner deletes the document", async function () {
    await documentStorage.connect(seller).deleteDocument(ipfsHash);

    expect(await documentStorage.hasAccess(ipfsHash, buyer.address)).to.equal(true);
  });

  it("lets an old buyer skip a new seller's listing of the same hash", async function () {
    await documentStorage.connect(seller).deleteDocument(ipfsHash);
    await documentStorage.connect(newSeller).storeDocument(ipfsHash, price, "new owner");

    expect(await documentStorage.hasAccess(ipfsHash, buyer.address)).to.equal(true);
    expect(await documentStorage.earnings(newSeller.address)).to.equal(0);
  });

  it("charges again on a repeat purchase and changes nothing else", async function () {
    await documentStorage.connect(buyer).purchaseDocument(ipfsHash, { value: price });

    expect(await documentStorage.earnings(seller.address)).to.equal(price.mul(2));
    expect(await documentStorage.hasAccess(ipfsHash, buyer.address)).to.equal(true);
  });

  // pending until the contract can express a lease
  it("ends the buyer's access when the lease expires");
  it("lets the owner revoke a buyer's access");
});
