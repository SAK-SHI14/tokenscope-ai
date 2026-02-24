"""
main.py
-------
TokenScope CLI — run the SLM Token Usage Analyzer from the command line.

Usage
-----
    python main.py --input "Your text here"
    python main.py --input "Your text here" --max-tokens 150

Examples
--------
    python main.py --input "The Eiffel Tower is in Paris, France. It was built in 1889 by Gustave Eiffel."
    python main.py --input "Explain how neural networks learn." --max-tokens 100
"""

import argparse
import sys

from src.inference import run_inference, pretty_print


def parse_args():
    parser = argparse.ArgumentParser(
        prog="TokenScope",
        description=(
            "SLM Token Usage Analyzer — tracks input, prompt, output, "
            "and total token consumption using DistilGPT-2."
        ),
    )
    parser.add_argument(
        "--input",
        type=str,
        required=True,
        help="User text to analyze (will be combined with the fixed system prompt).",
    )
    parser.add_argument(
        "--max-tokens",
        type=int,
        default=200,
        dest="max_tokens",
        help="Maximum new tokens to generate (default: 200).",
    )
    parser.add_argument(
        "--json-only",
        action="store_true",
        dest="json_only",
        help="Print only the raw JSON output (no decorative output).",
    )
    return parser.parse_args()


def main():
    args = parse_args()

    if not args.input.strip():
        print("[Error] --input cannot be empty.", file=sys.stderr)
        sys.exit(1)

    print(f"\n🔍 TokenScope — Analyzing: \"{args.input[:60]}{'...' if len(args.input) > 60 else ''}\"")
    print(f"   Max new tokens : {args.max_tokens}")
    print()

    # Run the full inference pipeline
    result = run_inference(
        user_input=args.input,
        max_new_tokens=args.max_tokens,
    )

    if args.json_only:
        import json
        print(json.dumps(result, indent=2))
    else:
        pretty_print(result)


if __name__ == "__main__":
    main()
