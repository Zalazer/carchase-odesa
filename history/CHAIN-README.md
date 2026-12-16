# CarChase Odesa segment patch chain

17 sequential transitions from v323 through c931. Each generated patch was applied to the previous rebuilt output and independently SHA-256 checked against the named source build. No repository commit was made.

## Totals

- Code patch JSON: 5,919,647 bytes raw; 1,991,439 bytes gzip; 1,020 localized code pairs.
- Data delta manifests: 610,480 bytes raw; 136,619 bytes gzip.
- Data inserts: 181,430,344 bytes raw; compressed delta blobs: 91,415,635 bytes gzip.
- Combined patch artifacts: 187,960,471 bytes raw; 93,543,693 bytes gzip.
- Data operations: 13,591.
- Final rebuilt c931 SHA-256: `20628a29ba0780354f2059b841057fd1006b24453f8e5e1ecfe148fb9426a147`.

The original `chain-summary.json` records per-step counts, sizes, exact source paths and SHA-256 values. `chain-table.csv` is a flat table with the same per-step metrics.

## Layout

- `v323-v331/`: first transition from the public repository v323 base to v331.
- `chain/02_*` through `chain/17_*`: subsequent transitions in chronological order. Each folder contains `code-patch.json` and `.gz`, `data-patch.json` and `.gz`, plus one or more `data-patch-NN.bin` block-delta payloads and gzip counterparts.
- `make_segment_patches.py`: generates code segments plus data-region block deltas.
- `apply_segment_patch.py`: applies one transition and reports whether output matches target SHA-256.
- `run_chain_batch.py`: sequential generator/verifier; each transition is written and checked before the next one.
- `rebuilt-c931.html`: final reconstructed build, byte-for-byte identical to source c931.

## Notes

- Data delta payloads are kept outside Git-facing code-patch JSON. The GitHub release upload has not been performed.
- No code was executed from the game HTML during this work.
- The code segment JSON uses readable old/new strings where valid UTF-8; non-text fragments use base64 in the pair payload. Data deltas are separate block-copy/insert operations.
- The first v323 source is the repository checkout at HEAD `d4bce79f85dc6d2b60fb2243efbd2aa59605e123`; the working tree remains unchanged.
