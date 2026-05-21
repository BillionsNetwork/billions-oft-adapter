#!/usr/bin/env bash
set -euo pipefail

INPUT=""
OUTPUT="safe-txns"

usage() {
  cat <<'EOF'
Usage:
  bash ./scripts/generate-safe-txns.sh --input <file> [--output <dir>]

Description:
  Reads a LayerZero wiring transactions JSON file and generates one Safe
  Transaction Builder batch file per network, ready to import into the
  Safe Wallet UI Transaction Builder.

  Output files are written to:
    <output>/<network>/safe-batch.json

Arguments:
  --input <file>    Path to the wiring transactions JSON file (required)
  --output <dir>    Output directory for Safe batch files (default: safe-txns)
  -h, --help        Show this help

Examples:
  bash ./scripts/generate-safe-txns.sh --input wiring-txns.json
  bash ./scripts/generate-safe-txns.sh --input wiring-txns-update.json
  bash ./scripts/generate-safe-txns.sh --input wiring-txns.json --output /tmp/safe
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --input)
      if [[ $# -lt 2 ]]; then
        echo "Missing value for --input" >&2
        exit 1
      fi
      INPUT="$2"
      shift 2
      ;;
    --input=*)
      INPUT="${1#*=}"
      shift
      ;;
    --output)
      if [[ $# -lt 2 ]]; then
        echo "Missing value for --output" >&2
        exit 1
      fi
      OUTPUT="$2"
      shift 2
      ;;
    --output=*)
      OUTPUT="${1#*=}"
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

if [[ -z "$INPUT" ]]; then
  echo "Error: --input <file> is required." >&2
  usage >&2
  exit 1
fi

cmd=(pnpm hardhat lz:safe:generate --input "$INPUT" --output "$OUTPUT")

printf '+ '
printf '%q ' "${cmd[@]}"
printf '\n\n'

"${cmd[@]}"
