let userWalletAddress = null;
const loginButton = document.getElementById("connectButton");
const userWallet = document.getElementById("userWallet");

function toggleButton() {
  if (!window.ethereum) {
    loginButton.innerText = "MetaMask is not installed";
    return false;
  }
  loginButton.addEventListener("click", loginWithMetaMask);
}
window.toggleButton = toggleButton;

async function loginWithMetaMask() {
  const eth = window.ethereum;
  if (!eth) {
    console.error("Could not find MetaMask");
    return;
  }
  try {
    // This opens the permissions UI every time (shows the account picker)
    await eth.request({
      method: "wallet_requestPermissions",
      params: [{ eth_accounts: {} }],
    });
    // After permissions, read the selected account
    const accounts = await eth.request({ method: "eth_accounts" });
    if (!accounts || accounts.length === 0) return;
    window.userWalletAddress = accounts[0];
    userWallet.innerText = window.userWalletAddress;
  } catch (e) {
    if (e?.code === 4001) {
      // user rejected
      console.log("User rejected the request");
    } else if (e?.code === -32002) {
      // request already pending
      alert("Request is already pending. Open MetaMask to complete it");
    } else {
      console.error(e);
      alert(e?.message || "Failed to connect");
    }
  }
}
