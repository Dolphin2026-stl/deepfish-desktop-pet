// Coordinates follow the 438 × 495 source art. Keep the hem in front of both ankles.
function createPose(canvas, images) {
  const out = canvas.getContext("2d");
  const buffer = new OffscreenCanvas(438,495);
  const c = buffer.getContext("2d", {willReadFrequently:true});
  const base = images.neutral;
  const shape = (path, fill, stroke) => {
    const p = new Path2D(path);
    c.fillStyle = fill;
    c.fill(p);
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = 1.8;
      c.stroke(p);
    }
  };

  function smile(open=true) {
    if(open){
      for(const x of [166,253]){
        c.save();
        c.translate(x,231);
        const iris=c.createLinearGradient(0,-19,0,20);
        ["#15183e","#244686","#65b7f6"].forEach((v,i)=>iris.addColorStop(i/2,v));
        c.fillStyle=iris;
        c.beginPath();
        c.ellipse(0,0,16.7,19,0,0,Math.PI*2);
        c.fill();
        c.fillStyle="#192b61";
        c.beginPath();
        c.ellipse(0,-1,6,10,0,0,Math.PI*2);
        c.fill();
        for(const [dx,dy,r,color] of [[-6,-9,5.4,"white"],[7,-6,2.3,"#fff"],[1,14,5,"#aeebff"],[-9,9,1.6,"white"]]){
          c.fillStyle=color;
          c.beginPath(); c.arc(dx,dy,r,0,Math.PI*2); c.fill();
        }
        c.restore();
      }
    }
    shape("M196 256 Q207 257 218 256 Q219 271 207 271 Q195 271 196 256", "#ee8792", "#9e4e58");
    shape("M200 267 Q207 262 214 267 Q208 275 200 267", "#ffb4af");
    for (const x of [153,263]) {
      const glow = c.createRadialGradient(x,256,0,x,256,17);
      glow.addColorStop(0,"#ff728777");
      glow.addColorStop(1,"#ff728700");
      c.fillStyle = glow;
      c.fillRect(x-18,238,36,36);
    }
  }

  // A temporary dye mask leaves the lace, eyes, ribbon and uniform blue/white.
  function disguise() {
    const pixels = c.getImageData(0,0,438,420);
    const d = pixels.data;
    const hair = new Path2D("M83 196 L83 89 L126 0 H237 L220 46 L329 85 L313 159 L314 198 L325 238 L428 255 L430 420 L399 390 Q367 403 341 344 L323 362 L311 388 L313 368 L280 325 L266 320 L262 281 L256 277 L274 249 L281 221 Q257 198 238 156 L217 239 L189 234 Q171 214 165 164 Q148 200 132 217 L139 247 L155 263 L168 278 L164 310 L140 319 L113 357 L114 384 L110 416 L20 411 L25 246 L90 242 Z");
    for (let i=0; i<d.length; i+=4) {
      const x=(i/4)%438, y=Math.floor(i/1752);
      if (d[i+3]<165 || d[i+2]-d[i]<24 || !c.isPointInPath(hair,x,y)) continue;
      const v=d[i+1];
      d[i]=v*1.72+60;
      d[i+1]=v*1.32+9;
      d[i+2]=v*.66;
    }
    c.putImageData(pixels,0,0);
  }

  function rice() {
    c.save();
    c.translate(196,323);
    const bowl = c.createLinearGradient(-86,0,86,0);
    ["#7195ce","#e8f6ff","#fff","#b2dafe","#6c8ec2"].forEach((v,i)=>bowl.addColorStop(i/4,v));
    shape("M-85 -9 Q-78 42 -31 51 L-29 58 Q0 64 29 58 L31 51 Q78 42 85 -9 Z",bowl,"#283661");
    shape("M-84 0 Q0 27 84 0 L81 8 Q0 34 -81 8 Z","#31559d");
    shape("M-85 -9 Q-67 -61 0 -69 Q64 -67 85 -9 Q0 21 -85 -9","#fff8de","#654937");
    let seed=31;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    for(let i=0;i<640;i++){
      const a=rand()*Math.PI*2, r=Math.sqrt(rand());
      const x=79*r*Math.cos(a), y=55*r*Math.sin(a);
      if(y>9-x*x*.002) continue;
      c.beginPath();
      c.ellipse(x,y-10,5,3,rand()*3,0,Math.PI*2);
      c.fillStyle=rand()>.38?"#fffef4":"#f7e9c7";
      c.fill();
    }
    shape("M-19 34 Q-13 18 -1 28 Q10 40 14 28 Q12 22 20 24 Q21 29 16 31 Q12 49 -19 38 Z","#3f72bc");
    shape("M-9 23 Q-17 18 -12 17 Q-9 17 -9 23 M-7 23 Q-7 14 -3 17 Q0 19 -7 23","#3f72bc");
    c.restore();
    // Hands wrap over the rim.
    for(const side of [-1,1]){
      c.save();
      c.translate(196+side*82,325);
      c.scale(side,1);
      shape("M8 22 Q26 1 9 -15 Q-5 -28 -17 -15 Q-23 -11 -17 -7 Q-25 -4 -19 2 Q-22 9 -14 13 L-5 20 Z","#ffe7de","#593a44");
      shape("M-17 -7 L-6 -4 M-19 2 L-8 5","transparent","#e4a79d");
      c.restore();
    }
  }

  function stride(distance, direction) {
    const phase = distance / 22 * Math.PI;
    const rise = 3.5*Math.sin(phase)**2;
    for(const side of [-1,1]){
      const t = (distance/22 + (side===1?1:0))%2;
      const swing = t>1;
      const forward = swing ? -11*Math.cos(Math.PI*(t-1)) : 11-22*t;
      const lift = swing ? 10*Math.sin(Math.PI*(t-1)) : 0;
      const depth = side*direction*12 + forward*.28;
      const perspective = 650/(650-depth);
      const ankle = 212+side*30;
      // Solve the knee on a two-link leg in the walking plane, then project the shin.
      const hipY=398-rise, soleY=477-lift;
      const span=Math.hypot(forward,soleY-hipY);
      const bend=Math.sqrt(Math.max(0,43**2-(span/2)**2));
      const kneeX=ankle+direction*(forward/2+bend*(soleY-hipY)/span);
      const kneeY=(hipY+soleY)/2-bend*forward/span;
      c.beginPath();
      c.moveTo(kneeX,kneeY);
      c.lineTo(ankle+direction*forward,soleY-6);
      c.lineWidth=31*perspective;
      c.strokeStyle="#fed7ca";
      c.stroke();
      c.save();
      c.translate(ankle+direction*forward,477-lift);
      c.rotate(direction*(swing ? .24*Math.sin(2*Math.PI*t) : 0));
      c.scale(perspective,perspective);
      c.drawImage(base,ankle-21,463,42,32,-21,-16,42,33);
      c.restore();
    }
    c.save();
    c.translate(212+direction*3,460-rise);
    c.rotate(.009*Math.sin(phase));
    c.scale(Math.cos(.17 + .016*Math.cos(phase)),1);
    c.translate(-212,-460);
    c.drawImage(base,0,0,438,460,0,0,438,460);
    smile();
    c.restore();
  }

  function paint(name,distance,direction) {
    const source = name === "shy" ? images.blink : images[name] || base;
    if (!base.naturalWidth || !source.naturalWidth) return;
    c.clearRect(0,0,438,495);
    if(name==="walk") return stride(distance,direction);
    const waist = {feed:[-4,0],coffee:[-9,-3],wash:[16,9],toy:[-11,-5],hungry:[0,0]}[name];
    if(waist){
      const [x,y]=waist;
      c.drawImage(source,0,0,438,429+y,0,0,438,429+y);
      c.save();
      c.translate(x,y);
      c.clip(new Path2D("M172 337 H248 L264 370 L280 385 L319 415 L350 440 V500 H80 V426 L141 384 L156 357 Z"));
      c.drawImage(base,0,0,438,495,0,0,438,495-y);
      c.restore();
      if(name==="wash" || name==="toy"){
        c.save();
        c.clip(new Path2D(name==="wash"?"M256 324 H370 V407 H260 L242 393 Z":"M74 225 H230 V328 L150 350 H74 Z"));
        c.drawImage(source,0,0);
        c.restore();
      }
      if(name==="hungry") c.drawImage(source,148,314,113,46,148,314,113,46);
      if(name==="feed") rice();
      return;
    }
    c.drawImage(source,0,0);
    if(["neutral","blink","claude"].includes(name)) smile(name!=="blink");
    if(name==="shy") {
      for(const x of [147,265]){
        c.fillStyle="#ff738b55";
        c.beginPath();
        c.ellipse(x,254,18,8,0,0,Math.PI*2);
        c.fill();
      }
    }
    if(name==="claude") disguise();
  }

  // Use one head/body ratio for upright poses. Keep the shoe baseline fixed.
  const upright = new Set(["neutral","blink","shy","walk","claude","ciallo","ciallo-b","feed","coffee","hungry","wash","toy","smug","angry","startle","think","panic","stretch","pressure","price","goAway"]);
  return (name,distance=0,direction=1) => {
    paint(name,distance,direction);
    out.clearRect(0,0,438,495);
    if(!upright.has(name)) return out.drawImage(buffer,0,0);
    out.drawImage(buffer,0,0,438,275,0,0,438,299);
    out.drawImage(buffer,0,275,438,220,0,299,438,196);
  };
}
