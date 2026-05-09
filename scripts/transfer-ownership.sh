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
EXECUTE=0
NEW_OWNER=""

usage() {
  cat <<'EOF'
Usage:
  bash ./scripts/transfer-ownership.sh --new-owner <address> [--execute] [--network <network>]

Description:
  Transfers ownership of all Proxy and ProxyAdmin contracts and sets the delegate
  on each Proxy across one or more mainnet networks.
  By default it performs a dry run for all 7 mainnets.

Examples:
  bash ./scripts/transfer-ownership.sh --new-owner 0xABC...
  bash ./scripts/transfer-ownership.sh --new-owner 0xABC... --execute
  bash ./scripts/transfer-ownership.sh --network ethereum-mainnet --new-owner 0xABC... --execute

Notes:
  - Set LEDGER_ACCOUNT (or PRIVATE_KEY / MNEMONIC) in .env for signing.
  - Open the Ethereum app on the Ledger before running with --execute.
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
    --new-owner)
      if [[ $# -lt 2 ]]; then
        echo "Missing value for --new-owner" >&2
        exit 1
      fi
      NEW_OWNER="$2"
      shift 2
      ;;
    --new-owner=*)
      NEW_OWNER="${1#*=}"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

if [[ -z "$NEW_OWNER" ]]; then
  echo "Error: --new-owner is required" >&2
  usage >&2
  exit 1
fi

if [[ ${#NETWORKS[@]} -eq 0 ]]; then
  NETWORKS=("${DEFAULT_NETWORKS[@]}")
fi

for network in "${NETWORKS[@]}"; do
  echo ""
  echo "========================================"
  echo "Network: $network"
  echo "========================================"

  cmd=(pnpm hardhat lz:oft:transfer-ownership --network "$network" --new-owner "$NEW_OWNER")

  if [[ $EXECUTE -eq 1 ]]; then
    cmd+=(--execute)
  fi

  printf '+ '
  printf '%q ' "${cmd[@]}"
  printf '\n'

  "${cmd[@]}"
done
