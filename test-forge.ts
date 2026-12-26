import assert from "node:assert/strict";
import {validateUrl,requestUrl,safeUrl,summary,sendRequest} from "./lib/forge.ts";
import {handleDemo} from "./lib/demo.ts";
const origin="https://forge.test";
assert.equal(validateUrl("/api/demo",origin).href,origin+"/api/demo");
for(const bad of ["http://example.com","https://localhost","https://127.0.0.1","https://user:password@example.com","/admin"])assert.throws(()=>validateUrl(bad,origin));
assert.equal(requestUrl("https://example.com",[{key:"q",value:"hello world"}],origin).searchParams.get("q"),"hello world");
assert.equal(safeUrl("https://example.com/a?token=secret",origin),"https://example.com/a");
assert.deepEqual(summary([{status:200,ms:50},{status:503,ms:150}]),{count:2,uptime:50,avg:100});
for(const [method,status] of ([["GET",200],["POST",201],["PUT",200],["PATCH",200],["DELETE",200],["HEAD",200],["OPTIONS",204]] as const)){
 const request=new Request(origin+"/api/demo",{method,body:["POST","PUT","PATCH","DELETE"].includes(method)?'{"name":"test"}':undefined});
 assert.equal((await handleDemo(request)).status,status);
}
assert.equal((await handleDemo(new Request(origin+"/api/demo?status=503"))).status,503);
assert.equal((await handleDemo(new Request(origin+"/api/demo",{method:"POST",body:"invalid"}))).status,400);
const mocked=async(input:URL|RequestInfo,init?:RequestInit)=>handleDemo(new Request(input,init));
const result=await sendRequest(new URL(origin+"/api/demo"),"POST",[{key:"Content-Type",value:"application/json"}],'{"name":"test"}',new AbortController().signal,mocked);
assert.equal(result.status,201);assert.equal(JSON.parse(result.body).received.name,"test");assert(result.bytes>0);
const huge=await sendRequest(new URL(origin+"/api/demo"),"GET",[],"",new AbortController().signal,async()=>new Response("x".repeat(300000)));
assert(huge.truncated);assert.equal(huge.bytes,262144);
console.log("PASS: URL security, query encoding, secret removal, statistics, seven HTTP methods, JSON validation, failure status, response parsing and size cap.");
