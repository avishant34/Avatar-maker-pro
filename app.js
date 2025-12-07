// app.js — Enhanced client-side Avatar Maker PRO
const fileInput = document.getElementById('fileInput');
const styleSelect = document.getElementById('styleSelect');
const bgSelect = document.getElementById('bgSelect');
const sizeSelect = document.getElementById('sizeSelect');
const upscaleSelect = document.getElementById('upscaleSelect');
const applyBtn = document.getElementById('applyBtn');
const downloadPng = document.getElementById('downloadPng');
const downloadWebp = document.getElementById('downloadWebp');
const previewCanvas = document.getElementById('previewCanvas');
const ctx = previewCanvas.getContext('2d');
const bgRemoveBtn = document.getElementById('bgRemoveBtn');
const themeBtn = document.getElementById('themeBtn');
const unlockBtn = document.getElementById('unlockBtn');

let originalImage = null;
let lastStyledBlob = null;

// Premium gating (demo)
function isPremiumUnlocked(){
  return localStorage.getItem('premium_unlocked') === '1';
}
function unlockPremiumDemo(){
  localStorage.setItem('premium_unlocked','1');
  alert('Premium unlocked for demo (local only). You can now use premium styles.');
  updateUnlockUI();
}
function updateUnlockUI(){
  const unlocked = isPremiumUnlocked();
  unlockBtn.innerText = unlocked ? 'Premium Unlocked' : 'Unlock Premium (Demo)';
  // grey out premium templates if locked
  document.querySelectorAll('.templates .tpl').forEach(el=>{
    const prem = el.dataset.premium === 'true';
    if(prem && !unlocked) el.classList.add('premium');
    else el.classList.remove('premium');
  });
}

unlockBtn.addEventListener('click', unlockPremiumDemo);
updateUnlockUI();

// Theme toggle
function setTheme(t){
  document.body.classList.remove('light','dark');
  document.body.classList.add(t);
  themeBtn.innerText = t === 'light' ? 'Switch to Dark' : 'Switch to Light';
}
themeBtn.addEventListener('click', ()=>{
  const cur = document.body.classList.contains('dark') ? 'dark' : 'light';
  setTheme(cur === 'light' ? 'dark' : 'light');
});
setTheme('light');

// image loader
function loadImageFromFile(file){
  return new Promise((res,rej)=>{
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = ()=>{ URL.revokeObjectURL(url); res(img); };
    img.onerror = (e)=> rej(e);
    img.src = url;
  });
}

fileInput.addEventListener('change', async (e)=>{
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  originalImage = await loadImageFromFile(f);
  drawCropped(originalImage, previewCanvas.width);
  applyBtn.disabled = false;
  downloadPng.disabled = true;
  downloadWebp.disabled = true;
});

// draw center-cropped image scaled to outputSize
function drawCropped(img, outputSize){
  const cw = outputSize;
  const ch = outputSize;
  previewCanvas.width = cw; previewCanvas.height = ch;
  const iw = img.width, ih = img.height;
  const side = Math.min(iw, ih);
  const sx = Math.floor((iw - side) / 2);
  const sy = Math.floor((ih - side) / 2);
  // background
  const bg = bgSelect.value;
  if(bg === 'transparent'){ ctx.clearRect(0,0,cw,ch); }
  else { ctx.fillStyle = bg; ctx.fillRect(0,0,cw,ch); }
  ctx.drawImage(img, sx, sy, side, side, 0, 0, cw, ch);
}

// basic background remove heuristic: alpha out near-white or near-uniform bg
function removeBackgroundHeuristic(){
  const im = ctx.getImageData(0,0,previewCanvas.width,previewCanvas.height);
  const d = im.data;
  // compute average border color
  const w = previewCanvas.width, h = previewCanvas.height;
  let r=0,g=0,b=0,cnt=0;
  for(let x=0;x<w;x+=10){
    // top row
    let idx = (0*w + x)*4;
    r+=d[idx]; g+=d[idx+1]; b+=d[idx+2]; cnt++;
    // bottom row
    idx = ((h-1)*w + x)*4;
    r+=d[idx]; g+=d[idx+1]; b+=d[idx+2]; cnt++;
  }
  for(let y=0;y<h;y+=10){
    // left col
    let idx = (y*w + 0)*4;
    r+=d[idx]; g+=d[idx+1]; b+=d[idx+2]; cnt++;
    // right col
    idx = (y*w + (w-1))*4;
    r+=d[idx]; g+=d[idx+1]; b+=d[idx+2]; cnt++;
  }
  r=Math.round(r/cnt); g=Math.round(g/cnt); b=Math.round(b/cnt);
  // now alpha out pixels close to this color (threshold)
  const thresh = 40;
  for(let i=0;i<d.length;i+=4){
    const dr = Math.abs(d[i]-r), dg=Math.abs(d[i+1]-g), db=Math.abs(d[i+2]-b);
    if(dr < thresh && dg < thresh && db < thresh){
      d[i+3] = 0; // make transparent
    }
  }
  ctx.putImageData(im,0,0);
}

// Filters
function pixelate(amount = 16){
  const w = previewCanvas.width, h = previewCanvas.height;
  const temp = document.createElement('canvas');
  temp.width = Math.max(2, Math.round(w/amount));
  temp.height = Math.max(2, Math.round(h/amount));
  const tctx = temp.getContext('2d');
  tctx.drawImage(previewCanvas,0,0,temp.width,temp.height);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(temp,0,0,temp.width,temp.height,0,0,w,h);
  ctx.imageSmoothingEnabled = true;
}

function posterize(levels = 6){
  const im = ctx.getImageData(0,0,previewCanvas.width,previewCanvas.height);
  const d = im.data;
  const step = Math.floor(255 / (levels - 1));
  for(let i=0;i<d.length;i+=4){
    d[i] = Math.round(d[i] / step) * step;
    d[i+1] = Math.round(d[i+1] / step) * step;
    d[i+2] = Math.round(d[i+2] / step) * step;
  }
  ctx.putImageData(im,0,0);
}

function grayscale(){
  const im = ctx.getImageData(0,0,previewCanvas.width,previewCanvas.height);
  const d = im.data;
  for(let i=0;i<d.length;i+=4){
    const v = Math.round(0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]);
    d[i]=d[i+1]=d[i+2]=v;
  }
  ctx.putImageData(im,0,0);
}

function sketchEdge(){
  const im = ctx.getImageData(0,0,previewCanvas.width,previewCanvas.height);
  const w = im.width, h = im.height;
  const src = im.data;
  const out = new Uint8ClampedArray(src.length);
  const kernel = [0,1,0,1,-4,1,0,1,0];
  for(let y=1;y<h-1;y++){
    for(let x=1;x<w-1;x++){
      let idx = (y*w + x)*4;
      let total = 0;
      for(let ky=-1; ky<=1; ky++){
        for(let kx=-1; kx<=1; kx++){
          const sidx = ((y+ky)*w + (x+kx))*4;
          const gray = 0.299*src[sidx] + 0.587*src[sidx+1] + 0.114*src[sidx+2];
          const kval = kernel[(ky+1)*3 + (kx+1)];
          total += gray * kval;
        }
      }
      const v = Math.max(0, Math.min(255, 128 - total));
      out[idx]=out[idx+1]=out[idx+2]=v;
      out[idx+3]=255;
    }
  }
  im.data.set(out);
  ctx.putImageData(im,0,0);
}

function neonPop(){
  posterize(8);
  const glow = document.createElement('canvas');
  glow.width = previewCanvas.width; glow.height = previewCanvas.height;
  const gctx = glow.getContext('2d');
  gctx.filter = 'blur(8px) saturate(150%)';
  gctx.drawImage(previewCanvas,0,0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5;
  ctx.drawImage(glow,0,0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

function vectorStyle(){
  // simple sharpen + posterize
  const im = ctx.getImageData(0,0,previewCanvas.width,previewCanvas.height);
  const w = im.width, h = im.height;
  const src = im.data;
  const out = new Uint8ClampedArray(src.length);
  const kernel = [0,-1,0,-1,5,-1,0,-1,0];
  for(let y=1;y<h-1;y++){
    for(let x=1;x<w-1;x++){
      let r=0,g=0,b=0;
      for(let ky=-1; ky<=1; ky++){
        for(let kx=-1;kx<=1;kx++){
          const sidx = ((y+ky)*w + (x+kx))*4;
          const kval = kernel[(ky+1)*3 + (kx+1)];
          r += src[sidx] * kval;
          g += src[sidx+1] * kval;
          b += src[sidx+2] * kval;
        }
      }
      const idx = (y*w + x)*4;
      out[idx] = Math.min(255, Math.max(0, r));
      out[idx+1] = Math.min(255, Math.max(0, g));
      out[idx+2] = Math.min(255, Math.max(0, b));
      out[idx+3] = 255;
    }
  }
  im.data.set(out);
  ctx.putImageData(im,0,0);
  posterize(5);
}

// Anime-ish stylize (premium): posterize + edge emphasize + color boost
function animeStyle(){
  posterize(6);
  const im = ctx.getImageData(0,0,previewCanvas.width,previewCanvas.height);
  const d = im.data;
  for(let i=0;i<d.length;i+=4){
    // boost blues and contrast
    d[i+2] = Math.min(255, d[i+2] + 15);
    d[i] = Math.min(255, d[i] - 5);
  }
  ctx.putImageData(im,0,0);
  sketchEdge();
  neonPop();
}

// Cartoonify v2 (premium)
function advancedCartoon(){
  posterize(7);
  neonPop();
  vectorStyle();
}

// apply flow with premium check
async function applyStyle(){
  if(!originalImage) return;
  applyBtn.disabled = true;
  const size = parseInt(sizeSelect.value,10);
  drawCropped(originalImage, size);
  await new Promise(r=>setTimeout(r,20));
  const style = styleSelect.value;
  if((style === 'anime' || style === 'advanced-cartoon') && !isPremiumUnlocked()){
    alert('This is a premium style. Unlock demo to use it.');
    applyBtn.disabled = false;
    return;
  }
  if(style === 'original'){}
  else if(style === 'pixel') pixelate(Math.round(size/48));
  else if(style === 'posterize') posterize(6);
  else if(style === 'sketch') sketchEdge();
  else if(style === 'neon') neonPop();
  else if(style === 'grayscale') grayscale();
  else if(style === 'vector') vectorStyle();
  else if(style === 'anime') animeStyle();
  else if(style === 'advanced-cartoon') advancedCartoon();

  // Upscale if requested (nearest-neighbor)
  const up = parseInt(upscaleSelect.value,10);
  if(up > 1){
    const tmp = document.createElement('canvas');
    tmp.width = previewCanvas.width * up;
    tmp.height = previewCanvas.height * up;
    const tctx = tmp.getContext('2d');
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(previewCanvas, 0, 0, tmp.width, tmp.height);
    // copy back to previewCanvas (resize down or keep as new)
    previewCanvas.width = tmp.width;
    previewCanvas.height = tmp.height;
    ctx.drawImage(tmp,0,0);
  }

  downloadPng.disabled = false;
  downloadWebp.disabled = false;
  applyBtn.disabled = false;
  lastStyledBlob = await new Promise(res=>previewCanvas.toBlob(res,'image/png'));
}

applyBtn.addEventListener('click', applyStyle);

downloadPng.addEventListener('click', ()=>{
  if(!previewCanvas) return;
  const name = 'avatar_' + Date.now() + '.png';
  const link = document.createElement('a');
  link.download = name;
  link.href = previewCanvas.toDataURL('image/png');
  link.click();
});

downloadWebp.addEventListener('click', ()=>{
  if(!previewCanvas) return;
  const name = 'avatar_' + Date.now() + '.webp';
  previewCanvas.toBlob((blob)=>{
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  }, 'image/webp', 0.95);
});

// background remove button
bgRemoveBtn.addEventListener('click', ()=>{
  if(!originalImage) return;
  removeBackgroundHeuristic();
});

// load image handler
fileInput.addEventListener('change', async (e)=>{
  const f = e.target.files && e.target.files[0];
  if(!f) return;
  originalImage = await loadImageFromFile(f);
  const size = parseInt(sizeSelect.value,10);
  drawCropped(originalImage, size);
  applyBtn.disabled = false;
  downloadPng.disabled = true;
  downloadWebp.disabled = true;
});

// template clicks (demo UI)
document.querySelectorAll('.templates .tpl').forEach(el=>{
  el.addEventListener('click', ()=>{
    const prem = el.dataset.premium === 'true';
    if(prem && !isPremiumUnlocked()){
      alert('This template is premium. Unlock demo to try.');
      return;
    }
    // apply demo frame overlay
    const name = el.dataset.name;
    applyTemplateFrame(name);
  });
});

function applyTemplateFrame(name){
  // simple demo: draw a colored border or circle
  const w = previewCanvas.width, h = previewCanvas.height;
  ctx.save();
  if(name === 'gold'){
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = Math.max(8, Math.round(w*0.03));
    ctx.strokeRect(ctx.lineWidth/2, ctx.lineWidth/2, w-ctx.lineWidth, h-ctx.lineWidth);
  } else if(name === 'neon'){
    ctx.strokeStyle = '#ff49db';
    ctx.lineWidth = Math.max(6, Math.round(w*0.02));
    ctx.shadowColor = '#ff49db';
    ctx.shadowBlur = 20;
    ctx.strokeRect(12,12, w-24, h-24);
    ctx.shadowBlur = 0;
  } else {
    // simple circle mask
    ctx.beginPath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.arc(w/2, h/2, Math.min(w,h)/2 - 6, 0, Math.PI*2);
    ctx.stroke();
  }
  ctx.restore();
}

// helper to draw center-cropped scaled to canvas sized by sizeSelect
function drawCropped(img, outputSize){
  const cw = outputSize;
  const ch = outputSize;
  previewCanvas.width = cw; previewCanvas.height = ch;
  const iw = img.width, ih = img.height;
  const side = Math.min(iw, ih);
  const sx = Math.floor((iw - side) / 2);
  const sy = Math.floor((ih - side) / 2);
  const bg = bgSelect.value;
  if(bg === 'transparent') ctx.clearRect(0,0,cw,ch);
  else { ctx.fillStyle = bg; ctx.fillRect(0,0,cw,ch); }
  ctx.drawImage(img, sx, sy, side, side, 0, 0, cw, ch);
}

// pixelate helper
function pixelate(amount = 16){
  const w = previewCanvas.width, h = previewCanvas.height;
  const temp = document.createElement('canvas');
  temp.width = Math.max(2, Math.round(w/amount));
  temp.height = Math.max(2, Math.round(h/amount));
  const tctx = temp.getContext('2d');
  tctx.drawImage(previewCanvas,0,0,temp.width,temp.height);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0,0,w,h);
  ctx.drawImage(temp,0,0,temp.width,temp.height,0,0,w,h);
  ctx.imageSmoothingEnabled = true;
}
