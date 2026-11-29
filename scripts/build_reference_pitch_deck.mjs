import fs from 'node:fs/promises';
import path from 'node:path';
import { Presentation, PresentationFile } from '@oai/artifact-tool';

const root = '/Users/sahin/Documents/ChatGPT/UNIQLO';
const source = '/var/folders/5l/thth1q9n7pq0396w5mkdbt700000gn/T';
const names = [
  'beb31836-aba5-4b4f-b4f7-d3e2778853ad',
  '304669fe-96c7-4dfe-aab6-22f353aff948',
  'c0f2c59d-9e20-46a6-a7d8-7b1d1bc8be1b',
  'f11f6f57-16ae-42aa-a7da-dcbe9af602eb',
  'e5f6e4a1-d1ab-4302-93f4-138187cc1874',
  'b355397b-c87c-4582-a04a-a065270874c5',
  'e7da24f9-c01c-4470-993d-81c4b3c82688',
  '64b0e47e-814e-4acd-ba40-e79f05fde848',
  '4cf1e267-ef11-46ff-a06e-fa1073bbe152',
  '88569f3e-df33-4d7c-a93f-8805f858edfb',
];
const deck = Presentation.create({slideSize:{width:1469,height:829}});
for (const [index,name] of names.entries()) {
  const file=path.join(source,`codex-clipboard-${name}.png`);
  const b=await fs.readFile(file);
  const slide=deck.slides.add();
  slide.background.fill='#FFFFFF';
  slide.images.add({blob:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),contentType:'image/png',alt:`UQUAL reference slide ${index+1}`,fit:'contain',position:{left:0,top:0,width:1469,height:829}});
  slide.speakerNotes.text='This slide reproduces the supplied reference image exactly. Text and charts are embedded in the image; edit the source artwork to change them. Confirm any draft figures or placeholders before presenting.';
}
const dest=path.join(root,'pitch','output','UQUAL_Reference_Matched_Deck.pptx');
await fs.mkdir(path.dirname(dest),{recursive:true});
const pptx=await PresentationFile.exportPptx(deck);
await pptx.save(dest);
console.log(dest);
