#!/usr/bin/env bash
# send-oft-all-paths.sh
# Sends OFT tokens across all pathway combinations bidirectionally.
# Starts with 1 OFT token on Ethereum and traverses every pathway defined
# in layerzero.mainnet.config.ts in both directions.
#
# Execution is split into three phases:
#   Phase 1: Ethereum → all 6 other networks           (requires token on Ethereum)
#   Phase 2: All non-ETH bidirectional combinations    (requires tokens from Phase 1)
#   Phase 3: All other networks → Ethereum             (requires tokens from Phase 2)
#
# NOTE: Each phase can only succeed after the previous phase's transactions are
#       fully delivered on the destination chain (finality + DVN confirmation).
#       Use --phase N, wait for delivery on LayerZero Scan, then run --phase N+1.

set -euo pipefail

# ---------------------------------------------------------------------------
# Network name → Endpoint ID mapping (LayerZero V2 mainnets)
# ---------------------------------------------------------------------------
ETH_NETWORK="ethereum-mainnet";   ETH_EID=30101
BNB_NETWORK="bnb-mainnet";        BNB_EID=30102
BASE_NETWORK="base-mainnet";      BASE_EID=30184
POL_NETWORK="polygon-mainnet";    POL_EID=30109
ARB_NETWORK="arbitrum-mainnet";   ARB_EID=30110
OPT_NETWORK="optimism-mainnet";   OPT_EID=30111
MNT_NETWORK="mantle-mainnet";     MNT_EID=30181

OAPP_CONFIG="layerzero.mainnet.config.ts"

# ---------------------------------------------------------------------------
# Defaults
# ---------------------------------------------------------------------------
AMOUNT="0.1"
TO=""
EXECUTE=0
PHASE="all"   # "1" | "2" | "3" | "all"

# ---------------------------------------------------------------------------
# Usage
# ---------------------------------------------------------------------------
usage() {
  cat <<'EOF'
Usage:
  bash ./scripts/send-oft-all-paths.sh --to <address> [options]

Description:
  Sends OFT tokens across every pathway in layerzero.mainnet.config.ts
  bidirectionally.  With a single OFT token starting on Ethereum the sends
  are ordered into three phases so tokens are always available on the source
  chain before the next send.

  Phase 1 (6 sends)  – Ethereum → BSC, Base, Polygon, Arbitrum, Optimism, Mantle
  Phase 2 (30 sends) – All non-ETH bidirectional combinations:
    BSC↔Base, BSC↔Polygon, BSC↔Arbitrum, BSC↔Optimism, BSC↔Mantle
    Base↔Polygon, Base↔Arbitrum, Base↔Optimism, Base↔Mantle
    Polygon↔Arbitrum, Polygon↔Optimism, Polygon↔Mantle
    Arbitrum↔Optimism, Arbitrum↔Mantle
    Optimism↔Mantle
  Phase 3 (6 sends)  – All other networks → Ethereum (consolidation)

  Wait for each phase's transactions to be delivered (check LayerZero Scan)
  before running the next phase.

Options:
  --to <address>      Recipient address on all destination chains (required)
  --amount <amount>   Amount to send per transfer, human-readable (default: 0.1)
  --phase <1|2|3|all> Run only Phase 1, 2, 3, or all (default: all)
  --execute           Submit transactions; omit for a dry run (prints commands)
  -h, --help          Show this help

Examples:
  # Dry run – print all 30 commands without sending
  bash ./scripts/send-oft-all-paths.sh --to 0xYourAddress

  # Execute Phase 1 only (Ethereum → others)
  bash ./scripts/send-oft-all-paths.sh --to 0xYourAddress --amount 0.1 --phase 1 --execute

  # After Phase 1 is delivered, execute Phase 2
  bash ./scripts/send-oft-all-paths.sh --to 0xYourAddress --amount 0.1 --phase 2 --execute

  # After Phase 2 is delivered, send everything back to Ethereum
  bash ./scripts/send-oft-all-paths.sh --to 0xYourAddress --amount 0.1 --phase 3 --execute
EOF
}

# ---------------------------------------------------------------------------
# Argument parsing
# ---------------------------------------------------------------------------
while [[ $# -gt 0 ]]; do
  case "$1" in
    --to)
      [[ $# -lt 2 ]] && { echo "Missing value for --to" >&2; exit 1; }
      TO="$2"; shift 2 ;;
    --to=*)
      TO="${1#*=}"; shift ;;
    --amount)
      [[ $# -lt 2 ]] && { echo "Missing value for --amount" >&2; exit 1; }
      AMOUNT="$2"; shift 2 ;;
    --amount=*)
      AMOUNT="${1#*=}"; shift ;;
    --phase)
      [[ $# -lt 2 ]] && { echo "Missing value for --phase" >&2; exit 1; }
      PHASE="$2"; shift 2 ;;
    --phase=*)
      PHASE="${1#*=}"; shift ;;
    --execute)
      EXECUTE=1; shift ;;
    -h|--help)
      usage; exit 0 ;;
    *)
      echo "Unknown argument: $1" >&2; usage; exit 1 ;;
  esac
done

if [[ -z "$TO" ]]; then
  echo "Error: --to <address> is required." >&2
  usage
  exit 1
fi

if [[ "$PHASE" != "1" && "$PHASE" != "2" && "$PHASE" != "3" && "$PHASE" != "all" ]]; then
  echo "Error: --phase must be 1, 2, 3, or all." >&2
  exit 1
fi

# ---------------------------------------------------------------------------
# Core send function
# ---------------------------------------------------------------------------
SEND_COUNT=0

run_send() {
  local src_network="$1"
  local src_eid="$2"
  local dst_network="$3"
  local dst_eid="$4"

  SEND_COUNT=$(( SEND_COUNT + 1 ))

  echo
  echo "------------------------------------------------------------"
  echo "Send #${SEND_COUNT}: ${src_network} → ${dst_network}"
  echo "  src-eid: ${src_eid}  dst-eid: ${dst_eid}  amount: ${AMOUNT}"
  echo "------------------------------------------------------------"

  local cmd=(
    pnpm hardhat lz:oft:send
    --network     "$src_network"
    --src-eid     "$src_eid"
    --dst-eid     "$dst_eid"
    --amount      "$AMOUNT"
    --to          "$TO"
    --oapp-config "$OAPP_CONFIG"
  )

  printf '+ '
  printf '%q ' "${cmd[@]}"
  printf '\n'

  if [[ $EXECUTE -eq 1 ]]; then
    "${cmd[@]}"
  fi
}

# ---------------------------------------------------------------------------
# Phase 1 – Ethereum → all other networks  (5 sends)
# ---------------------------------------------------------------------------
run_phase1() {
  echo
  echo "============================================================"
  echo "PHASE 1 – Ethereum → all other networks (6 sends)"
  echo "============================================================"

  run_send "$ETH_NETWORK" "$ETH_EID" "$BNB_NETWORK"  "$BNB_EID"
  run_send "$ETH_NETWORK" "$ETH_EID" "$BASE_NETWORK" "$BASE_EID"
  run_send "$ETH_NETWORK" "$ETH_EID" "$POL_NETWORK"  "$POL_EID"
  run_send "$ETH_NETWORK" "$ETH_EID" "$ARB_NETWORK"  "$ARB_EID"
  run_send "$ETH_NETWORK" "$ETH_EID" "$OPT_NETWORK"  "$OPT_EID"
  run_send "$ETH_NETWORK" "$ETH_EID" "$MNT_NETWORK"  "$MNT_EID"
}

# ---------------------------------------------------------------------------
# Phase 2 – all remaining bidirectional combinations  (25 sends)
#   Includes return legs from Phase 1 pairs and all non-ETH cross-pairs.
# ---------------------------------------------------------------------------
run_phase2() {
  echo
  echo "============================================================"
  echo "PHASE 2 – non-ETH bidirectional sends (30 sends)"
  echo "(Requires Phase 1 tokens to have arrived on destination chains)"
  echo "============================================================"

  # Base ↔ BSC
  run_send "$BASE_NETWORK" "$BASE_EID" "$BNB_NETWORK"  "$BNB_EID"
  run_send "$BNB_NETWORK"  "$BNB_EID"  "$BASE_NETWORK" "$BASE_EID"

  # Base ↔ Polygon
  run_send "$BASE_NETWORK" "$BASE_EID" "$POL_NETWORK"  "$POL_EID"
  run_send "$POL_NETWORK"  "$POL_EID"  "$BASE_NETWORK" "$BASE_EID"

  # Base ↔ Arbitrum
  run_send "$BASE_NETWORK" "$BASE_EID" "$ARB_NETWORK"  "$ARB_EID"
  run_send "$ARB_NETWORK"  "$ARB_EID"  "$BASE_NETWORK" "$BASE_EID"

  # Base ↔ Optimism
  run_send "$BASE_NETWORK" "$BASE_EID" "$OPT_NETWORK"  "$OPT_EID"
  run_send "$OPT_NETWORK"  "$OPT_EID"  "$BASE_NETWORK" "$BASE_EID"

  # Base ↔ Mantle
  run_send "$BASE_NETWORK" "$BASE_EID" "$MNT_NETWORK"  "$MNT_EID"
  run_send "$MNT_NETWORK"  "$MNT_EID"  "$BASE_NETWORK" "$BASE_EID"

  # BSC ↔ Polygon
  run_send "$BNB_NETWORK"  "$BNB_EID"  "$POL_NETWORK"  "$POL_EID"
  run_send "$POL_NETWORK"  "$POL_EID"  "$BNB_NETWORK"  "$BNB_EID"

  # BSC ↔ Arbitrum
  run_send "$BNB_NETWORK"  "$BNB_EID"  "$ARB_NETWORK"  "$ARB_EID"
  run_send "$ARB_NETWORK"  "$ARB_EID"  "$BNB_NETWORK"  "$BNB_EID"

  # BSC ↔ Optimism
  run_send "$BNB_NETWORK"  "$BNB_EID"  "$OPT_NETWORK"  "$OPT_EID"
  run_send "$OPT_NETWORK"  "$OPT_EID"  "$BNB_NETWORK"  "$BNB_EID"

  # BSC ↔ Mantle
  run_send "$BNB_NETWORK"  "$BNB_EID"  "$MNT_NETWORK"  "$MNT_EID"
  run_send "$MNT_NETWORK"  "$MNT_EID"  "$BNB_NETWORK"  "$BNB_EID"

  # Polygon ↔ Arbitrum
  run_send "$POL_NETWORK"  "$POL_EID"  "$ARB_NETWORK"  "$ARB_EID"
  run_send "$ARB_NETWORK"  "$ARB_EID"  "$POL_NETWORK"  "$POL_EID"

  # Polygon ↔ Optimism
  run_send "$POL_NETWORK"  "$POL_EID"  "$OPT_NETWORK"  "$OPT_EID"
  run_send "$OPT_NETWORK"  "$OPT_EID"  "$POL_NETWORK"  "$POL_EID"

  # Polygon ↔ Mantle
  run_send "$POL_NETWORK"  "$POL_EID"  "$MNT_NETWORK"  "$MNT_EID"
  run_send "$MNT_NETWORK"  "$MNT_EID"  "$POL_NETWORK"  "$POL_EID"

  # Arbitrum ↔ Optimism
  run_send "$ARB_NETWORK"  "$ARB_EID"  "$OPT_NETWORK"  "$OPT_EID"
  run_send "$OPT_NETWORK"  "$OPT_EID"  "$ARB_NETWORK"  "$ARB_EID"

  # Arbitrum ↔ Mantle
  run_send "$ARB_NETWORK"  "$ARB_EID"  "$MNT_NETWORK"  "$MNT_EID"
  run_send "$MNT_NETWORK"  "$MNT_EID"  "$ARB_NETWORK"  "$ARB_EID"

  # Optimism ↔ Mantle
  run_send "$OPT_NETWORK"  "$OPT_EID"  "$MNT_NETWORK"  "$MNT_EID"
  run_send "$MNT_NETWORK"  "$MNT_EID"  "$OPT_NETWORK"  "$OPT_EID"
}

# ---------------------------------------------------------------------------
# Phase 3 – all other networks → Ethereum  (5 sends, consolidation)
# ---------------------------------------------------------------------------
run_phase3() {
  echo
  echo "============================================================"
  echo "PHASE 3 – all networks → Ethereum (6 sends, consolidation)"
  echo "(Requires Phase 2 tokens to have arrived on destination chains)"
  echo "============================================================"

  run_send "$BNB_NETWORK"  "$BNB_EID"  "$ETH_NETWORK" "$ETH_EID"
  run_send "$BASE_NETWORK" "$BASE_EID" "$ETH_NETWORK" "$ETH_EID"
  run_send "$POL_NETWORK"  "$POL_EID"  "$ETH_NETWORK" "$ETH_EID"
  run_send "$ARB_NETWORK"  "$ARB_EID"  "$ETH_NETWORK" "$ETH_EID"
  run_send "$OPT_NETWORK"  "$OPT_EID"  "$ETH_NETWORK" "$ETH_EID"
  run_send "$MNT_NETWORK"  "$MNT_EID"  "$ETH_NETWORK" "$ETH_EID"
}

# ---------------------------------------------------------------------------
# Run requested phases
# ---------------------------------------------------------------------------
if [[ $EXECUTE -eq 0 ]]; then
  echo
  echo "*** DRY RUN – pass --execute to submit transactions ***"
fi

case "$PHASE" in
  1)   run_phase1 ;;
  2)   run_phase2 ;;
  3)   run_phase3 ;;
  all) run_phase1; run_phase2; run_phase3 ;;
esac

echo
echo "============================================================"
if [[ $EXECUTE -eq 1 ]]; then
  echo "Done. Total sends executed: ${SEND_COUNT}"
else
  echo "Done. Total commands printed: ${SEND_COUNT} (dry run – no transactions were submitted)"
fi
echo "============================================================"
