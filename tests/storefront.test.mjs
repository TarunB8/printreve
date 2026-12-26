import test from 'node:test';
import assert from 'node:assert/strict';
import { validateArtworkFile, validateArtworkBytes, MAX_ARTWORK_BYTES, cropPixels, removeEdgeBackground, eraseConnectedRegion } from '../src/lib/artwork.ts';
import { calculateCatalogLine, calculateShipping, placementFromZones } from '../src/lib/pricing.ts';
import { validateSizeRows } from '../src/lib/size-validation.ts';
import { layerTransform, orderedLayers, zoneSide, composePrintSide } from '../src/lib/studio-preview.ts';
import { respondToProof } from '../src/lib/proof-state.ts';
import { quoteMetadata } from '../src/lib/quote-metadata.ts';
import { cartEditHref } from '../src/lib/cart-edit.ts';

const tiers = [{id:'t', product_id:'p', min_quantity:10, max_quantity:null, unit_price:300, is_active:true}];
const product = {id:'p', name:'Tee', min_order_quantity:2, inventory_tracking_enabled:true, sizes:['M','L'], colors:[{name:'Black'},{name:'White'}]};
const variants = [
  {product_id:'p', size:'M', color_name:'Black', stock_quantity:8, price_adjustment:0, is_active:true},
  {product_id:'p', size:'L', color_name:'White', stock_quantity:4, price_adjustment:20, is_active:true},
];
const item = {id:'a', type:'bulk_batch', productId:'p', quantity:10, selectedColor:'2 Mixed Colorways', selectedSize:'Mixed',
  bulkMatrixDetails:{rows:[{id:'1', color:'Black',size:'M',quantity:6},{id:'2',color:'White',size:'L',quantity:4}], totalUnits:10}};

test('artwork validation checks size, extension, MIME and signature', () => {
  assert.equal(validateArtworkFile({name:'logo.png', type:'image/png', size:8}), null);
  assert.ok(validateArtworkFile({name:'logo.png', type:'application/pdf', size:8}));
  assert.ok(validateArtworkFile({name:'logo.png', type:'image/png', size:MAX_ARTWORK_BYTES+1}));
  assert.ok(validateArtworkFile({name:'logo.png', type:'image/png', size:0}));
  assert.equal(validateArtworkBytes('logo.png', Uint8Array.of(137,80,78,71,13,10,26,10)), true);
  assert.equal(validateArtworkBytes('logo.png', Uint8Array.of(1,2,3)), false);
  assert.equal(validateArtworkBytes('logo.svg', new TextEncoder().encode('<svg onload="alert(1)"></svg>')), false);
});

test('crop bounds and edge removal retain enclosed artwork', () => {
  assert.deepEqual(cropPixels(100,80,0.1), {x:10,y:8,width:80,height:64});
  const pixels = new Uint8ClampedArray(5*5*4).fill(255);
  for (const [x,y] of [[1,1],[2,1],[3,1],[1,2],[3,2],[1,3],[2,3],[3,3]]) {
    const i = (y*5+x)*4; pixels[i]=pixels[i+1]=pixels[i+2]=0;
  }
  removeEdgeBackground(pixels,5,5,10);
  assert.equal(pixels[3],0);
  assert.equal(pixels[(2*5+2)*4+3],255);
});

test('mixed quantities validate stock, minimum and weighted adjustment', () => {
  assert.equal(validateSizeRows(item,product,variants),8);
  assert.throws(() => validateSizeRows({...item,quantity:1},product,variants), /at least/);
  assert.throws(() => validateSizeRows({...item,quantity:11},product,variants), /match/);
  assert.throws(() => validateSizeRows(item,product,[variants[0],{...variants[1],stock_quantity:3}]), /Only 3/);
  assert.throws(() => validateSizeRows({...item,type:'standard'},product,variants), /colour/);
});

test('tier, print fees, next tier and shipping use shared calculations', () => {
  const before = calculateCatalogLine(400,tiers,8,'front',0);
  assert.equal(before.nextTier.min_quantity,10);
  assert.equal(before.unitsToNextTier,2);
  const after = calculateCatalogLine(400,tiers,10,'front_back',8,'embroidery');
  assert.equal(after.unitPrice,458);
  assert.equal(after.subtotal,4580);
  assert.equal(calculateShipping(998),99);
  assert.equal(calculateShipping(999),0);
  assert.equal(placementFromZones(['front_chest','upper_back']),'front_back');
});

test('preview transforms and layer ordering are stable through a saved state round trip', () => {
  const state = {artworks:[{id:'a',zone:'front_chest',layerOrder:2,scale:0.5,posX:0.2,rotation:30}],
    textItems:[{id:'t',zone:'upper_back',layerOrder:1,text:'Team'}]};
  const restored = JSON.parse(JSON.stringify(state));
  assert.deepEqual(orderedLayers(restored.artworks,restored.textItems).map(l => l.item.id),['t','a']);
  assert.equal(zoneSide(restored.textItems[0].zone),'back');
  const t = layerTransform(0.5,0.2,0,30);
  assert.equal(t.x,0.6);
  assert.ok(Math.abs(t.angle-Math.PI/6)<1e-9);
  assert.equal(layerTransform(0.5,100,100,0).x,0.75);
});

test('proof responses require the current version and revision notes', () => {
  const proof = {url:'/uploads/artworks/proof.png',version:2,status:'AWAITING_CUSTOMER'};
  assert.equal(respondToProof(proof,'approve',1,'','now').status,409);
  assert.equal(respondToProof(proof,'request_revision',2,' ','now').status,400);
  assert.equal(respondToProof(proof,'request_revision',2,' Move logo ','now').proof.notes,'Move logo');
  const approved = respondToProof(proof,'approve',2,'','now').proof;
  assert.equal(approved.status,'APPROVED');
  assert.equal(respondToProof(approved,'approve',2,'','later').status,409);
});

test('preview waits for slow images, preserves layer order and reports failed files', async () => {
  const originalDocument = globalThis.document, originalImage = globalThis.Image;
  const draws = [];
  const ctx = { save(){}, restore(){}, beginPath(){}, rect(){}, clip(){}, translate(){}, rotate(){},
    measureText(){return {width:20};}, fillText(text){draws.push(text);}, drawImage(img){draws.push(img.src);} };
  globalThis.document = {createElement(){return {getContext(){return ctx;}};}};
  globalThis.Image = class {
    naturalWidth = 100; naturalHeight = 50;
    set src(value) { this._src = value; setTimeout(() => value === 'missing-test' ? this.onerror() : this.onload(), 8); }
    get src() {return this._src;}
  };
  try {
    const result = await composePrintSide('front', [
      {id:'a',url:'slow-test',name:'Slow',zone:'front_chest',scale:.5,layerOrder:1},
      {id:'b',url:'missing-test',name:'Missing',zone:'front_chest',scale:.5,layerOrder:3},
    ], [{id:'t',text:'Team',zone:'front_chest',scale:.5,layerOrder:2,color:'#fff'}]);
    assert.deepEqual(draws,['slow-test','Team']);
    assert.deepEqual(result.failed,['Missing']);
  } finally { globalThis.document = originalDocument; globalThis.Image = originalImage; }
});

test('cart edit and quote metadata preserve the selected specification', () => {
  assert.equal(cartEditHref(item),'/bulk-orders?cartItem=a');
  const design = {artworks:[{id:'a'}],textItems:[{id:'t'}]};
  const metadata = quoteMetadata({productId:'p',sizeRows:item.bulkMatrixDetails.rows,designConfig:design,estimatedPrice:0,userId:'untrusted'},'verified');
  assert.deepEqual(JSON.parse(JSON.stringify(metadata)).sizeRows,item.bulkMatrixDetails.rows);
  assert.deepEqual(metadata.designConfig,design);
  assert.equal(metadata.userId,'verified');
  assert.equal(metadata.estimatedPrice,0);
});


test('magic eraser removes only the connected selected colour and respects transparent boundaries', () => {
  const pixels = new Uint8ClampedArray([
    255,255,255,255, 0,0,0,255, 255,255,255,255,
    250,250,250,255, 0,0,0,255, 255,255,255,255,
  ]);
  eraseConnectedRegion(pixels,3,2,0,0,10);
  assert.equal(pixels[3],0);
  assert.equal(pixels[15],0);
  assert.equal(pixels[7],255);
  assert.equal(pixels[11],255);
  const unchanged = pixels.slice();
  eraseConnectedRegion(pixels,3,2,-1,0,20);
  assert.deepEqual(pixels,unchanged);
  eraseConnectedRegion(pixels,3,2,0,0,255);
  assert.deepEqual(pixels,unchanged);
});
