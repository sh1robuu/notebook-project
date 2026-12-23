import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {zipSync,unzipSync} from 'fflate';
import {encodeArchive,decodeArchive} from '../../src/modules/workspace/archive-core.ts';
import {makeLesson,blankDrawing} from '../../src/modules/workspace/model.ts';

function centralEntries(bytes:Uint8Array){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), result:{at:number;local:number;name:string}[]=[];
  for(let at=0;at+46<=bytes.length;at++)if(view.getUint32(at,true)===0x02014b50){
    const length=view.getUint16(at+28,true);
    result.push({at,local:view.getUint32(at+42,true),name:new TextDecoder().decode(bytes.subarray(at+46,at+46+length))});
    at+=45+length+view.getUint16(at+30,true)+view.getUint16(at+32,true);
  }
  return result;
}
const lesson=()=>makeLesson(blankDrawing(),'Bài giảng kiểm tra');

test('teachboard verifies ZIP CRC independently from the valid manifest hashes',async()=>{
  const bytes=await encodeArchive(lesson());
  const first=centralEntries(bytes)[0];
  const view=new DataView(bytes.buffer);
  view.setUint32(first.at+16,0x12345678,true);
  view.setUint32(first.local+14,0x12345678,true);
  await assert.rejects(decodeArchive(bytes),/Tệp bài giảng có mã kiểm tra hoặc kích thước không khớp với thư mục ZIP\./);
});

test('teachboard rejects mismatching local and central ZIP filenames before parsing payloads',async()=>{
  const bytes=await encodeArchive(lesson());
  const payload=centralEntries(bytes).find(entry=>entry.name==='lesson.json')!;
  bytes[payload.local+30]='x'.charCodeAt(0);
  await assert.rejects(decodeArchive(bytes),/zip|header|entry/i);
});

test('manifest keys must name actual ZIP members even for inherited object keys',async()=>{
  const files=unzipSync(await encodeArchive(lesson()));
  const manifest=JSON.parse(new TextDecoder().decode(files['manifest.json']));
  manifest.files={toString:{bytes:0,sha256:createHash('sha256').update('').digest('hex')}};
  files['manifest.json']=new TextEncoder().encode(JSON.stringify(manifest));
  await assert.rejects(decodeArchive(zipSync(files)),/Độ dài dữ liệu hoặc mã SHA-256 không khớp\./);
});

test('portable serialization excludes unrelated device and session configuration',async()=>{
  const input={...lesson(),sessionCredentials:{token:'synthetic-private-token'},devicePreferences:{theme:'private'}};
  const archive=unzipSync(await encodeArchive(input));
  const payload=new TextDecoder().decode(archive['lesson.json']);
  assert.equal(payload.includes('synthetic-private-token'),false);
  assert.equal(payload.includes('devicePreferences'),false);
  const manifest=JSON.parse(new TextDecoder().decode(archive['manifest.json']));
  assert.equal(manifest.application,'Noteboard');
  assert.equal(manifest.applicationVersion,'0.1.0');
  assert.equal(manifest.sourceLessonId,input.id);
  assert.equal(manifest.sdkVersion,input.sdkVersion);
});

test('archive retains formats 1–4 when optional release metadata is absent',async()=>{
  const source=lesson();
  const files=unzipSync(await encodeArchive(source));
  const current=JSON.parse(new TextDecoder().decode(files['lesson.json']));
  for(const [archiveVersion,lessonVersion] of [[1,2],[2,4],[3,5],[4,6]]){
    const metadata={...current,version:lessonVersion};
    if(lessonVersion===2){delete metadata.scratchpad;delete metadata.view;delete metadata.pdfSources;}
    const payload=new TextEncoder().encode(JSON.stringify(metadata));
    const manifest=new TextEncoder().encode(JSON.stringify({format:'teachboard',version:archiveVersion,files:{'lesson.json':{bytes:payload.length,sha256:createHash('sha256').update(payload).digest('hex')}}}));
    const restored=await decodeArchive(zipSync({'lesson.json':payload,'manifest.json':manifest}));
    assert.equal(restored.id,source.id);
    assert.equal(restored.version,lessonVersion===6?6:5);
    assert.deepEqual(restored.document,source.document);
    assert.deepEqual(restored.scratchpad,source.scratchpad);
  }
});

test('source metadata cannot carry unrelated application credentials into portable files',async()=>{
  const {documentSource}=await import('../../src/modules/documents/sources.ts');
  const source=await documentSource(new TextEncoder().encode('Source text'),'note.txt','text/plain');
  const input=lesson();
  input.wordSources={[source.id]:{...source,sessionToken:'synthetic-source-token'}};
  const files=unzipSync(await encodeArchive(input));
  assert.equal(new TextDecoder().decode(files['lesson.json']).includes('synthetic-source-token'),false);
});

test('archive entry count budget is checked before payload hydration',async()=>{
  const files:Record<string,Uint8Array>={'manifest.json':new TextEncoder().encode('{}'),'lesson.json':new TextEncoder().encode('{}')};
  for(let i=0;i<2048;i++)files[`word/${i.toString(16).padStart(64,'0')}.bin`]=new Uint8Array();
  await assert.rejects(decodeArchive(zipSync(files)),error=>error.code==='limit');
});

test('bounded ZIP output accepts a genuinely high compression ratio and rejects understated expansion',async()=>{
  const {readBoundedZip}=await import('../../src/modules/media/bounded-zip.ts');
  const raw=new Uint8Array(5_000_000);
  const packed=zipSync({'zeros.bin':raw},{level:9});
  const limits={label:'Fixture',maxPackageBytes:6_000_000,maxExpandedBytes:6_000_000,maxEntries:2,maxPartBytes:6_000_000,maxCompressionRatio:1100};
  assert.deepEqual(readBoundedZip(packed,limits).files.get('zeros.bin'),raw);
  const entry=centralEntries(packed)[0];
  const view=new DataView(packed.buffer);
  const exaggerated=view.getUint32(entry.at+20,true)*1100+1;
  view.setUint32(entry.at+24,exaggerated,true);view.setUint32(entry.local+22,exaggerated,true);
  assert.throws(()=>readBoundedZip(packed,limits),error=>error.code==='limit');
  view.setUint32(entry.at+24,10,true);view.setUint32(entry.local+22,10,true);
  assert.throws(()=>readBoundedZip(packed,limits),/Fixture có mã kiểm tra hoặc kích thước không khớp với thư mục ZIP\./);
});

test('stored source entries retain their own byte buffers',async()=>{
  const {readBoundedZip}=await import('../../src/modules/media/bounded-zip.ts');
  const content=new Uint8Array([1,2,3,4]);
  const packed=zipSync({'source.bin':content,'unused.bin':new Uint8Array(8192)},{level:0});
  const limits={label:'Fixture',maxPackageBytes:10_000,maxExpandedBytes:10_000,maxEntries:2,maxPartBytes:10_000};
  const restored=readBoundedZip(Buffer.from(packed),limits).files.get('source.bin')!;
  assert.deepEqual(restored,content);
  assert.equal(restored.buffer.byteLength,content.byteLength);
});

test('staged inspection returns validated source identity and rejects contradictory compatibility metadata',async()=>{
  const {inspectArchive}=await import('../../src/modules/workspace/archive-core.ts');
  const source=lesson();
  const bytes=await encodeArchive(source);
  const inspected=await inspectArchive(bytes);
  assert.equal(inspected.info.sourceLessonId,source.id);assert.equal(inspected.info.mainPages,1);
  assert.equal(inspected.info.scratchpadObjects,0);assert.equal(inspected.info.applicationVersion,'0.1.0');
  const files=unzipSync(bytes);const manifest=JSON.parse(new TextDecoder().decode(files['manifest.json']));manifest.sourceLessonId='another-lesson';files['manifest.json']=new TextEncoder().encode(JSON.stringify(manifest));
  await assert.rejects(decodeArchive(zipSync(files)),/Thông tin tương thích không khớp với bài giảng\./);
});
