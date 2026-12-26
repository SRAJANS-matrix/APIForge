// Stateless sandbox: real HTTP methods and statuses, no mutations of persistent records.
export async function handleDemo(request:Request){
 const url=new URL(request.url),method=request.method;
 const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-APIForge-Sandbox":"true","X-Content-Type-Options":"nosniff"}});
 const item=url.searchParams.get("resource");
 const code=url.searchParams.get("status");
 if(method==="OPTIONS")return new Response(null,{status:204,headers:{Allow:"GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS","Cache-Control":"no-store"}});
 if(method==="HEAD")return new Response(null,{status:200,headers:{"X-APIForge-Sandbox":"true","Cache-Control":"no-store"}});
 if(method==="GET"){
   if(code==="503")return json({error:"Service unavailable",sandbox:true},503);
   if(code==="404")return json({error:"Resource not found",sandbox:true},404);
   if(item==="health")return json({status:"healthy",service:"APIForge sandbox",timestamp:new Date().toISOString()});
   return json({data:[{id:1,name:"Ada",role:"Engineer"},{id:2,name:"Linus",role:"Developer"},{id:3,name:"Grace",role:"Architect"}],total:3,sandbox:true});
 }
 if(!["POST","PUT","PATCH","DELETE"].includes(method))return json({error:"Method not allowed"},405);
 let raw="";let n=0;const reader=request.body?.getReader();const decoder=new TextDecoder();
 if(reader)while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>65536){await reader.cancel();return json({error:"Sandbox body exceeds 64 KiB"},413);}raw+=decoder.decode(value,{stream:true});}
 raw+=decoder.decode();let payload:unknown=null;
 if(raw){try{payload=JSON.parse(raw)}catch{return json({error:"Sandbox expects valid JSON"},400)}}
 return json({message:method==="POST"?"Created (sandbox)":method==="DELETE"?"Deleted (sandbox)":"Updated (sandbox)",method,received:payload,sandbox:true,persistent:false},method==="POST"?201:200);
}
