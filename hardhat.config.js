require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  defaultNetwork: "hardhat",
  networks: {
    localhost: {
      url: "http://localhost:8545",
      // accounts: provided by hardhat automatically
      chainId: 31337,
    },
  },
  solidity: "0.8.28",
};

// hardhat network is slightly different from locally running network
// locally running network = localhost network http://127.0.0.1:8545/  = http://localhost:8545
// localhost has the same chain ID as hardhat (31337)
//https://www.youtube.com/watch?v=gyMwXuJrbJQ&t=47366s   9:21:19
