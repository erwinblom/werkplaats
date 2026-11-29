'use strict';
// Onderwerpenradar — rekenkern zonder schermcode.
// Leest antwoorden van Open Bronnen, vergelijkt peilingen en controleert radarbestanden.
// Externe brongegevens worden alleen als platte tekst behandeld, nooit als HTML of instructie.
(function(root){
 const FORMAT='werkplaats-onderwerpenradar',VERSION=1;
 const ENDPOINT='https://openbronnen.fastmovingtargets.nl/mcp';
 const TOOL='openbesluitvorming_zoek',MAX=25;
 const LIMITS={topics:500,name:120,term:200,id:500,title:400,summary:800,organization:160,date:80,kind:80,note:600,source:120,items:MAX};

 class RadarError extends Error{constructor(message){super(message);this.name='RadarError';}}

 // Verwijder stuurtekens en kort lange tekst in. Altijd een string terug.
 function text(value,max){
  if(typeof value!=='string')return '';
  const clean=value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g,'').replace(/\s+/g,' ').trim();
  return clean.length>max?clean.slice(0,max-1).trimEnd()+'…':clean;
 }
 // Alleen http(s)-links zonder inloggegevens; teruggegeven als genormaliseerde href.
 function safeUrl(value){
  if(typeof value!=='string'||!value.trim()||value.length>4000)return '';
  let url;try{url=new URL(value.trim());}catch{return '';}
  if(url.protocol!=='https:'&&url.protocol!=='http:')return '';
  if(url.username||url.password)return '';
  return url.href;
 }
 function validId(value){return typeof value==='string'&&value.trim()!==''&&value.length<=LIMITS.id?value.trim():null;}

 function sanitizeItem(raw){
  const r=raw&&typeof raw==='object'?raw:{};
  return {
   id:validId(r.entityId??r.id),
   title:text(r.title,LIMITS.title)||'Zonder titel',
   organization:text(r.organization,LIMITS.organization),
   date:text(r.date,LIMITS.date),
   kind:text(r.soort??r.kind,LIMITS.kind),
   summary:text(r.summary,LIMITS.summary),
   url:safeUrl(r.downloadUrl??r.url)
  };
 }
 function sanitizeMeta(raw){
  const m=raw&&typeof raw==='object'?raw:{};
  const total=Number.isSafeInteger(m.aantal??m.total)&&(m.aantal??m.total)>=0?(m.aantal??m.total):null;
  return {source:text(m.bron??m.source,LIMITS.source)||'OpenBesluitvorming',sourceUrl:safeUrl(m.url??m.sourceUrl),fetchedAt:text(m.opgehaald_op??m.fetchedAt,40),total,indicative:(m.indicatief??m.indicative)===true,more:(m.meer??m.more)===true,note:text(m.opmerking??m.note,LIMITS.note)};
 }

 function request(term,id=1){
  return {jsonrpc:'2.0',id,method:'tools/call',params:{name:TOOL,arguments:{zoekterm:term,max:MAX}}};
 }

 // Haal het JSON-RPC-bericht uit een gewoon JSON-antwoord of een event-stream.
 function rpcMessage(body){
  const trimmed=String(body??'').trim();
  if(!trimmed)throw new RadarError('De bron gaf een leeg antwoord.');
  if(/^(event|data|id|:)/.test(trimmed)){
   const data=trimmed.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trim()).filter(Boolean);
   if(!data.length)throw new RadarError('De bron gaf een onleesbaar antwoord.');
   try{return JSON.parse(data[data.length-1]);}catch{throw new RadarError('De bron gaf een onleesbaar antwoord.');}
  }
  try{return JSON.parse(trimmed);}catch{throw new RadarError('De bron gaf een onleesbaar antwoord (geen geldige JSON).');}
 }

 // Zet een HTTP-antwoord om in {items, meta}. Gooit RadarError bij elke mislukking:
 // een fout wordt nooit als lege lijst behandeld.
 function parseResponse(status,body){
  if(!(status>=200&&status<300))throw new RadarError('De bron antwoordde met foutcode '+status+'.');
  const message=rpcMessage(body);
  if(!message||typeof message!=='object')throw new RadarError('De bron gaf een onleesbaar antwoord.');
  if(message.error)throw new RadarError('De bron meldde een fout: '+(text(message.error.message,200)||'onbekende fout')+'.');
  const result=message.result;
  if(!result||typeof result!=='object')throw new RadarError('Het antwoord van de bron bevat geen resultaat.');
  const blocks=Array.isArray(result.content)?result.content.filter(block=>block&&block.type==='text'&&typeof block.text==='string'):[];
  if(result.isError===true)throw new RadarError('De bron kon niet zoeken: '+(text(blocks[0]?.text,200)||'onbekende fout')+'.');
  if(!blocks.length)throw new RadarError('Het antwoord van de bron bevat geen gegevens.');
  let payload;try{payload=JSON.parse(blocks[0].text);}catch{throw new RadarError('De gegevens van de bron zijn geen geldige JSON.');}
  if(!payload||typeof payload!=='object'||!Array.isArray(payload.data))throw new RadarError('De gegevens van de bron missen de resultatenlijst.');
  const seen=new Set(),items=[];
  for(const raw of payload.data.slice(0,LIMITS.items)){
   const item=sanitizeItem(raw);
   if(item.id&&seen.has(item.id))continue; // dubbele vermelding in hetzelfde antwoord overslaan
   if(item.id)seen.add(item.id);
   items.push(item);
  }
  return {items,meta:sanitizeMeta(payload)};
 }

 // Maak een nieuwe peiling. Alleen ID's uit de vorige geslaagde peiling van hetzelfde
 // onderwerp en dezelfde zoekterm tellen; anders is dit een eerste zoekopdracht.
 function makeCheck(previous,term,items,meta,at){
  const comparable=!!previous&&previous.term===term&&Array.isArray(previous.ids);
  const before=new Set(comparable?previous.ids:[]);
  const ids=items.map(item=>item.id).filter(Boolean);
  const newIds=comparable?ids.filter(id=>!before.has(id)):[];
  return {term,at,first:!comparable,previousAt:comparable?previous.at:null,ids,newIds,items,meta};
 }

 function emptyState(){return {format:FORMAT,version:VERSION,topics:[]};}

 function validDateText(value){return typeof value==='string'&&value.length<=40&&!Number.isNaN(Date.parse(value));}
 function normalizeTerm(value){return text(value,LIMITS.term);}

 // Controleer een radarbestand of werkkopie en geef een schone kopie terug.
 function validateState(raw){
  const fail=reason=>{throw new RadarError('Dit is geen bruikbaar radarbestand: '+reason+'.');};
  if(!raw||typeof raw!=='object')fail('geen gegevens');
  if(raw.format!==FORMAT)fail('onbekend formaat');
  if(raw.version!==VERSION)fail('onbekende versie');
  if(!Array.isArray(raw.topics))fail('onderwerpen ontbreken');
  if(raw.topics.length>LIMITS.topics)fail('te veel onderwerpen');
  const ids=new Set();
  const topics=raw.topics.map((t,index)=>{
   if(!t||typeof t!=='object')fail('onderwerp '+(index+1)+' is leeg');
   const id=validId(t.id);if(!id||id.length>100||ids.has(id))fail('onderwerp '+(index+1)+' heeft een ongeldige of dubbele code');ids.add(id);
   const name=text(t.name,LIMITS.name),term=normalizeTerm(t.term);
   if(!name||!term)fail('onderwerp '+(index+1)+' mist naam of zoekterm');
   const created=validDateText(t.created)?t.created:new Date(0).toISOString();
   let check=null;
   if(t.check!=null){
    const c=t.check;
    if(typeof c!=='object'||normalizeTerm(c.term)!==term||!validDateText(c.at)||!Array.isArray(c.ids)||!Array.isArray(c.items)||c.items.length>LIMITS.items)fail('de peiling bij “'+name+'” klopt niet');
    const checkIds=[...new Set(c.ids.map(validId).filter(Boolean))].slice(0,LIMITS.items);
    const idSet=new Set(checkIds);
    const newIds=Array.isArray(c.newIds)?[...new Set(c.newIds.map(validId).filter(id=>id&&idSet.has(id)))]:[];
    const items=c.items.map(item=>sanitizeItem({...item,entityId:item&&item.id}));
    check={term,at:c.at,first:c.first===true,previousAt:validDateText(c.previousAt)?c.previousAt:null,ids:checkIds,newIds:c.first===true?[]:newIds,items,meta:sanitizeMeta(c.meta)};
   }
   return {id,name,term,created,check};
  });
  return {format:FORMAT,version:VERSION,topics};
 }

 root.RadarKern={FORMAT,VERSION,ENDPOINT,TOOL,MAX,LIMITS,RadarError,text,safeUrl,sanitizeItem,request,parseResponse,makeCheck,emptyState,validateState,normalizeTerm};
 if(typeof module!=='undefined')module.exports=root.RadarKern;
})(typeof window!=='undefined'?window:globalThis);
