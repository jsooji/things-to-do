import { createHash } from 'node:crypto';

export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  if(!['GET','POST','PUT'].includes(req.method))return res.status(405).end();
  const code=(req.headers.authorization || '').replace(/^Bearer /,'');
  if(!/^[0-9A-F]{48}$/.test(code))return res.status(401).end();
  const url=process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url || !secret)return res.status(503).end();
  const hash=createHash('sha256').update(code).digest('hex');
  const writing=req.method!=='GET';
  const creating=req.method==='POST';
  const body=req.body || {};
  if(writing && (!Array.isArray(body.categories) || body.categories.some(g=>
    !g || typeof g.id!=='string' || typeof g.name!=='string' || typeof g.emoji!=='string' ||
    !Array.isArray(g.items) || g.items.some(i=>!i || typeof i.id!=='string' ||
    typeof i.text!=='string' || typeof i.date!=='string' || typeof i.done!=='boolean'))))return res.status(400).end();
  if(req.method==='PUT' && !Number.isSafeInteger(body.revision))return res.status(400).end();
  const endpoint=new URL('/rest/v1/todo_lists',url);
  endpoint.searchParams.set('select','revision,categories');
  if(!creating)endpoint.searchParams.set('code_hash','eq.'+hash);
  if(req.method==='PUT')endpoint.searchParams.set('revision','eq.'+body.revision);
  try{
    const response=await fetch(endpoint,{method:req.method==='PUT'?'PATCH':req.method,
      headers:{apikey:secret,Authorization:'Bearer '+secret,'Content-Type':'application/json',Prefer:'return=representation'},
      body:writing?JSON.stringify(creating?{code_hash:hash,categories:body.categories}:
        {revision:body.revision+1,categories:body.categories}):undefined});
    if(!response.ok)return res.status(response.status===409?409:503).end();
    const [row]=await response.json();
    if(!row)return res.status(writing?409:404).end();
    return res.json(row);
  }catch{return res.status(503).end()}
}
