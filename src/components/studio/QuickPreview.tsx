'use client';
import React, {useEffect,useRef,useState} from 'react';
import {composePrintSide,layerTransform,orderedLayers,zoneSide,StudioSide} from '@/lib/studio-preview';
import type {ArtworkItem,TextItem} from './utils/textureGenerator';
import type {GarmentType} from './garments/types';
type Transform = {posX?:number;posY?:number;scale?:number;rotation?:number};
export default function QuickPreview({garment,color,artworks,texts,side,setSide,selectedId,onSelect,onTransform}: {
  garment:GarmentType;color:string;artworks:ArtworkItem[];texts:TextItem[];side:StudioSide;setSide:(s:StudioSide)=>void;
  selectedId?:string|null;onSelect:(id:string)=>void;onTransform:(updates:Transform)=>void;
}) {
  const canvas=useRef<HTMLCanvasElement>(null),area=useRef<HTMLDivElement>(null);
  const drag=useRef<{kind:string;x:number;y:number;item:ArtworkItem|TextItem;cx:number;cy:number;angle:number}|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{let live=true;composePrintSide(side,artworks,texts,1024).then(result=>{if(live&&canvas.current){canvas.current.width=canvas.current.height=1024;canvas.current.getContext('2d')?.drawImage(result.canvas,0,0);setFailed(result.failed.length>0);}}).catch(()=>{if(live)setFailed(true);});return()=>{live=false;};},[side,artworks,texts]);
  const layers=orderedLayers(artworks,texts).filter(l=>l.item.visible!==false&&zoneSide(l.item.zone)===side);
  const selected=layers.find(l=>l.item.id===selectedId)?.item;
  const begin=(e:React.PointerEvent,kind:string,item:ArtworkItem|TextItem)=>{
    e.stopPropagation();onSelect(item.id);if(item.locked)return;
    const r=area.current!.getBoundingClientRect(),t=layerTransform(item.scale,item.posX,item.posY,item.rotation);
    const cx=r.x+t.x*r.width,cy=r.y+t.y*r.height;
    drag.current={kind,x:e.clientX,y:e.clientY,item:{...item},cx,cy,angle:Math.atan2(e.clientY-cy,e.clientX-cx)};
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move=(e:React.PointerEvent)=>{
    const d=drag.current;if(!d||!area.current)return;const r=area.current.getBoundingClientRect();
    if(d.kind==='move')onTransform({posX:Math.max(-1,Math.min(1,d.item.posX+(e.clientX-d.x)/r.width*2)),posY:Math.max(-1,Math.min(1,d.item.posY+(e.clientY-d.y)/r.height*2))});
    if(d.kind==='size'){const initial=Math.hypot(d.x-d.cx,d.y-d.cy)||1;onTransform({scale:Math.max(.05,Math.min(1,d.item.scale*Math.hypot(e.clientX-d.cx,e.clientY-d.cy)/initial))});}
    if(d.kind==='rotate')onTransform({rotation:Math.round((d.item.rotation+(Math.atan2(e.clientY-d.cy,e.clientX-d.cx)-d.angle)*180/Math.PI+360)%360)});
  };
  const shape=garment==='hoodies'?'M105 58 L65 78 L30 192 L69 207 L89 158 L88 292 L232 292 L231 158 L251 207 L290 192 L255 78 L215 58 Q210 12 160 12 Q110 12 105 58Z':garment==='caps'?'M45 191 Q52 73 160 68 Q263 73 271 191 L305 208 Q259 237 161 219 L45 207Z':'M112 45 L74 57 L28 110 L65 147 L91 123 L87 292 L233 292 L229 123 L255 147 L292 110 L246 57 L208 45 Q160 72 112 45Z';
  return <div className="rounded-2xl border border-slate-600 p-3 space-y-3 bg-[#0d1119]">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><strong>Edit on garment</strong><div className="flex gap-2">{(['front','back'] as const).filter(s=>garment!=='caps'||s==='front').map(s=><button key={s} type="button" aria-pressed={side===s} className={'capitalize rounded-lg px-3 py-2 '+(side===s?'bg-orange-700':'bg-slate-800')} onClick={()=>setSide(s)}>{s}</button>)}</div></div>
    <div className="relative mx-auto max-w-[480px] aspect-square">
      <svg viewBox="0 0 320 320" className="w-full h-full" role="img" aria-label={`${garment} ${side} placement illustration`}><path d={shape} fill={color} stroke="#84909c" strokeWidth="2" />{garment==='hoodies'&&side==='front'&&<path d="M117 216 L203 216 L213 257 L107 257Z" fill="none" stroke="#84909c" />}</svg>
      <div ref={area} className="absolute border border-dashed border-orange-400" style={{left:'36%',top:garment==='caps'?'38%':'26%',width:'28%',height:garment==='caps'?'20%':'29%'}} onPointerMove={move} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
        <canvas ref={canvas} className="w-full h-full pointer-events-none" aria-hidden="true" />
        {layers.map(({item,kind})=>{const t=layerTransform(item.scale,item.posX,item.posY,item.rotation);return <button key={item.id} type="button" aria-label={'Select '+(kind==='art'?(item as ArtworkItem).name||'image':(item as TextItem).text)} aria-pressed={selectedId===item.id} onFocus={()=>onSelect(item.id)} onClick={()=>onSelect(item.id)} onPointerDown={e=>begin(e,'move',item)} onKeyDown={e=>{if(item.locked)return;const n=e.shiftKey?.1:.02;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();onTransform({posX:Math.max(-1,Math.min(1,item.posX+(e.key==='ArrowLeft'?-n:e.key==='ArrowRight'?n:0))),posY:Math.max(-1,Math.min(1,item.posY+(e.key==='ArrowUp'?-n:e.key==='ArrowDown'?n:0)))});}}} className={'absolute touch-none '+(selectedId===item.id?'border-2 border-orange-400':'hover:border hover:border-orange-300')} style={{left:t.x*100+'%',top:t.y*100+'%',width:t.size*100+'%',height:t.size*(kind==='text'?.25:1)*100+'%',transform:`translate(-50%,-50%) rotate(${item.rotation}deg)`,cursor:item.locked?'default':'move'}} />;})}
        {selected&&!selected.locked&&(()=>{const t=layerTransform(selected.scale,selected.posX,selected.posY,selected.rotation);return <>{(['size','rotate'] as const).map(kind=><button key={kind} type="button" aria-label={kind==='size'?'Resize selected layer':'Rotate selected layer'} className="absolute z-10 w-8 h-8 rounded-full bg-orange-600 border-2 border-white text-white touch-none text-xs" style={{left:(t.x+t.size/2)*100+'%',top:(kind==='size'?t.y+t.size/2:t.y-t.size/2)*100+'%',transform:'translate(-50%,-50%)'}} onPointerDown={e=>begin(e,kind,selected)} onKeyDown={e=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();const n=e.key==='ArrowUp'?1:-1;onTransform(kind==='size'?{scale:Math.max(.05,Math.min(1,selected.scale+n*.05))}:{rotation:(selected.rotation+n*5+360)%360});}}}>{kind==='size'?'↔':'↻'}</button>)}</>;})()}
      </div>
    </div>
    <p className="text-xs text-slate-300">Select a layer to move it. Drag the orange handles to resize or rotate. Arrow keys move the selected layer. Designs stay within the outlined print area.</p>
    {failed&&<p role="status" className="text-xs text-amber-300">Some files cannot be previewed. The original is retained for review.</p>}
  </div>;
}
