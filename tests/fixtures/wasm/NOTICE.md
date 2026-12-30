# Recorded Mainnet Wasm Fixtures

These `.wasm` binaries were fetched from Stellar mainnet (`https://mainnet.sorobanrpc.com`) for offline browser E2E testing in `tests/helpers/page.ts`, so that `fetchWasm` SHA-256 verification (CORE-11) passes against the real hashes in `data/labels.json` without any live network calls during tests.

| File | Contract | SHA-256 (verified) | Size (bytes) | Source |
|---|---|---|---|---|
| `18051456816b66f12e773a56f77c5794fac1b1fb7ab6e22d4fad5a412770f73e.wasm` | Soroswap pair token | `18051456816b66f12e773a56f77c5794fac1b1fb7ab6e22d4fad5a412770f73e` | 27,410 | https://github.com/soroswap/core/blob/6438eb78a5470a82bb857ab029fa5da58135b6dd/contracts/pair/src/soroswap_pair_token/contract.rs |
| `a41fc53d6753b6c04eb15b021c55052366a4c8e0e21bc72700f461264ec1350e.wasm` | Blend lending pool v2 | `a41fc53d6753b6c04eb15b021c55052366a4c8e0e21bc72700f461264ec1350e` | 57,328 | https://github.com/blend-capital/blend-contracts-v2/blob/c19abee5b9be4f49e0cda9057e87d343e5dcc095/pool/src/contract.rs |
