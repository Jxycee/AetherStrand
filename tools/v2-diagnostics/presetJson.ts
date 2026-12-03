// Keep editable guide fields readable without expanding the baked collision samples.
// This is the collision baker's compact JSON layout; parsing preserves every value.
export function stringifyAuthoringPreset(preset:Record<string,any>):string {
  if(!preset.realHead)return JSON.stringify(preset,null,2)+'\n';
  const {realHead,...editable}=preset;
  const block=JSON.stringify(realHead,null,2)
    .replace(/\{\n\s+"start": (\d+),\n\s+"values": \[([^]*?)\n\s+\]\n\s+\}/g,(_,s,v)=>JSON.stringify({start:Number(s),values:JSON.parse('['+v+']')}))
    .replace(/\{\n\s+"start": (\d+),\n\s+"count": (\d+)\n\s+\}/g,(_,s,c)=>JSON.stringify({start:Number(s),count:Number(c)}))
    .replace(/"(vertices|indices)": \[([^]*?)\n\s+\]/g,(_,key,values)=>{
      const a=JSON.parse('['+values+']'),rows=[];
      for(let i=0;i<a.length;i+=12)rows.push(a.slice(i,i+12).join(', '));
      return `"${key}": [\n      ${rows.join(',\n      ')}\n    ]`;
    });
  return JSON.stringify(editable,null,2).slice(0,-1).trimEnd()+',\n  "realHead": '+block.replace(/\n/g,'\n  ')+'\n}\n';
}
