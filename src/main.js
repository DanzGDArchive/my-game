(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const startScreen = document.getElementById("start-screen");
  const startButton = document.getElementById("start-button");
  const dialogueBox = document.getElementById("dialogue");
  const speakerLabel = document.getElementById("speaker");
  const dialogueText = document.getElementById("dialogue-text");
  const status = document.getElementById("status");

  const VIEW = { width: 960, height: 540 };
  const WORLD = { width: 1800, ground: 430 };
  const player = { x: 130, y: WORLD.ground - 48, w: 28, h: 48, vx: 0, vy: 0, speed: 3.4, jump: -10.8, grounded: true, facing: 1 };
  const keeper = { x: 520, y: WORLD.ground - 54, w: 30, h: 54 };
  const keys = { left:false, right:false, jump:false };
  let cameraX = 0;
  let running = false;
  let dialogueIndex = -1;
  let nearKeeper = false;
  let lastTime = 0;
  let clouds = Array.from({length:7},(_,i)=>({x:i*190+30,y:75+(i%3)*35,w:65+(i%3)*25}));

  const lines = [
    ["EDRIC", "Caelan. Come here for a moment."],
    ["CAELAN", "What is it? Are we going to the market?"],
    ["EDRIC", "Not today. The Royal Selection begins at the square."],
    ["CAELAN", "The soldiers are taking the children again?"],
    ["EDRIC", "Stay close to me. And whatever happens, remember who you are."]
  ];

  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function polygon(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fill()}
  function drawBackground(){
    const sky=ctx.createLinearGradient(0,0,0,VIEW.height);
    sky.addColorStop(0,"#20212b");sky.addColorStop(.55,"#34303a");sky.addColorStop(1,"#4a3937");
    rect(0,0,VIEW.width,VIEW.height,sky);
    // distant moon
    ctx.fillStyle="#d4c4a1";ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(765,105,35,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    // distant hills
    for(let i=0;i<9;i++){
      const x=i*150-(cameraX*.16%150);
      polygon([[x-30,340],[x+55,235+(i%3)*22],[x+150,340]],i%2?"#302d38":"#292833");
    }
    // fortress silhouette
    const castleX=690-cameraX*.3;
    rect(castleX,165,170,265,"#1a1a22");
    rect(castleX+20,115,38,50,"#1a1a22");rect(castleX+112,92,38,73,"#1a1a22");
    polygon([[castleX+10,115],[castleX+39,78],[castleX+68,115]],"#1a1a22");
    polygon([[castleX+101,92],[castleX+130,54],[castleX+159,92]],"#1a1a22");
    for(let i=0;i<5;i++)rect(castleX+18+i*31,230,12,35,"#b18a57");
    rect(castleX+68,315,35,115,"#101116");
    // slow clouds
    clouds.forEach(c=>{const x=(c.x-cameraX*.08+1200)%1200-120;rect(x,c.y,c.w,5,"#77717a");rect(x+12,c.y-5,c.w*.55,5,"#77717a")});
    // village rooftops
    for(let i=0;i<6;i++){
      const x=i*240-cameraX*.55;
      rect(x+10,330,105,100,"#29252b");
      polygon([[x,332],[x+58,280],[x+126,332]],"#17171e");
      rect(x+45,365,25,65,"#111117");
      rect(x+15,350,15,18,"#a77c4d");
    }
  }
  function drawGround(){
    rect(0,WORLD.ground,VIEW.width,110,"#3a302d");
    rect(0,WORLD.ground,VIEW.width,5,"#927453");
    for(let x=-cameraX%48;x<980;x+=48){
      rect(x,WORLD.ground+25,24,3,"#292629");rect(x+12,WORLD.ground+65,18,3,"#292629");
    }
    // foreground grass and stones
    for(let i=0;i<42;i++){
      const x=(i*47-cameraX*.9%47);
      rect(x,WORLD.ground+5+(i%3)*2,2,5,"#657052");
    }
  }
  function drawPerson(person,coat,accent,isPlayer=false){
    const x=person.x-cameraX,y=person.y;
    // shadow
    ctx.fillStyle="#0b0b10aa";ctx.beginPath();ctx.ellipse(x+14,WORLD.ground+2,19,5,0,0,Math.PI*2);ctx.fill();
    // legs
    rect(x+5,y+38,9,person.h-38,"#24232a");rect(x+17,y+38,9,person.h-38,"#24232a");
    // coat and arms
    rect(x+4,y+16,21,26,coat);rect(x+1,y+19,6,19,accent);rect(x+23,y+19,6,19,accent);
    rect(x+7,y+4,16,15,"#c69b7b");
    // hair
    rect(x+5,y+1,19,7,isPlayer?"#49352e":"#77706a");rect(x+4,y+5,4,8,isPlayer?"#49352e":"#77706a");
    rect(x+10,y+11,2,2,"#312b2a");
    if(isPlayer){rect(x+12,y+23,5,7,"#c6a875");}
  }
  function draw(){
    drawBackground();drawGround();
    drawPerson(keeper,"#51443c","#6a5849");
    drawPerson(player,"#8a463d","#a75b4c",true);
    if(nearKeeper && dialogueIndex<0){
      const x=keeper.x-cameraX+10;
      ctx.fillStyle="#e0c58f";ctx.beginPath();ctx.arc(x+5,keeper.y-23,7,0,Math.PI*2);ctx.fill();
      rect(x+3,keeper.y-26,4,7,"#332820");
    }
    // vignette
    const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,"#0005");g.addColorStop(.45,"#0000");g.addColorStop(1,"#0008");
    ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
  }
  function showLine(index){
    if(index>=lines.length){dialogueBox.classList.add("hidden");dialogueIndex=-1;status.textContent="EXPLORE VARETHIS";return}
    dialogueIndex=index;speakerLabel.textContent=lines[index][0];dialogueText.textContent=lines[index][1];dialogueBox.classList.remove("hidden");
  }
  function interact(){if(dialogueIndex>=0){showLine(dialogueIndex+1);return}if(nearKeeper)showLine(0)}
  function doJump(){if(running && dialogueIndex<0 && player.grounded){player.vy=player.jump;player.grounded=false}}
  function update(dt){
    if(running && dialogueIndex<0){
      const move=(keys.right?1:0)-(keys.left?1:0);
      player.vx=move*player.speed;
      if(move)player.facing=move;
      player.x+=player.vx*dt;
      player.vy+=.52*dt;
      player.y+=player.vy*dt;
      if(player.y+player.h>=WORLD.ground){player.y=WORLD.ground-player.h;player.vy=0;player.grounded=true}
      player.x=Math.max(0,Math.min(WORLD.width-player.w,player.x));
      cameraX=Math.max(0,Math.min(WORLD.width-VIEW.width,player.x-360));
      nearKeeper=Math.abs((player.x+player.w/2)-(keeper.x+keeper.w/2))<90;
      status.textContent=nearKeeper?"E · TALK TO EDRIC":"THE VILLAGE OF VARETHIS";
    }
    draw();
  }
  function loop(time){
    const dt=Math.min(2,(time-lastTime)/16.67||1);lastTime=time;update(dt);requestAnimationFrame(loop);
  }
  function begin(){startScreen.classList.add("hidden");running=true;status.textContent="THE VILLAGE OF VARETHIS"}
  startButton.addEventListener("click",begin);
  window.addEventListener("keydown",e=>{
    if(["ArrowLeft","ArrowRight"," ","ArrowUp"].includes(e.key))e.preventDefault();
    if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=true;
    if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=true;
    if(e.key===" "||e.key==="ArrowUp"||e.key.toLowerCase()==="w")doJump();
    if(e.key.toLowerCase()==="e"||e.key==="Enter"){if(!running)begin();else interact()}
  });
  window.addEventListener("keyup",e=>{
    if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=false;
    if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=false;
  });
  document.querySelectorAll("[data-key]").forEach(button=>{
    const key=button.dataset.key;
    const down=e=>{e.preventDefault();if(key==="interact")interact();else if(key==="jump")doJump();else keys[key]=true};
    const up=e=>{e.preventDefault();if(key!=="interact"&&key!=="jump")keys[key]=false};
    button.addEventListener("pointerdown",down);button.addEventListener("pointerup",up);button.addEventListener("pointercancel",up);button.addEventListener("pointerleave",up);
  });
  dialogueBox.addEventListener("click",()=>{if(dialogueIndex>=0)showLine(dialogueIndex+1)});
  draw();requestAnimationFrame(loop);
})();