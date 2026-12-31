(() => {
  "use strict";
  const canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
  const startScreen=document.getElementById("start-screen"),startButton=document.getElementById("start-button");
  const dialogueBox=document.getElementById("dialogue"),speakerLabel=document.getElementById("speaker"),dialogueText=document.getElementById("dialogue-text"),status=document.getElementById("status");
  const VIEW={width:960,height:540},WORLD={width:1800,ground:430};
  const player={x:130,y:WORLD.ground-48,w:34,h:48,vx:0,vy:0,speed:3.4,jump:-10.8,grounded:true,facing:1,attack:0,anim:0,jumpTime:0};
  const keeper={x:520,y:WORLD.ground-54,w:30,h:54},keys={left:false,right:false,sprint:false};
  const spriteSheet=new Image();let spriteReady=false;
  spriteSheet.onload=()=>{spriteReady=true;};spriteSheet.onerror=()=>{spriteReady=false;};spriteSheet.src="assets/caelan-animations.png";
  let cameraX=0,running=false,dialogueIndex=-1,nearKeeper=false,lastTime=0,storyStage=0,currentLines=[];
  const clouds=Array.from({length:7},(_,i)=>({x:i*190+30,y:75+(i%3)*35,w:65+(i%3)*25}));
  const intro=[
    ["EDRIC","Caelan. Come here for a moment."],
    ["CAELAN","What is it? Are we going to the market?"],
    ["EDRIC","Not today. The Royal Selection begins at the square."],
    ["CAELAN","The soldiers are taking the children again?"],
    ["EDRIC","Stay close to me. And whatever happens, remember who you are."]
  ];
  const squareScene=[
    ["NARRATOR","The village square is crowded. Children stand in silent rows while their families wait behind the soldiers."],
    ["ROYAL SOLDIER","By decree of House Veyrath, every child must answer the Royal Selection."],
    ["CAELAN","Edric... why are they separating the families?"],
    ["EDRIC","Do not wander away. Stay beside me."],
    ["NARRATOR","A soldier begins calling names. One by one, children are led toward the keep."],
    ["ROYAL SOLDIER","You. Boy in the red cloak. Step forward."],
    ["CAELAN","Me? I didn't do anything."],
    ["EDRIC","Caelan, listen carefully. Whatever happens, do not tell them your family name."]
  ];
  const alleyScene=[
    ["NARRATOR","The square falls quiet. Edric notices two soldiers comparing a small paper with Caelan's face."],
    ["EDRIC","When I tell you, run. Do not look back."],
    ["CAELAN","But what about the other children?"],
    ["EDRIC","I know. I am sorry."],
    ["NARRATOR","Edric takes Caelan through a narrow alley as the bells of Varethis begin to ring."],
    ["CAELAN","Where are we going?"],
    ["EDRIC","Somewhere they cannot find you. I will explain everything when it is safe."]
  ];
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
  function drawKeeper(){const x=keeper.x-cameraX,y=keeper.y;ctx.fillStyle="#0b0b10aa";ctx.beginPath();ctx.ellipse(x+15,432,18,5,0,0,Math.PI*2);ctx.fill();rect(x+5,y+17,22,26,"#51443c");rect(x+2,y+20,6,19,"#6a5849");rect(x+22,y+20,6,19,"#6a5849");rect(x+8,y+5,17,15,"#c69b7b");rect(x+6,y+2,20,8,"#77706a");rect(x+5,y+7,4,8,"#77706a");rect(x+7,y+42,9,12,"#24232a");rect(x+18,y+42,9,12,"#24232a")}
  function drawCaelan(){
    const x=Math.round(player.x-cameraX),y=Math.round(player.y);
    if(!spriteReady){
      ctx.fillStyle="#0b0b10aa";ctx.beginPath();ctx.ellipse(x+17,432,18,5,0,0,Math.PI*2);ctx.fill();
      rect(x+7,y+17,20,23,"#70443a");rect(x+10,y+5,16,15,"#c38e70");rect(x+8,y+3,19,8,"#302522");rect(x+8,y+40,8,8,"#29252a");rect(x+20,y+40,8,8,"#29252a");return;
    }
    let row=0,frame=0;const moving=Math.abs(player.vx)>.1&&player.grounded;
    if(player.attack>0){row=4;frame=Math.min(6,Math.floor((1-player.attack)*7));}
    else if(!player.grounded){row=3;frame=Math.min(5,Math.floor(player.jumpTime*8));}
    else if(moving){row=keys.sprint?2:1;const count=row===2?6:8;frame=Math.floor(player.anim*(row===2?.3:.22))%count;}
    else{row=0;frame=Math.floor(player.anim*.12)%8;}
    ctx.save();ctx.imageSmoothingEnabled=false;
    if(player.facing<0){ctx.translate(x+18,0);ctx.scale(-1,1);ctx.translate(-(x+18),0);}
    ctx.drawImage(spriteSheet,frame*48,row*80,48,80,x-5,y-12,44,60);
    ctx.restore();
  }
  function draw(){
    drawBackground();drawGround();drawKeeper();drawCaelan();
    if(nearKeeper&&dialogueIndex<0&&storyStage===0){const x=keeper.x-cameraX+10;ctx.fillStyle="#e0c58f";ctx.beginPath();ctx.arc(x+5,keeper.y-23,7,0,Math.PI*2);ctx.fill();rect(x+3,keeper.y-26,4,7,"#332820")}
    const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,"#0005");g.addColorStop(.45,"#0000");g.addColorStop(1,"#0008");ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
  }
  function showCurrentLine(){const line=currentLines[dialogueIndex];speakerLabel.textContent=line[0];dialogueText.textContent=line[1];dialogueBox.classList.remove("hidden")}
  function finishScene(){
    dialogueBox.classList.add("hidden");dialogueIndex=-1;
    if(storyStage===0){storyStage=1;status.textContent="OBJECTIVE · FOLLOW EDRIC TO THE SQUARE";}
    else if(storyStage===1.5){storyStage=2;status.textContent="OBJECTIVE · MOVE TOWARD THE ALLEY";}
    else if(storyStage===2.5){storyStage=3;status.textContent="PROLOGUE · TO BE CONTINUED";player.x=Math.max(player.x,1550);}
  }
  function startScene(lines){currentLines=lines;dialogueIndex=0;player.vx=0;keys.left=false;keys.right=false;showCurrentLine()}
  function advanceDialogue(){if(dialogueIndex<0)return;dialogueIndex++;if(dialogueIndex>=currentLines.length){finishScene();return;}showCurrentLine()}
  function interact(){if(dialogueIndex>=0){advanceDialogue();return;}if(nearKeeper&&storyStage===0)startScene(intro)}
  function doJump(){if(running&&dialogueIndex<0&&player.grounded){player.vy=player.jump;player.grounded=false;player.jumpTime=0}}
  function doAttack(){if(running&&dialogueIndex<0&&player.attack<=0)player.attack=1}
  function update(dt){
    if(running&&dialogueIndex<0){
      const move=(keys.right?1:0)-(keys.left?1:0);player.vx=move*player.speed*(keys.sprint?1.55:1);
      if(move)player.facing=move;player.x+=player.vx*dt;player.vy+=.52*dt;player.y+=player.vy*dt;
      if(!player.grounded)player.jumpTime+=dt/60;
      if(player.y+player.h>=WORLD.ground){player.y=WORLD.ground-player.h;player.vy=0;player.grounded=true;player.jumpTime=0}
      player.x=Math.max(0,Math.min(WORLD.width-player.w,player.x));cameraX=Math.max(0,Math.min(WORLD.width-VIEW.width,player.x-360));
      nearKeeper=Math.abs((player.x+player.w/2)-(keeper.x+keeper.w/2))<90;
      if(storyStage===0)status.textContent=nearKeeper?"E · TALK TO EDRIC":"OBJECTIVE · FIND EDRIC";
      if(storyStage===1&&player.x>850){storyStage=1.5;startScene(squareScene)}
      if(storyStage===2&&player.x>1450){storyStage=2.5;startScene(alleyScene)}
      player.anim+=dt;if(player.attack>0){player.attack-=.14*dt;if(player.attack<=0)player.attack=0}
    }
    draw();
  }
  function loop(time){const dt=Math.min(2,(time-lastTime)/16.67||1);lastTime=time;update(dt);requestAnimationFrame(loop)}
  function begin(){startScreen.classList.add("hidden");running=true;status.textContent="OBJECTIVE · FIND EDRIC"}
  startButton.addEventListener("click",begin);
  window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowleft","arrowright"," ","arrowup"].includes(k))e.preventDefault();if(k==="arrowleft"||k==="a")keys.left=true;if(k==="arrowright"||k==="d")keys.right=true;if(k==="shift")keys.sprint=true;if(k===" "||k==="arrowup"||k==="w")doJump();if(k==="j"||k==="f")doAttack();if(k==="e"||k==="enter"){if(!running)begin();else interact()}});
  window.addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(k==="arrowleft"||k==="a")keys.left=false;if(k==="arrowright"||k==="d")keys.right=false;if(k==="shift")keys.sprint=false});
  document.querySelectorAll("[data-key]").forEach(b=>{const key=b.dataset.key;const down=e=>{e.preventDefault();if(key==="interact")interact();else if(key==="jump")doJump();else if(key==="attack")doAttack();else if(key==="sprint")keys.sprint=true;else keys[key]=true};const up=e=>{e.preventDefault();if(key!=="interact"&&key!=="jump"&&key!=="attack"){if(key==="sprint")keys.sprint=false;else keys[key]=false}};b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("pointerleave",up)});
  dialogueBox.addEventListener("click",advanceDialogue);draw();requestAnimationFrame(loop);
})();