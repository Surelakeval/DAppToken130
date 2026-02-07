App = {
  web3Provider: null,
  contracts: {},
  account: "0x0",
  loading: false,
  tokenPrice: 1000000000000000, // in wei (0.001 ETH)
  tokensSold: 0,
  tokensAvailable: 750000,

  init: function () {
    console.log("App initialized...");
    return App.initWeb3();
  },

  initWeb3: function () {
    if (typeof window.ethereum !== "undefined") {
      App.web3Provider = window.ethereum;
      web3 = new Web3(window.ethereum);
      // Request account access
      window.ethereum.request({ method: "eth_requestAccounts" });

      // Log network ID for debugging
      window.ethereum
        .request({ method: "eth_chainId" })
        .then(function (chainId) {
          console.log("Connected to network ID:", parseInt(chainId, 16));
        });
    } else if (typeof web3 !== "undefined") {
      App.web3Provider = web3.currentProvider;
      web3 = new Web3(web3.currentProvider);
    } else {
      App.web3Provider = new Web3.providers.HttpProvider(
        "http://localhost:7545",
      );
      web3 = new Web3(App.web3Provider);
    }

    return App.initContracts();
  },

  initContracts: function () {
    $.getJSON("DappTokenSale130.json", function (DappTokenSale130) {
      App.contracts.DappTokenSale130 = TruffleContract(DappTokenSale130);
      App.contracts.DappTokenSale130.setProvider(App.web3Provider);
      App.contracts.DappTokenSale130.deployed().then(function (DappTokenSale130) {
        console.log("Dapp Token Sale Address:", DappTokenSale130.address);
      });
    }).done(function () {
      $.getJSON("DappToken130.json", function (DappToken130) {
        App.contracts.DappToken130 = TruffleContract(DappToken130);
        App.contracts.DappToken130.setProvider(App.web3Provider);
        App.contracts.DappToken130.deployed().then(function (DappToken130) {
          console.log("Dapp Token Address:", DappToken130.address);
        });
        App.listenForEvents();
        return App.render();
      });
    });
  },

  // Listen for events emitted from the contract
  listenForEvents: function () {
    App.contracts.DappTokenSale130.deployed().then(function (instance) {
      instance.Sell(
        {}, 
        { fromBlock: 0, toBlock: "latest" },
      ).on('data', function (event) {
        console.log("event triggered", event);
        App.render();
      }).on('error', function(error) {
        console.log("Event listener error:", error);
      });
    });
  },


  render: function () {
    if (App.loading) {
      return;
    }
    App.loading = true;

    var loader = $("#loader");
    var content = $("#content");
    loader.show();
    content.hide();

    // Load account data
    web3.eth.getAccounts(function (err, accounts) {
      if (err === null && accounts.length > 0) {
        App.account = accounts[0];
        $("#accountAddress").html("Your Account: " + App.account);
      }
    });

    // Load token sale contract
    App.contracts.DappTokenSale130
      .deployed()
      .then(function (instance) {
        DappTokenSale130instance = instance;
        return DappTokenSale130instance.tokenPrice();
      })
      .then(function (tokenPrice) {
        App.tokenPrice = tokenPrice;
        $(".token-price").html(
          web3.fromWei(App.tokenPrice, "ether").toNumber(),
        );
        return DappTokenSale130instance.tokensSold();
      })
      .then(function (tokensSold) {
        App.tokensSold = tokensSold.toNumber();
        $(".tokens-sold").html(App.tokensSold);
        $(".tokens-available").html(App.tokensAvailable);

        var progressPercent =
          (Math.ceil(App.tokensSold) / App.tokensAvailable) * 100;
        $("#progress").css("width", progressPercent + "%");

        // Load token contract
        App.contracts.DappToken130
          .deployed()
          .then(function (instance) {
            DappToken130instance = instance;
            return DappToken130instance.balanceOf(App.account);
          })
          .then(function (balance) {
            $(".dapp-balance").html(balance.toNumber());

            App.loading = false;
            loader.hide();
            content.show();
          })
          .catch(function(error) {
            console.error("Error loading balance:", error);
            App.loading = false;
            loader.hide();
            content.show();
          });
      })
      .catch(function(error) {
        console.error("Error loading token sale data:", error);
        App.loading = false;
        loader.hide();
        content.show();
      });
  },

  buyTokens: function () {
    $("#content").hide();
    $("#loader").show();
    var numberOfTokens = $("#numberOfTokens").val();
    App.contracts.DappTokenSale130
      .deployed()
      .then(function (instance) {
        return instance.buyTokens(numberOfTokens, {
          from: App.account,
          value: numberOfTokens * App.tokenPrice,
          gas: 500000, // Gas limit
        });
      })
      .then(function (result) {
        console.log("Tokens bought...");
        $("form").trigger("reset"); // reset number of tokens in form
        // Wait for Sell event
      });
  },
};

$(function () {
  $(window).load(function () {
    App.init();
  });
});
