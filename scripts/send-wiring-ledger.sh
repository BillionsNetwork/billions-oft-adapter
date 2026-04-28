#!/usr/bin/env bash
set -euo pipefail

DEFAULT_NETWORKS=(
  ethereum-mainnet
  bnb-mainnet
  base-mainnet
  polygon-mainnet
  arbitrum-mainnet
  optimism-mainnet
  mantle-mainnet
)

NETWORKS=()
PASSTHROUGH_ARGS=()
EXECUTE=0

usage() {
  cat <<'EOF'
Usage:
  bash ./scripts/send-wiring-ledger.sh [--execute] [--network <network>] [task args...]

Description:
  Runs the Ledger-backed Hardhat wiring sender across one or more configured networks.
  By default it performs a dry run for all six mainnets defined in hardhat.config.ts.

Examples:
  bash ./scripts/send-wiring-ledger.sh
  bash ./scripts/send-wiring-ledger.sh --execute
  bash ./scripts/send-wiring-ledger.sh --network ethereum-mainnet --omni-address 0x1a44076050125825900e736c501f859c50fE728c --execute
  bash ./scripts/send-wiring-ledger.sh --match "set receive library timeout" --start 0 --count 2

Notes:
  - Set LEDGER_ACCOUNT in .env to the address controlled by your Ledger.
  - Open the Ethereum app on the Ledger before running with --execute.
  - Any additional arguments are passed through to the Hardhat task lz:wiring:send.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --execute)
      EXECUTE=1
      shift
      ;;
    --network)
      if [[ $# -lt 2 ]]; then
        echo "Missing value for --network" >&2
        exit 1
      fi
      NETWORKS+=("$2")
      shift 2
      ;;
    --network=*)
      NETWORKS+=("${1#*=}")
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      PASSTHROUGH_ARGS+=("$1")
      shift
      ;;
  esac
done

if [[ ${#NETWORKS[@]} -eq 0 ]]; then
  NETWORKS=("${DEFAULT_NETWORKS[@]}")
fi

for network in "${NETWORKS[@]}"; do
  echo
  echo "============================================================"
  echo "Network: ${network}"
  echo "============================================================"

  cmd=(pnpm hardhat lz:wiring:send --network "$network")
  cmd+=("${PASSTHROUGH_ARGS[@]}")

  if [[ $EXECUTE -eq 1 ]]; then
    cmd+=(--execute)
  fi

  printf '+ '
  printf '%q ' "${cmd[@]}"
  printf '\n'

  "${cmd[@]}"
done
