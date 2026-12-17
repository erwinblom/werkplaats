const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../app/samenwerken.js'),'utf8');
const start=source.indexOf(' async function document(name,content)'),end=source.indexOf('\n return {',start);
assert(start>=0&&end>start,'documentoverdracht gevonden');
const session={documents:[{name:'bron.md',path:'Schrijven/bron.md',content:'bestaande tekst'}]};
const context={BewaarAlles:{updateTool:async(_tool,fn)=>fn({},session)}};
vm.createContext(context);vm.runInContext(source.slice(start,end)+'\nthis.maakDocument=document;',context);
(async()=>{
 const name=await context.maakDocument('bron.md','# Nieuwe bron');
 assert.equal(name,'bron (2).md');
 const created=session.documents[1];
 assert.equal(created.path,'converter/bron (2).md');
 assert.equal(created.content,'# Nieuwe bron');
 assert.equal(created.explicit,true,'nieuwe overdracht blijft zelfstandig bij gelijknamig bestand');
 assert.equal(session.activeDocument,created.path);
 assert.equal(session.documents[0].content,'bestaande tekst');
 console.log('PASS overdracht bewaart bestaand document en markeert nieuw document als zelfstandig');
})().catch(error=>{console.error(error);process.exitCode=1;});
