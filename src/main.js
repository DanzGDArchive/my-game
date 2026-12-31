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

  const WORLD = { width: 1800, ground: 430 };
  const player = { x: 130, y: WORLD.ground - 48, w: 28, h: 48, speed: 3.2, facing: 1 };
  const keeper = { x: 520, y: WORLD.ground - 54, w: 30, h: 54 };
  const keys = { left:false, right:false };
  let cameraX = 0;
  let running = false;
  let dialogueIndex = -1;
  let nearKeeper = false;

  const lines = [
    ["EDRIC", "Caelan. Come here for a moment."],
    ["CAELAN", "What is it? Are we going to the market?"],
    ["EDRIC", "Not today. The Royal Selection begins at the square."],
    ["CAELAN", "The soldiers are taking the children again?"],
    ["EDRIC", "Stay close to me. And whatever happens, remember who you are."]
  ];

  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function drawBackground(){
    rect(0,0,960,540,"#171820");
    // distant hills and fortress
    for(let i=0;i<8;i++){
      const x=i*170-(cameraX*.22%170);
      rect(x,270,130,160,i%2?"#25232a":"#211f27");
      rect(x+20,245,90,25,"#25232a");
    }
    const castleX=690-cameraX*.35;
    rect(castleX,145,170,285,"#17171d");
    rect(castleX+22,105,34,40,"#17171d");
    rect(castleX+112,85,36,60,"#17171d");
    rect(castleX+66,205,36,70,"#0c0d12");
    // sky lights
    for(let i=0;i<35;i++){
      const x=(i*97-cameraX*.08)%960;
      rect((x+960)%960,45+(i*31)%150,2,2,"#8a827a");
    }
  }
  function drawGround(){
    rect(0,WORLD.ground,960,110,"#37302d");
    rect(0,WORLD.ground,960,5,"#78614a");
    for(let x=-((cameraX%48));x<980;x+=48){
      rect(x,WORLD.ground+28,24,3,"#292629");
      rect(x+12,WORLD.ground+65,18,3,"#292629");
    }
  }
  function drawPerson(person,color,coat){
    const x=person.x-cameraX;
    rect(x+7,person.y,15,15,"#c69b7b");
    rect(x+5,person.y+15,19,25,coat);
    rect(x+2,person.y+40,10,person.h-40,"#27242a");
    rect(x+17,person.y+40,10,person.h-40,"#27242a");
    rect(x+4,person.y+18,5,19,color);
    rect(x+21,person.y+18,5,19,color);
  }
  function draw(){
    drawBackground();
    drawGround();
    // abandoned houses
    for(let i=0;i<5;i++){
      const x=80+i*260-cameraX;
      rect(x,330,110,100,"#29252a");
      rect(x-8,320,126,14,"#17171d");
      rect(x+42,370,24,60,"#121217");
    }
    drawPerson(keeper,"#51483e","#51443c");
    drawPerson(player,"#6e5542","#8a463d");
    // interaction marker
    if(nearKeeper && dialogueIndex<0){
      const x=keeper.x-cameraX+10;
      rect(x,keeper.y-24,10,3,"#d9c08e");
      rect(x+3,keeper.y-29,4,13,"#d9c08e");
    }
    // subtle vignette
    const g=ctx.createLinearGradient(0,0,0,540);
    g.addColorStop(0,"#0005");g.addColorStop(.45,"#0000");g.addColorStop(1,"#0007");
    ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
  }
  function showLine(index){
    if(index>=lines.length){dialogueBox.classList.add("hidden");dialogueIndex=-1;status.textContent="EXPLORE VARETHIS";return}
    dialogueIndex=index;
    speakerLabel.textContent=lines[index][0];
    dialogueText.textContent=lines[index][1];
    dialogueBox.classList.remove("hidden");
  }
  function interact(){
    if(dialogueIndex>=0){showLine(dialogueIndex+1);return}
    if(nearKeeper)showLine(0);
  }
  function update(){
    if(running && dialogueIndex<0){
      if(keys.left){player.x-=player.speed;player.facing=-1}
      if(keys.right){player.x+=player.speed;player.facing=1}
      player.x=Math.max(0,Math.min(WORLD.width-player.w,player.x));
      cameraX=Math.max(0,Math.min(WORLD.width-960,player.x-360));
      nearKeeper=Math.abs((player.x+player.w/2)-(keeper.x+keeper.w/2))<90;
      status.textContent=nearKeeper?"PRESS E TO TALK":"THE VILLAGE OF VARETHIS";
    }
    draw();
    requestAnimationFrame(update);
  }
  function begin(){
    startScreen.classList.add("hidden");
    running=true;
    status.textContent="THE VILLAGE OF VARETHIS";
  }
  startButton.addEventListener("click",begin);
  window.addEventListener("keydown",e=>{
    if(["ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();
    if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=true;
    if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=true;
    if(e.key.toLowerCase()==="e"||e.key==="Enter"){
      if(!running)begin();else interact();
    }
  });
  window.addEventListener("keyup",e=>{
    if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")keys.left=false;
    if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")keys.right=false;
  });
  document.querySelectorAll("[data-key]").forEach(button=>{
    const key=button.dataset.key;
    const down=e=>{e.preventDefault();if(key==="interact")interact();else keys[key]=true};
    const up=e=>{e.preventDefault();if(key!=="interact")keys[key]=false};
    button.addEventListener("pointerdown",down);
    button.addEventListener("pointerup",up);
    button.addEventListener("pointercancel",up);
    button.addEventListener("pointerleave",up);
  });
  dialogueBox.addEventListener("click",()=>{if(dialogueIndex>=0)showLine(dialogueIndex+1)});
  draw();
  requestAnimationFrame(update);
})();