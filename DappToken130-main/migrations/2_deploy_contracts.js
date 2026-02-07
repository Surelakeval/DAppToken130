var DappToken130 = artifacts.require("./DappToken130.sol");
var DappTokenSale130 = artifacts.require("./DappTokenSale130.sol");

module.exports = function(deployer) {
  deployer.deploy(DappToken130, 1000000).then(function() {
    // Token price is 0.001 Ether
    var tokenPrice = 1000000000000000;
    return deployer.deploy(DappTokenSale130, DappToken130.address, tokenPrice);
  }).then(function() {
    // Transfer 750000 tokens to the sale contract
    return DappToken130.deployed().then(function(tokenInstance) {
      return tokenInstance.transfer(DappTokenSale130.address, 750000);
    });
  });
};
