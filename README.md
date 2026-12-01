# Byte-Copy DMA Engine

Program an APB register descriptor, then alternate memory reads and writes until the byte count expires. The two external 16-byte banks occupy separate address spaces. Transfers remain stable while ready is low. Invalid ranges set the error flag without starting a copy.

[Interactive demo](https://thinh-2149.github.io/byte-copy-dma/) · [GitHub Actions](https://github.com/Thinh-2149/byte-copy-dma/actions/workflows/verify.yml)

## Block diagram

```mermaid
flowchart LR
    n0["APB descriptor registers"]
    n1["Read-write FSM"]
    n2["Byte latch"]
    n3["Destination bank"]
    n0 --> n1 --> n2 --> n3
```

## Signal interface

| Signal | Direction | Width | Meaning |
| --- | --- | ---: | --- |
| `clk` | Input | 1 | Rising-edge clock. |
| `rst` | Input | 1 | Synchronous active-high reset. |
| `psel` | Input | 1 | APB select. |
| `penable` | Input | 1 | APB access phase. |
| `pwrite` | Input | 1 | APB write direction. |
| `paddr` | Input | 2 | Word index: 0 source, 1 destination, 2 length, 3 command/status. |
| `pwdata` | Input | 8 | Write data. Write bit 0 at index 3 to start. |
| `mem_ready` | Input | 1 | Current bus transaction accepted. |
| `read_data` | Input | 8 | Source byte at the read address. |
| `prdata` | Output | 8 | Descriptor readback or status bits [2:0] = error, done, busy. APB access completes in one cycle. |
| `bus_valid` | Output | 1 | A memory transaction is pending. |
| `bus_write` | Output | 1 | High selects destination write; low selects source read. |
| `address` | Output | 4 | Active bank address. |
| `write_data` | Output | 8 | Latched byte for the destination. |
| `done` | Output | 1 | Sticky completion status until a new command. |
| `error` | Output | 1 | Invalid descriptor. |

All sequential state changes on the rising edge of `clk`. Assert `rst` high across a rising edge to reset the controller. Inputs are assumed synchronous in this educational design.

## Try the lab

- **Four-byte copy.** Copy source 02–05 to destination 06–09.
- **Zero length.** Complete immediately with zero writes.
- **Three wait states.** Hold the write transaction for three cycles.

The live controls use an independent JavaScript model. Open **Recorded RTL samples** for post-edge values written by the SystemVerilog testbench. Hardware ports are hexadecimal, and the cycle counter is decimal. The sample viewer lets you choose any contiguous window from the run.

## Reproduce

On Ubuntu, install Icarus Verilog, Yosys, Node.js and Bash. From the repository root run:

```sh
bash verify.sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000`. The self-checking testbench stops on the first mismatch. The script also synthesizes the design and checks the netlist with Yosys. The **rtl-verification** Actions artifact includes `trace.vcd`, CSV and JSON samples, simulation and synthesis logs, and the synthesized JSON netlist. After deployment, a browser check opens the public page at 390 px, runs the three scenarios, checks the source link and opens the recorded samples.
