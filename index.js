window.ethers = ethers; // make ethers available in the browser console for debugging
window.addEventListener("DOMContentLoaded", async () => {
  await getChamHashParams();
  toggleButton();
});

// above (connect to metamask button) is from https://gist.github.com/timothycarambat/e7e014a6fd08f33e753bcf2f9e31239e
document.getElementById("chamHashAllButton").onclick = finalChamHash;
document.getElementById("storeChamHashButton").onclick = storeHash;
document.getElementById("getChamHashFromChainButton").onclick = retrieveHash;

let lastTs = null;
let chamHashValue = null;
let hash1 = null;
let hash2 = null;
let hash3 = null;
let ts1BigInt = null;
let mPrimeRPrimeConcatHash = null;
let combinedBytesHashedBytes = null;
let combinedBytesHashedBytes2 = null;
let combinedBytesHashedBytes3 = null; //in verification section
let verifyClientsHash = null; //this is in verification section

//get each hash pair separately
document.getElementById("hashButton1").onclick = function () {
  const m1 = document.getElementById("messageInput1").value.trim();
  const r1 = Number(document.getElementById("nonceInput1").value.trim());
  if (isNaN(r1)) {
    alert("Nonce 1 must be an integer");
    return;
  } else if (!m1 || !r1) {
    alert("Message 1 and Nonce 1 fields must be filled out ");
    return;
  }
  hash1 = ethers.keccak256(ethers.toUtf8Bytes(m1 + r1)); // "0x..."
  document.getElementById("hash1").innerHTML = hash1;
  return hash1;
};

document.getElementById("hashButton2").onclick = function () {
  const m2 = document.getElementById("messageInput2").value.trim();
  const r2 = Number(document.getElementById("nonceInput2").value.trim());
  if (isNaN(r2)) {
    alert("Nonce 2 must be an integer");
    return;
  } else if (!m2 || !r2) {
    alert("Message 2 and Nonce 2 fields must be filled out ");
    return;
  }

  hash2 = ethers.keccak256(ethers.toUtf8Bytes(m2 + r2)); // "0x..."
  document.getElementById("hash2").innerHTML = hash2;
  document.getElementById("hash2second").innerHTML = hash2;
  return hash2;
};

document.getElementById("hashButton3").onclick = function () {
  const m3 = document.getElementById("messageInput3").value.trim();
  const r3 = Number(document.getElementById("nonceInput3").value.trim());
  if (isNaN(r3)) {
    alert("Nonce 3 must be an integer");
    return;
  } else if (!m3 || !r3) {
    alert("Message 3 and Nonce 3 fields must be filled out ");
    return;
  }
  hash3 = ethers.keccak256(ethers.toUtf8Bytes(m3 + r3)); // "0x..."
  document.getElementById("hash3").innerHTML = hash3;
  document.getElementById("hash3second").innerHTML = hash3;
  return hash3;
};

// combine all 3 hashes and compute final chamHash
async function finalChamHash() {
  const hash1Bytes = ethers.getBytes(hash1); // 32 bytes
  const hash2Bytes = ethers.getBytes(hash2);
  const hash3Bytes = ethers.getBytes(hash3);
  const combinedBytes = new Uint8Array(96);
  combinedBytes.set(hash1Bytes, 0);
  combinedBytes.set(hash2Bytes, 32);
  combinedBytes.set(hash3Bytes, 64);
  console.log(combinedBytes);
  const combinedBytesHashed = ethers.keccak256(combinedBytes); // "0x..."
  combinedBytesHashedBytes = ethers.getBytes(combinedBytesHashed);

  if (!lastTs) lastTs = Date.now().toString();
  ts1BigInt = BigInt(lastTs);

  chamHashValue = await window.chamHash(window.g, window.p, window.q, window.y, combinedBytesHashedBytes, ts1BigInt);
  document.getElementById("chamHashAll").innerHTML = chamHashValue.toString();
  document.getElementById("ts1BigIntOutput").innerHTML = ts1BigInt.toString();
  return chamHashValue;
}

async function storeHash() {
  // provider / connection to the blockchain
  // signer / wallet / someone with some gas
  //contract that we are interacting with
  // ^ ABI & address const provider = new ethers.providers.BrowserProvider(window.ethereum);
  const hashToStore = chamHashValue; // use the last computed chamHashValue, and NOT recompute with new TS
  console.log("hashToStore (BigInt being passed to contract)= ", hashToStore, typeof hashToStore);
  if (typeof window.ethereum !== "undefined") {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner(); //returns whichever wallet is connected from the provider (our provider is MetaMask)
    // if we are connected with account 1, then it will return account 1 as a signer
    const contract = new ethers.Contract(window.contractAddress, window.abi, signer); //ethers contract obj that connected to our signer
    const transactionResponse = await contract.storeHash(hashToStore); //passing BigInt directly
    const transactionReceipt = await transactionResponse.wait(1); // wait for 1 confirmation                                                 //https://ethereum.stackexchange.com/questions/130041/typeerror-transactionresponse-wait-is-not-a-function-ethers-js
    return transactionReceipt;
  }
}

async function retrieveHash() {
  //read is public, write needs authentication
  if (typeof window.ethereum !== "undefined") {
    const provider = new ethers.BrowserProvider(window.ethereum);
    const contract = new ethers.Contract(window.contractAddress, window.abi, provider);
    const hash = await contract.retrieveHash();
    console.log("Hash from chain: ", hash);
    document.getElementById("retrieveChamHashFromChain").innerHTML = hash.toString();
  }
}

async function getChamHashParams() {
  let pLength = 64;
  let qLength = 16;
  const [p, q] = await window.generate_p_q(pLength, qLength);
  const g = await window.subgroupGenerator(p, q);
  const [x, y] = await window.keyGen(g, q, p);

  window.p = p;
  window.q = q;
  window.g = g;
  window.x = x;
  window.y = y;
}

async function collide(x, q, m1Bytes, r1BigInt, m2Bytes) {
  let hm = window.hashToZq(m1Bytes, q);
  let hm2 = window.hashToZq(m2Bytes, q);
  let invx = window.modInverse(x, q); //modInverse to get positive result in [0, q-1]
  let rPrime = (r1BigInt + ((hm - hm2) % q) * invx) % q;
  if (rPrime < 0n) rPrime += q;
  console.log("rPrime", rPrime, typeof rPrime);
  return rPrime;
}

document.getElementById("getPrimeButton").onclick = async function () {
  const m1 = document.getElementById("messageInput1").value.trim();
  const r1 = document.getElementById("nonceInput1").value.trim();
  const m2 = document.getElementById("messageInput1Prime").value.trim();
  let m1Bytes = new TextEncoder().encode(m1); //now this is Uint8Array
  let r1BigInt = BigInt(r1);
  let m2Bytes = new TextEncoder().encode(m2); //now this is Uint8Array

  const rPrime = await collide(window.x, window.q, m1Bytes, r1BigInt, m2Bytes);
  document.getElementById("rPrimeOutput").innerHTML = `${rPrime}`;

  const h1 = await window.chamHash(window.g, window.p, window.q, window.y, m1Bytes, r1BigInt);
  document.getElementById("chamHash1").innerHTML = h1.toString();
  const h2 = await window.chamHash(window.g, window.p, window.q, window.y, m2Bytes, rPrime);
  console.log("h1", h1);
  console.log("h2", h2);
  console.log("Collision? ", h1 === h2);
};

document.getElementById("showHashPrimeButton").onclick = async function () {
  const mPrime = document.getElementById("messageInput1Prime").value.trim();
  const rPrime = Number(document.getElementById("nonceInput1Prime").value.trim());
  if (isNaN(rPrime)) {
    alert("Nonce 1 must be an integer");
    return;
  } else if (!mPrime || !rPrime) {
    alert("Message 1 and Nonce 1 fields must be filled out ");
    return;
  }
  // Plain hash (for reference)
  const mPrimeRPrimeConcat = mPrime.concat(rPrime);
  mPrimeRPrimeConcatHash = ethers.keccak256(ethers.toUtf8Bytes(mPrimeRPrimeConcat));
  document.getElementById("hashPrime").innerHTML = mPrimeRPrimeConcatHash;

  // Chameleon hash (for collision demonstration)
  const mPrimeBytes = new TextEncoder().encode(mPrime);
  const rPrimeBigInt = BigInt(rPrime);
  const chamHashPrime = await window.chamHash(window.g, window.p, window.q, window.y, mPrimeBytes, rPrimeBigInt);
  document.getElementById("chamHashPrime").innerHTML = chamHashPrime.toString();
};

//Client Section----------
async function clientChamHash() {
  const mPrimeRPrimeConcatHashBytes = ethers.getBytes(mPrimeRPrimeConcatHash); // plain hash of mPrime and rPrime into bytes
  const hash2Bytes = ethers.getBytes(hash2);
  const hash3Bytes = ethers.getBytes(hash3);
  const combinedBytes2 = new Uint8Array(96);
  combinedBytes2.set(mPrimeRPrimeConcatHashBytes, 0);
  combinedBytes2.set(hash2Bytes, 32);
  combinedBytes2.set(hash3Bytes, 64);
  console.log(combinedBytes2);
  const combinedBytesHashed2 = ethers.keccak256(combinedBytes2); // "0x..."
  combinedBytesHashedBytes2 = ethers.getBytes(combinedBytesHashed2); // Uint8Array of 32 bytes and chamHash needs bytes input not hex string

  //rPrime as BigInt
  const finalRPrime = await collide(window.x, window.q, combinedBytesHashedBytes, ts1BigInt, combinedBytesHashedBytes2);
  console.log("finalRPrime", finalRPrime, typeof finalRPrime);
  document.getElementById("ts2BigIntOutput").innerHTML = finalRPrime.toString();
  const finalH1 = chamHashValue;
  const finalH2 = await window.chamHash(window.g, window.p, window.q, window.y, combinedBytesHashedBytes2, finalRPrime);

  console.log("final h1", finalH1);
  console.log("final h2", finalH2);
  console.log("Collision? ", finalH1 === finalH2);

  return finalH2; //CHAM HASH OF ALL 4 POINTS ABOVE on html page
}
document.getElementById("showFinalHashPrimeButton").onclick = async function () {
  const finalH2 = await clientChamHash();
  document.getElementById("clientChamHash").innerHTML = finalH2.toString();
};

//verification part--------
document.getElementById("verifyHashButton").onclick = function () {
  const mFromClient = document.getElementById("verifyMessageInput").value.trim();
  const rFromClient = Number(document.getElementById("verifyNonceInput").value.trim());
  if (isNaN(rFromClient)) {
    alert("Nonce 1 must be an integer");
    return;
  } else if (!mFromClient || !rFromClient) {
    alert("Message 1 and Nonce 1 fields must be filled out ");
    return;
  }
  verifyClientsHash = ethers.keccak256(ethers.toUtf8Bytes(mFromClient + rFromClient)); // "0x..." //keccak returns bytes32 on solidity
  document.getElementById("verifyClientsHash").innerHTML = verifyClientsHash;
  return verifyClientsHash;
};

async function verifyChamHash() {
  verifyClientsHash;
  const plainHash2Input = document.getElementById("plainHash2Input").value.trim();
  const plainHash3Input = document.getElementById("plainHash3Input").value.trim();
  console.log(plainHash2Input);
  console.log(plainHash3Input);
  const verifyClientsHashBytes = ethers.getBytes(verifyClientsHash);
  const plainHash2InputBytes = ethers.getBytes(plainHash2Input);
  const plainHash3InputBytes = ethers.getBytes(plainHash3Input);
  const combinedBytes3 = new Uint8Array(96);
  combinedBytes3.set(verifyClientsHashBytes, 0);
  combinedBytes3.set(plainHash2InputBytes, 32);
  combinedBytes3.set(plainHash3InputBytes, 64);
  console.log(combinedBytes3);
  const combinedBytesHashed3 = ethers.keccak256(combinedBytes3); // "0x..."
  combinedBytesHashedBytes3 = ethers.getBytes(combinedBytesHashed3); // Uint8Array of 32 bytes
  const ts1Input = document.getElementById("ts1Input").value.trim();
  const ts1InputBigInt = BigInt(ts1Input);
  console.log(ts1InputBigInt, typeof ts1InputBigInt);

  const chamHashValue3 = await window.chamHash(
    window.g,
    window.p,
    window.q,
    window.y,
    combinedBytesHashedBytes3,
    ts1InputBigInt
  );
  console.log("g:", window.g, typeof window.g);
  console.log("p:", window.p, typeof window.p);
  console.log("q:", window.q, typeof window.q);
  console.log("y:", window.y, typeof window.y);
  console.log("combinedBytesHashedBytes3:", combinedBytesHashedBytes3, typeof combinedBytesHashedBytes3);
  console.log("ts1InputBigInt:", ts1InputBigInt, typeof ts1InputBigInt);
  console.log("chamHashValue3:", chamHashValue3, typeof chamHashValue3);
  return chamHashValue3;
}
document.getElementById("verificationOfChamHashButton").onclick = async function () {
  const finalH3 = await verifyChamHash();
  document.getElementById("verificationChamHashResult").innerHTML = finalH3.toString();
};
