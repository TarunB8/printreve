'use client';

import React, { useEffect, useRef, useState } from 'react';
import { eraseConnectedRegion, removeEdgeBackground } from '@/lib/artwork';

type Tool = 'crop' | 'erase' | 'magic';
export default function ArtworkEditor({ url, originalUrl, onClose, onApply, onUseOriginal }: {
  url: string; originalUrl?: string; onClose: () => void; onApply: (blob: Blob) => Promise<void>; onUseOriginal?: () => Promise<void>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const history = useRef<string[]>([]), future = useRef<string[]>([]);
  const stroke = useRef<{x:number;y:number} | null>(null);
  const [tool, setTool] = useState<Tool>('crop');
  const [brush, setBrush] = useState(5), [tolerance, setTolerance] = useState(25);
  const [crop, setCrop] = useState({left:0,top:0,right:0,bottom:0});
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  const load = (source:string) => new Promise<void>((resolve,reject) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = canvasRef.current;
      if (!c) {resolve(); return;}
      if (img.naturalWidth * img.naturalHeight > 24000000) {reject(new Error('This image is too large for browser editing. Use the original or select an image under 24 megapixels.')); return;}
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d')!.drawImage(img,0,0); setReady(true); resolve();
    };
    img.onerror = () => reject(new Error('This image cannot be edited in the browser. You can use the original file.'));
    img.src = source;
  });
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus(); setReady(false);
    load(url).catch(e=>setError(e.message));
    return () => previous?.focus();
  }, [url]);
  const checkpoint = () => {
    if (!canvasRef.current) return;
    history.current = [...history.current.slice(-9),canvasRef.current.toDataURL('image/png')];
    future.current=[]; setRevision(v=>v+1);
  };
  const restore = async (undo:boolean) => {
    const from = undo ? history.current : future.current, to = undo ? future.current : history.current;
    if (!from.length || !canvasRef.current) return;
    setBusy(true);
    try {to.push(canvasRef.current.toDataURL()); await load(from.pop()!); setCrop({left:0,top:0,right:0,bottom:0}); setRevision(v=>v+1);}
    catch(e) {setError(String(e));} finally {setBusy(false);}
  };
  const point = (e:React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width*e.currentTarget.width,y:(e.clientY-r.top)/r.height*e.currentTarget.height};
  };
  const erase = (from:{x:number;y:number}, to:{x:number;y:number}) => {
    const c=canvasRef.current!, ctx=c.getContext('2d')!;
    ctx.save(); ctx.globalCompositeOperation='destination-out'; ctx.lineWidth=Math.max(c.width,c.height)*brush/100;
    ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(from.x,from.y); ctx.lineTo(to.x+.01,to.y+.01); ctx.stroke(); ctx.restore();
  };
  const cropNow = () => {
    const c=canvasRef.current!;
    const x=Math.round(c.width*crop.left/100), y=Math.round(c.height*crop.top/100);
    const w=Math.max(1,Math.round(c.width*(100-crop.left-crop.right)/100)), h=Math.max(1,Math.round(c.height*(100-crop.top-crop.bottom)/100));
    const copy=document.createElement('canvas'); copy.width=w;copy.height=h;
    copy.getContext('2d')!.drawImage(c,x,y,w,h,0,0,w,h);checkpoint();c.width=w;c.height=h;c.getContext('2d')!.drawImage(copy,0,0);
    setCrop({left:0,top:0,right:0,bottom:0});
  };
  const pixels = (magic?:{x:number;y:number}) => {
    const c=canvasRef.current!,ctx=c.getContext('2d')!;checkpoint();const data=ctx.getImageData(0,0,c.width,c.height);
    if(magic) eraseConnectedRegion(data.data,c.width,c.height,magic.x,magic.y,tolerance);
    else removeEdgeBackground(data.data,c.width,c.height,tolerance);
    ctx.putImageData(data,0,0);
  };
  const apply = async (original=false) => {
    setBusy(true);setError('');
    try {
      if(original && onUseOriginal) await onUseOriginal();
      else {
        if(Object.values(crop).some(Boolean)) cropNow();
        const blob=await new Promise<Blob>((resolve,reject)=>canvasRef.current!.toBlob(b=>b?resolve(b):reject(new Error('Unable to export artwork.')),'image/png'));
        await onApply(blob);
      }
      onClose();
    } catch(e) {setError(e instanceof Error?e.message:'Unable to save artwork.');} finally {setBusy(false);}
  };
  const button='rounded-lg border border-slate-600 px-3 py-2 text-xs disabled:opacity-40';
  return <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-3" onKeyDown={e=>{
    if(e.key==='Escape'&&!busy) onClose();
    if(e.key==='Tab') {
      const nodes=dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),[tabindex="0"]');
      if(nodes?.length) {const first=nodes[0],last=nodes[nodes.length-1]; if(e.shiftKey && (document.activeElement===first || document.activeElement===dialog.current)){e.preventDefault();last.focus();}else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first.focus();}}
    }
  }}>
    <div ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="art-editor-title" className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-2xl border border-slate-600 bg-[#151924] text-white p-4 sm:p-6 space-y-4">
      <h2 id="art-editor-title" className="text-lg font-bold">Prepare your artwork</h2>
      <p className="text-xs text-slate-300">Keep the full image or crop and clean it here. Your original stays available. Apply edits, then position the design on your garment.</p>
      <fieldset disabled={busy || !ready} className="space-y-3">
        <div className="flex flex-wrap gap-2">{(['crop','erase','magic'] as const).map(t=><button key={t} type="button" aria-pressed={tool===t} className={button+(tool===t?' bg-orange-700':'')} onClick={()=>setTool(t)}>{t==='crop'?'Crop':t==='erase'?'Brush eraser':'Magic eraser'}</button>)}
          <button type="button" className={button} onClick={()=>{try{pixels();}catch{setError('Background removal is unavailable for this image.');}}}>Remove background</button>
        </div>
        <p className="text-xs text-slate-300">{tool==='crop'?'Drag a rectangle on the image or adjust each edge below.':tool==='erase'?'Brush over the areas you want to erase. Undo restores the last stroke.':'Tap a colour region to erase connected pixels. Adjust tolerance for similar colours.'}</p>
        <div className="flex justify-center rounded-xl p-2 bg-slate-500/20">
          <div className="relative max-w-full overflow-hidden" style={{lineHeight:0}}>
            <canvas ref={canvasRef} aria-label="Artwork editing canvas" className="max-w-full max-h-[40dvh] w-auto h-auto touch-none cursor-crosshair" style={{backgroundImage:'repeating-conic-gradient(#59616f 0% 25%, #343b47 0% 50%)',backgroundSize:'16px 16px'}}
              onPointerDown={e=>{if(busy||!ready)return;e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);stroke.current=p;if(tool==='erase'){checkpoint();erase(p,p);}if(tool==='magic'){pixels(p);stroke.current=null;}}}
              onPointerMove={e=>{if(!stroke.current||busy)return;const p=point(e);if(tool==='erase'){erase(stroke.current,p);stroke.current=p;}if(tool==='crop'){const c=e.currentTarget;const clamp=(v:number)=>Math.max(0,Math.min(100,v));setCrop({left:clamp(Math.min(stroke.current.x,p.x)/c.width*100),right:clamp(100-Math.max(stroke.current.x,p.x)/c.width*100),top:clamp(Math.min(stroke.current.y,p.y)/c.height*100),bottom:clamp(100-Math.max(stroke.current.y,p.y)/c.height*100)});}}}
              onPointerUp={()=>{stroke.current=null;}} onPointerCancel={()=>{stroke.current=null;}} />
            {tool==='crop'&&Object.values(crop).some(Boolean)&&<div className="absolute border-2 border-orange-400 pointer-events-none" style={{left:crop.left+'%',right:crop.right+'%',top:crop.top+'%',bottom:crop.bottom+'%',boxShadow:'0 0 0 999px #0006',clipPath:'inset(-100% -100%)'}} />}
          </div>
        </div>
        {tool==='crop'?<><div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{(['left','right','top','bottom'] as const).map(edge=><label key={edge} className="text-xs capitalize">{edge} edge %<input aria-label={edge+' crop percent'} type="number" min="0" max="95" step="1" value={Math.round(crop[edge])} onChange={e=>{const opposite=edge==='left'?'right':edge==='right'?'left':edge==='top'?'bottom':'top';setCrop({...crop,[edge]:Math.max(0,Math.min(99-crop[opposite],+e.target.value))});}} className="block w-full rounded border border-slate-600 bg-slate-900 p-2 mt-1" /></label>)}</div><button className={button} type="button" onClick={cropNow}>Apply crop</button> <button className={button} type="button" onClick={()=>setCrop({left:0,right:0,top:0,bottom:0})}>Clear crop selection</button></>:<label className="block text-xs">{tool==='erase'?'Brush size':'Colour tolerance'}<input className="w-full" type="range" min="1" max={tool==='erase'?25:120} value={tool==='erase'?brush:tolerance} onChange={e=>tool==='erase'?setBrush(+e.target.value):setTolerance(+e.target.value)} /></label>}
        {tool==='crop'&&<label className="block text-xs">Background colour tolerance<input type="range" min="0" max="120" value={tolerance} onChange={e=>setTolerance(+e.target.value)} className="w-full" /></label>}
        <div className="flex flex-wrap gap-2" data-revision={revision}><button className={button} type="button" disabled={!history.current.length} onClick={()=>restore(true)}>Undo edit</button><button className={button} type="button" disabled={!future.current.length} onClick={()=>restore(false)}>Redo edit</button><button className={button} type="button" onClick={async()=>{setBusy(true);try{checkpoint();await load(originalUrl||url);setCrop({left:0,right:0,top:0,bottom:0});}catch(e){setError(String(e));}finally{setBusy(false);}}}>Restore original</button></div>
      </fieldset>
      {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2"><button type="button" disabled={busy} className={button} onClick={onClose}>Cancel</button>{onUseOriginal&&<button type="button" disabled={busy} className={button} onClick={()=>apply(true)}>Use original image</button>}<button type="button" disabled={busy||!ready} className={button+' bg-orange-700'} onClick={()=>apply()}>{busy?'Saving…':'Use edited image'}</button></div>
    </div>
  </div>;
}
