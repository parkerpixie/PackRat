import {getStore} from "@netlify/blobs";
export default async req=>{
 const url=new URL(req.url), date=url.searchParams.get("week");
 const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
 if(!/^20\d\d-\d\d-\d\d$/.test(date)||new Date(date).getUTCDay()!==5)return reply({},400);
 const store=getStore({name:"packrat-weekends",consistency:"strong"});
 const key="week/"+date;
 const read=()=>store.getWithMetadata(key,{type:"json"});
 if(req.method==="GET")return reply((await read())?.data||{});
 if(req.method!=="POST"||!req.headers.get("content-type")?.startsWith("application/json"))return reply({},405);
 const body=await req.json().catch(()=>null);
 if(!body||! /^(parker|porter|blake|car|tote|trip|door)-[a-z0-9-]{1,55}$/.test(body.id))return reply({},400);
 const {id,checked,hidden,label}=body;
 if(label!==undefined&&(typeof label!=="string"||!label.trim()||label.length>120))return reply({},400);
 for(let attempt=0;attempt<6;attempt++){
  const prev=await read(),data=prev?.data||{};
  if(!data[id]&&Object.keys(data).length>=400)return reply({},413);
  const row=data[id]||={};
  if(typeof checked==="boolean")row.checked=checked;
  if(typeof hidden==="boolean")row.hidden=hidden;
  if(label)row.label=label.trim();
  const result=await store.setJSON(key,data,prev?{onlyIfMatch:prev.etag}:{onlyIfNew:true});
  if(result.modified)return reply(data);
 }
 return reply({},409);
};
