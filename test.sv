`timescale 1ns/1ps
module test;
    logic clk;
    logic rst;
    logic psel;
    logic penable;
    logic pwrite;
    logic [1:0] paddr;
    logic [7:0] pwdata;
    logic mem_ready;
    logic [7:0] read_data;
    logic [7:0] prdata;
    logic bus_valid;
    logic bus_write;
    logic [3:0] address;
    logic [7:0] write_data;
    logic done;
    logic error;
    byte_copy_dma dut(.*);
    integer csv, cycle=0, checks=0, i;
    task tick;
        begin
            #4; clk=1; #1; cycle=cycle+1;
            $fwrite(csv,"%0d,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h,%0h\n",cycle,psel,penable,pwrite,paddr,pwdata,mem_ready,read_data,prdata,bus_valid,bus_write,address,write_data,done,error);
            #4; clk=0; #1;
        end
    endtask
    task check(input logic passed, input string message);
        begin
            checks=checks+1;
            if(passed !== 1'b1) $fatal(1,"Cycle %0d: %s",cycle,message);
        end
    endtask
logic [7:0] src_bank[0:15], dst_bank[0:15];
integer writes=0, j;
always_comb read_data=src_bank[address];
always @(posedge clk) if(!rst && bus_valid && bus_write && mem_ready) begin
    dst_bank[address]<=write_data; writes=writes+1;
end
task reg_write(input [1:0] addr,input [7:0] value);
    begin
        psel=1; pwrite=1; paddr=addr; pwdata=value; penable=0; tick;
        penable=1; tick; psel=0; penable=0; pwrite=0;
    end
endtask
task setup_copy(input integer n);
    begin
        for(j=0;j<16;j=j+1) begin src_bank[j]=35+17*j; dst_bank[j]=0; end
        writes=0; reg_write(0,2); reg_write(1,6); reg_write(2,n); reg_write(3,1);
    end
endtask
task verify_copy;
    begin
        check(done && !bus_valid && !error && writes==4,"four writes");
        for(j=0;j<16;j=j+1)
            check(dst_bank[j]===((j>=6 && j<=9)?src_bank[j-4]:8'h00),"destination and guards");
    end
endtask
    initial begin
        $dumpfile("build/trace.vcd"); $dumpvars(0,test);
        csv=$fopen("build/samples.csv","w");
        if(!csv) $fatal(1,"Cannot open sample file");
        $fdisplay(csv,"cycle,psel,penable,pwrite,paddr,pwdata,mem_ready,read_data,prdata,bus_valid,bus_write,address,write_data,done,error");
        clk=0; rst=1; psel=0; penable=0; pwrite=0; paddr=0; pwdata=0; mem_ready=0;
        tick; rst=0;
        mem_ready=1; setup_copy(4); repeat(8) tick; verify_copy;
        setup_copy(0); tick; check(done && !bus_valid && !writes,"zero length");
        setup_copy(4); tick; mem_ready=0;
        repeat(3) begin tick; check(bus_write && address==6 && write_data==src_bank[2] && writes==0,"write holds through stall"); end
        mem_ready=1; repeat(7) tick; verify_copy;
        setup_copy(16); check(error && done && !bus_valid,"range rejection");
        $display("PASS: %0d checks, %0d clock edges",checks,cycle);
        $fclose(csv); $finish;
    end
    initial begin #1000000; $fatal(1,"Testbench timeout"); end
endmodule
