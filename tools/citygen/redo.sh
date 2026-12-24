#!/bin/bash
# Works out the whole city again from the two layout scripts and writes the changes to a file. It does not touch the map.
# WARNING: the map has been edited by hand since. Applying this file puts back every c_ and o_ shape, so fold later edits
# into the scripts first. For small changes use tools/plan.ts apply, not this.
set -e
cd "$(dirname "$0")/../.."
T=$(mktemp -d)
npx tsx tools/citygen/inner.ts "$T/inner.json" tools/citygen/start.json
npx tsx tools/citygen/outer.ts "$T/all.json" tools/citygen/start.json "$T/inner.json"
echo "Written to $T/all.json"
