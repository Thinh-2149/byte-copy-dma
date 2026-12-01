#!/usr/bin/env bash
set -euo pipefail
mkdir -p build
iverilog -g2012 -Wall -s test -o build/test.vvp rtl.sv test.sv
vvp build/test.vvp | tee build/simulation.log
yosys -p 'read_verilog -sv rtl.sv; synth -top byte_copy_dma; check -assert; stat; write_json build/netlist.json' | tee build/synthesis.log
node scripts/build-site.cjs
