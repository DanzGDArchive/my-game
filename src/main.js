(() => {
  "use strict";
  const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
  const startScreen=document.getElementById("start-screen"),startButton=document.getElementById("start-button");
  const dialogueBox=document.getElementById("dialogue"),speakerLabel=document.getElementById("speaker"),dialogueText=document.getElementById("dialogue-text"),status=document.getElementById("status");
  const VIEW={width:960,height:540},WORLD={width:1800,ground:430};
  const player={x:130,y:WORLD.ground-48,w:34,h:48,vx:0,vy:0,speed:3.4,jump:-10.8,grounded:true,facing:1,attack:0,anim:0};
  const keeper={x:520,y:WORLD.ground-54,w:30,h:54},keys={left:false,right:false};
  let cameraX=0,running=false,dialogueIndex=-1,nearKeeper=false,lastTime=0;
  const clouds=Array.from({length:7},(_,i)=>({x:i*190+30,y:75+(i%3)*35,w:65+(i%3)*25}));
  const lines=[["EDRIC","Caelan. Come here for a moment."],["CAELAN","What is it? Are we going to the market?"],["EDRIC","Not today. The Royal Selection begins at the square."],["CAELAN","The soldiers are taking the children again?"],["EDRIC","Stay close to me. And whatever happens, remember who you are."]];
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function polygon(p,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();ctx.fill()}
  function drawBackground(){
    const sky=ctx.createLinearGradient(0,0,0,540);sky.addColorStop(0,"#20212b");sky.addColorStop(.55,"#34303a");sky.addColorStop(1,"#4a3937");rect(0,0,960,540,sky);
    ctx.fillStyle="#d4c4a1";ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(765,105,35,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    for(let i=0;i<9;i++){const x=i*150-(cameraX*.16%150);polygon([[x-30,340],[x+55,235+(i%3)*22],[x+150,340]],i%2?"#302d38":"#292833")}
    const cx=690-cameraX*.3;rect(cx,165,170,265,"#1a1a22");rect(cx+20,115,38,50,"#1a1a22");rect(cx+112,92,38,73,"#1a1a22");polygon([[cx+10,115],[cx+39,78],[cx+68,115]],"#1a1a22");polygon([[cx+101,92],[cx+130,54],[cx+159,92]],"#1a1a22");
    for(let i=0;i<5;i++)rect(cx+18+i*31,230,12,35,"#b18a57");rect(cx+68,315,35,115,"#101116");
    clouds.forEach(c=>{const x=(c.x-cameraX*.08+1200)%1200-120;rect(x,c.y,c.w,5,"#77717a");rect(x+12,c.y-5,c.w*.55,5,"#77717a")});
    for(let i=0;i<6;i++){const x=i*240-cameraX*.55;rect(x+10,330,105,100,"#29252b");polygon([[x,332],[x+58,280],[x+126,332]],"#17171e");rect(x+45,365,25,65,"#111117");rect(x+15,350,15,18,"#a77c4d")}
  }
  function drawGround(){rect(0,430,960,110,"#3a302d");rect(0,430,960,5,"#927453");for(let x=-cameraX%48;x<980;x+=48){rect(x,455,24,3,"#292629");rect(x+12,495,18,3,"#292629")}for(let i=0;i<42;i++){const x=i*47-cameraX*.9%47;rect(x,435+(i%3)*2,2,5,"#657052")}}
  // Hand-built pixel sprite: burgundy cloak, messy dark hair, leather tunic and boots.
  function drawCaelan(){
    const x=Math.round(player.x-cameraX),y=Math.round(player.y),t=Math.floor(player.anim),moving=Math.abs(player.vx)>.1&&player.grounded;
    const step=moving?(t%2?3:-3):0,air=!player.grounded,attacking=player.attack>0;
    ctx.save();if(player.facing<0){ctx.translate(x+17,0);ctx.scale(-1,1);ctx.translate(-(x+17),0)}
    ctx.fillStyle="#0b0b10aa";ctx.beginPath();ctx.ellipse(x+17,432,18,5,0,0,Math.PI*2);ctx.fill();
    // cloak silhouette and hair
    polygon([[x+9,y+13],[x+2,y+20],[x-2,y+39],[x+8,y+35],[x+14,y+22]],"#713a38");
    rect(x+7,y+18,20,22,"#65413a");rect(x+10,y+23,15,16,"#49342e");
    // legs animate between walk and jump
    if(air){rect(x+8,y+37,8,9,"#29252a");rect(x+20,y+35,8,8,"#29252a");rect(x+5,y+44,10,4,"#17171d");rect(x+20,y+41,10,4,"#17171d")}
    else{rect(x+8,y+37+step,8,8,"#29252a");rect(x+20,y+37-step,8,8,"#29252a");rect(x+5,y+44+step,11,4,"#17171d");rect(x+19,y+44-step,11,4,"#17171d")}
    // torso, belt, arms
    rect(x+8,y+17,19,22,"#70443a");rect(x+10,y+20,15,15,"#49352f");rect(x+9,y+33,18,4,"#9a754d");rect(x+17,y+33,3,4,"#d0ad75");
    rect(x+5,y+20,6,13,"#a66a4e");rect(x+24,y+20,6,12,"#a66a4e");
    // head and hair
    rect(x+10,y+5,16,15,"#c38e70");rect(x+8,y+3,19,8,"#302522");rect(x+7,y+7,5,8,"#302522");rect(x+14,y+1,9,5,"#3a2a25");rect(x+23,y+6,5,5,"#302522");rect(x+21,y+12,2,2,"#2b2020");
    // attack sword and slash arc
    if(attacking){const phase=player.attack;ctx.strokeStyle="#e8d9b8";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x+30,y+25,18,-1.05+phase*.55,.5+phase*.55);ctx.stroke();rect(x+27,y+24,17,3,"#c8cbd0");rect(x+25,y+22,4,7,"#8b6040")}
    ctx.restore();
  }
  function drawKeeper(){const x=keeper.x-cameraX,y=keeper.y;ctx.fillStyle="#0b0b10aa";ctx.beginPath();ctx.ellipse(x+15,432,18,5,0,0,Math.PI*2);ctx.fill();rect(x+5,y+17,22,26,"#51443c");rect(x+2,y+20,6,19,"#6a5849");rect(x+22,y+20,6,19,"#6a5849");rect(x+8,y+5,17,15,"#c69b7b");rect(x+6,y+2,20,8,"#77706a");rect(x+5,y+7,4,8,"#77706a");rect(x+12,y+12,2,2,"#312b2a");rect(x+7,y+42,9,12,"#24232a");rect(x+18,y+42,9,12,"#24232a")}
  function draw(){drawBackground();drawGround();drawKeeper();drawCaelan();if(nearKeeper&&dialogueIndex<0){const x=keeper.x-cameraX+10;ctx.fillStyle="#e0c58f";ctx.beginPath();ctx.arc(x+5,keeper.y-23,7,0,Math.PI*2);ctx.fill();rect(x+3,keeper.y-26,4,7,"#332820")}const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,"#0005");g.addColorStop(.45,"#0000");g.addColorStop(1,"#0008");ctx.fillStyle=g;ctx.fillRect(0,0,960,540)}
  function showLine(i){if(i>=lines.length){dialogueBox.classList.add("hidden");dialogueIndex=-1;status.textContent="EXPLORE VARETHIS";return}dialogueIndex=i;speakerLabel.textContent=lines[i][0];dialogueText.textContent=lines[i][1];dialogueBox.classList.remove("hidden")}
  function interact(){if(dialogueIndex>=0){showLine(dialogueIndex+1);return}if(nearKeeper)showLine(0)}
  function doJump(){if(running&&dialogueIndex<0&&player.grounded){player.vy=player.jump;player.grounded=false}}
  function doAttack(){if(running&&dialogueIndex<0&&player.attack<=0){player.attack=1;}}
  function update(dt){if(running&&dialogueIndex<0){const move=(keys.right?1:0)-(keys.left?1:0);player.vx=move*player.speed;if(move)player.facing=move;player.x+=player.vx*dt;player.vy+=.52*dt;player.y+=player.vy*dt;if(player.y+player.h>=WORLD.ground){player.y=WORLD.ground-player.h;player.vy=0;player.grounded=true}player.x=Math.max(0,Math.min(WORLD.width-player.w,player.x));cameraX=Math.max(0,Math.min(WORLD.width-VIEW.width,player.x-360));nearKeeper=Math.abs((player.x+player.w/2)-(keeper.x+keeper.w/2))<90;status.textContent=nearKeeper?"E · TALK TO EDRIC":"THE VILLAGE OF VARETHIS";player.anim+=dt;if(player.attack>0){player.attack-=.12*dt;if(player.attack<=0)player.attack=0}}draw()}
  function loop(time){const dt=Math.min(2,(time-lastTime)/16.67||1);lastTime=time;update(dt);requestAnimationFrame(loop)}
  function begin(){startScreen.classList.add("hidden");running=true;status.textContent="THE VILLAGE OF VARETHIS"}
  startButton.addEventListener("click",begin);
  window.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight"," ","ArrowUp"].includes(e.key))e.preventDefault();if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=true;if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=true;if(e.key===" "||e.key==="ArrowUp"||e.key.toLowerCase()==="w")doJump();if(e.key.toLowerCase()==="j"||e.key.toLowerCase()==="f")doAttack();if(e.key.toLowerCase()==="e"||e.key==="Enter"){if(!running)begin();else interact()}});
  window.addEventListener("keyup",e=>{if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=false;if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=false});
  document.querySelectorAll("[data-key]").forEach(b=>{const key=b.dataset.key;const down=e=>{e.preventDefault();if(key==="interact")interact();else if(key==="jump")doJump();else if(key==="attack")doAttack();else keys[key]=true};const up=e=>{e.preventDefault();if(key!=="interact"&&key!=="jump"&&key!=="attack")keys[key]=false};b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("pointerleave",up)});
  dialogueBox.addEventListener("click",()=>{if(dialogueIndex>=0)showLine(dialogueIndex+1)});draw();requestAnimationFrame(loop);
})();