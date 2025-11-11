// Function for extended Euclidean Algorithm
function gcdExtended(a, b) {
  if (a == 0n) return [b, 0n, 1n]; // cuz if a = 0, gcd is b, and 0*x + 1*y = b
  const [gcd, x1, y1] = gcdExtended(b % a, a); // Recursive call: Find gcd and coefficients for the smaller problem.
  const x = y1 - (b / a) * x1; // Update x and y using results of recursive
  const y = x1; //update the coeff for b
  return [gcd, x, y]; //such that ax + by = gcd, Return the gcd and the coefficients
}

function modInverse(a, m) {
  // compute modinv of a % m
  a = ((a % m) + m) % m; // Ensure a is in [0, m-1]
  const [gcd, x] = gcdExtended(a, m); // use gcdExtended to get gcd and coeff x
  if (gcd !== 1n) throw new Error("Inverse doesn't exist"); // if a, m are NOT coprime, the inverse doesn't exist
  return ((x % m) + m) % m; // Ensure positive result [0, m-1]
}

//above is (adjusted so that it works with BigInt) from https://www.geeksforgeeks.org/dsa/multiplicative-inverse-under-modulo-m/

// there is no built-in prime, isProbablyPrime in browser js, so need to build them
// cuz we need to generate large random primes, check if BigInts are prime
// use Miller-Rabin primality test for isProbablyPrime
// JS program Miller-Rabin primality test

function powMod(base, exp, mod) {
  let res = 1n;
  while (exp >= 1n) {
    if (exp % 2n === 1n) {
      res = (res * base) % mod;
      exp -= 1n;
    } else {
      base = (base * base) % mod;
      exp /= 2n;
    }
  }
  return res;
}
function millerTest(d, n) {
  //pick a random a in [2, n-2]
  const min = 2n;
  const max = n - 2n;

  // Pick a random number in [2..n-2]
  const a = min + randBelow(max - min + 1n); //randBelow returns a [0, max-min], so add min
  let x = powMod(a, d, n);
  if (x === 1n || x === n - 1n) return true;

  // Keep squaring x while one of the following doesn't happen
  // 1. d does not reach n-1
  // 2. (x^2) % n is not 1
  // 3. (x^2) % n is not n-1
  while (d !== n - 1n) {
    x = (x * x) % n;
    d *= 2n;

    if (x === 1n) return false;
    if (x === n - 1n) return true;
  }
  return false; // Return composite
}

// It returns false if n is composite and returns true if n is probably prime.
// k is an input parameter that determines accuracy level.
// the higher k value, the higher accuracy.
//For general use: A default value like 5 is common, providing a reasonable level of confidence.
function isProbablyPrime(n, k = 5) {
  // Corner cases
  if (n <= 1n || n === 4n) return false;
  if (n <= 3n) return true;
  // Find r such that n = 2^d * r + 1 for some r >= 1
  let d = n - 1n;
  while (d % 2n === 0n) d /= 2n;
  // Iterate given number of 'k' times
  for (let i = 0; i < k; i++) {
    if (!millerTest(d, n)) return false;
  }
  return true;
}

//above (millerTest, isProbablyPrime) is adjusted according to the requirements of this project, and from https://www.geeksforgeeks.org/dsa/primality-test-set-3-miller-rabin/

// there is no prime generator in browser js, so need to build one
async function prime(bitLength) {
  while (true) {
    let p = randBelow(1n << BigInt(bitLength));
    if (p % 2n === 0n) p += 1n; // p should be odd, if even add 1
    if (p < 1n << BigInt(bitLength - 1)) p += 1n << BigInt(bitLength - 1);
    // the highest bit should be set so that p has the desired bit length
    if (isProbablyPrime(p)) return p;
  }
}

function bytesToBigInt(bytes) {
  //converts byte array (ex: hash output) to a BigInt by converting each byte to a hex string, joining them, and parsing as BigInt
  if (typeof bytes === "string" && bytes.startsWith("0x")) {
    // ethers.keccak256 returns a hex string starting with '0x'
    return BigInt(bytes);
  } //if not , assume it's a Uint8Array
  let hex = Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
  return BigInt("0x" + hex);
} // this func is needed to convert hash outputs(bytes) into numbers of modular arithmetic

function hashToZq(msg, q) {
  // hashes a msg and maps it into the range [0, q-1]  //Fig 1, line 5
  const hashBytes = ethers.keccak256(msg);
  const hashInt = bytesToBigInt(hashBytes);
  return hashInt % BigInt(q);
}

function bitLength(n) {
  if (typeof n !== "bigint") n = BigInt(n); // ensure n is a BigInt
  return n.toString(2).length; // convert n to binary string, and returns the length of that string
} // which is the number of bits needed to represent n in binary
// func is needed to ensure generated primes have the correct bit length

let pLength = 64;
let qLength = 16;

async function generate_p_q(pLength, qLength) {
  // pLength should be 2048, and qLength 160, but for testing 64 and 16,
  // and cuz for pLength >= 128, qLength >=32, it throws "RangeError: Maximum BigInt size exceeded"
  while (true) {
    const q = await prime(qLength);
    const min_k = (1n << BigInt(pLength - 1)) / q;
    const max_k = (1n << BigInt(pLength)) / q;
    for (let k = min_k; k < max_k; k++) {
      const p = q * k + 1n; //Fig 1, line 1
      if (bitLength(p) === pLength && (await isProbablyPrime(p))) {
        return [p, q];
      }
    }
  }
}
//the func above generates a random prime q,
//then calc the range for k such that const p = q * k + 1n; has the desired bit length
//for each k computes p and checks if it's prime and hash correct bit length
//if so returns [p,q]

function randBelow(n) {
  if (typeof n !== "bigint") n = BigInt(n);
  const bytes = Math.ceil(n.toString(2).length / 8);
  let rand;
  do {
    const arr = new Uint8Array(bytes);
    window.crypto.getRandomValues(arr);
    rand = BigInt(
      "0x" +
        Array.from(arr)
          .map((x) => x.toString(16).padStart(2, "0"))
          .join("")
    );
  } while (rand >= n);
  return rand;
}

async function subgroupGenerator(p, q) {
  if ((p - 1n) % q !== 0n) {
    throw new Error("q must divide p-1");
  } // lagrange theorem: order of subgroup divides order of group
  while (true) {
    const h = randBelow(p - 2n) + 2n; // in [2, p-1] // Zp* elems are always in [1, p-1]
    const g = powMod(h, (p - 1n) / q, p); //Fig 1, line 2

    if (g !== 1n) {
      return g;
    }
  }
}

async function keyGen(g, q, p) {
  let x = randBelow(q - 1n) + 1n; //Fig 1, line 3
  let y = powMod(g, x, p); //Fig 1, line 4
  return [x, y];
}

async function chamHash(g, p, q, y, mBytes, rInt) {
  if (!(mBytes instanceof Uint8Array)) {
    throw new TypeError("mBytes must be a Uint8Array");
  }
  if (typeof rInt !== "bigint") {
    throw new TypeError("rInt must be a BigInt");
  }
  let hm = hashToZq(mBytes, q);

  rInt = ((rInt % q) + q) % q; // ensure rInt is in [0, q-1] and not >32 bits

  let H = (BigInt(g) ** BigInt(hm) * BigInt(y) ** BigInt(rInt)) % p; //Fig 1 line 6
  return H;
}

//Fig 3, point 3
async function collide(x, q, mBytes, rInt, mPrimeBytes) {
  let hm = hashToZq(mBytes, q);
  let hm2 = hashToZq(mPrimeBytes, q);
  let invx = modInverse(x, q);
  let rPrime = (rInt + ((hm - hm2) % q) * invx) % q;
  if (rPrime < 0n) rPrime += q;
  return rPrime;
}

window.gcdExtended = gcdExtended;
window.modInverse = modInverse;
window.powMod = powMod;
window.millerTest = millerTest;
window.isProbablyPrime = isProbablyPrime;
window.prime = prime;
window.bytesToBigInt = bytesToBigInt;
window.hashToZq = hashToZq;
window.bitLength = bitLength;
window.generate_p_q = generate_p_q;
window.randBelow = randBelow;
window.subgroupGenerator = subgroupGenerator;
window.keyGen = keyGen;
window.chamHash = chamHash;
window.collide = collide;
