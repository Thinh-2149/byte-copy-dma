module byte_copy_dma(
    input logic clk,
    input logic rst,
    input logic psel,
    input logic penable,
    input logic pwrite,
    input logic [1:0] paddr,
    input logic [7:0] pwdata,
    input logic mem_ready,
    input logic [7:0] read_data,
    output logic [7:0] prdata,
    output logic bus_valid,
    output logic bus_write,
    output logic [3:0] address,
    output logic [7:0] write_data,
    output logic done,
    output logic error
);
localparam IDLE=2'd0, READ_BUS=2'd1, WRITE_BUS=2'd2;
logic [1:0] state;
logic [3:0] src, dst;
logic [4:0] length, index_reg;
assign bus_valid=state!=IDLE;
assign bus_write=state==WRITE_BUS;
assign address=(bus_write ? dst : src)+index_reg;
always_comb case(paddr)
    0: prdata={4'b0,src};
    1: prdata={4'b0,dst};
    2: prdata={3'b0,length};
    default: prdata={5'b0,error,done,bus_valid};
endcase
always_ff @(posedge clk) begin
    if(rst) begin
        state<=IDLE; src<=0; dst<=0; length<=0; index_reg<=0;
        write_data<=0; done<=0; error<=0;
    end else if(state==IDLE && psel && penable && pwrite) begin
        case(paddr)
            0: src<=pwdata[3:0];
            1: dst<=pwdata[3:0];
            2: length<=pwdata[4:0];
            3: if(pwdata[0]) begin
                index_reg<=0; done<=0; error<=0;
                if(({2'b0,src}+{1'b0,length})>16 || ({2'b0,dst}+{1'b0,length})>16)
                    begin error<=1; done<=1; end
                else if(length==0) done<=1;
                else state<=READ_BUS;
            end
        endcase
    end else if(bus_valid && mem_ready) begin
        if(state==READ_BUS) begin write_data<=read_data; state<=WRITE_BUS; end
        else if(index_reg+1'b1==length) begin done<=1; state<=IDLE; end
        else begin index_reg<=index_reg+1'b1; state<=READ_BUS; end
    end
end
endmodule
