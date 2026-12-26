export type Method = "GET"|"POST"|"PUT"|"PATCH"|"DELETE"|"HEAD"|"OPTIONS";
export type Pair = {key:string;value:string};
export type Result = {status:number;statusText:string;ms:number;bytes:number;headers:Pair[];body:string;error?:string;truncated?:boolean};
export const methods:Method[]=["GET","POST","PUT","PATCH","DELETE","HEAD","OPTIONS"];
export const bodyMethods=["POST","PUT","PATCH","DELETE"];
export const MAX_BODY=262144;
export function validateUrl(value:string, origin:string):URL {
  const u=new URL(value.trim(),origin);
  if(u.username||u.password) throw Error("Credentials in URLs are not allowed.");
  if(u.origin===origin && u.pathname==="/api/demo") return u;
  if(!/^https:\/\//i.test(value.trim()) || u.protocol!=="https:") throw Error("Use an absolute HTTPS URL or /api/demo.");
  if(u.origin===origin) throw Error("Only the sandbox API is available on this origin.");
  const host=u.hostname.toLowerCase();
  if(host==="localhost"||host.endsWith(".localhost")||host.endsWith(".local")||host.endsWith(".internal")||host.startsWith("[")||/^\d+\.\d+\.\d+\.\d+$/.test(host)||!host.includes(".")) throw Error("Use a public DNS hostname, not a local address or IP literal.");
  return u;
}
export function requestUrl(value:string,params:Pair[],origin:string):URL{
  const url=validateUrl(value,origin);
  for(const p of params) if(p.key.trim())url.searchParams.append(p.key.trim(),p.value);
  url.hash="";return url;
}
export function safeUrl(value:string, origin:string):string {
  try{const u=new URL(value,origin);u.username="";u.password="";u.search="";u.hash="";return u.origin===origin?u.pathname:u.toString();}catch{return "";}
}
export function pretty(text:string){try{return JSON.stringify(JSON.parse(text),null,2)}catch{return text}}
export function summary(samples:{status:number;ms:number}[]){
  const successful=samples.filter(s=>s.status>=200&&s.status<300).length;
  return {count:samples.length,uptime:samples.length?Math.round(successful/samples.length*1000)/10:null,avg:samples.length?Math.round(samples.reduce((a,s)=>a+s.ms,0)/samples.length):null};
}
export async function sendRequest(url:URL,method:Method,headers:Pair[],body:string,signal:AbortSignal,fetcher=fetch):Promise<Result>{
  const start=performance.now();
  try{
    const h=new Headers();
    for(const row of headers){if(row.key.trim())h.append(row.key.trim(),row.value);}
    if(bodyMethods.includes(method)&&body&&new TextEncoder().encode(body).length>MAX_BODY)throw Error("Request body exceeds 256 KiB.");
    const response=await fetcher(url,{method,headers:h,body:bodyMethods.includes(method)&&body?body:undefined,signal,credentials:"omit",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer"});
    const reader=response.body?.getReader(); const chunks:Uint8Array[]=[];let bytes=0;let truncated=false;
    if(reader)while(true){const {done,value}=await reader.read();if(done)break;const remaining=MAX_BODY-bytes;if(value.length>remaining){chunks.push(value.slice(0,remaining));bytes+=remaining;truncated=true;await reader.cancel();break;}chunks.push(value);bytes+=value.length;}
    const combined=new Uint8Array(bytes);let offset=0;for(const c of chunks){combined.set(c,offset);offset+=c.length;}
    return {status:response.status,statusText:response.statusText,ms:Math.round(performance.now()-start),bytes,headers:Array.from(response.headers,([key,value])=>({key,value})),body:new TextDecoder().decode(combined),truncated};
  }catch(e){return {status:0,statusText:"Request failed",ms:Math.round(performance.now()-start),bytes:0,headers:[],body:"",error:signal.aborted?"Request cancelled or timed out.":e instanceof TypeError?"Network error, CORS block, or redirect. Try the built-in sandbox or a CORS-enabled HTTPS endpoint.":String(e instanceof Error?e.message:e)}}
}
