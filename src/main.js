(() => {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: false });
  const startScreen = document.getElementById("start-screen");
  const startButton = document.getElementById("start-button");
  const continueButton = document.getElementById("continue-button");
  const dialogueBox = document.getElementById("dialogue");
  const speakerLabel = document.getElementById("speaker");
  const dialogueText = document.getElementById("dialogue-text");
  const locationLabel = document.getElementById("location-name");
  const objectiveTitle = document.getElementById("objective-title");
  const objectiveText = document.getElementById("objective-text");
  const status = document.getElementById("status");
  const pauseButton = document.getElementById("pause-button");
  const pauseScreen = document.getElementById("pause-screen");
  const resumeButton = document.getElementById("resume-button");
  const saveQuitButton = document.getElementById("save-quit-button");
  const toast = document.getElementById("toast");
  const trainingCounter = document.getElementById("training-counter");
  const interactionHint = document.getElementById("interaction-hint");

  const W = 960;
  const H = 540;
  const GROUND = 430;
  const WORLD_WIDTH = 3200;
  const SAVE_KEY = "tlr-save-v2";
  const player = {
    x: 125, y: GROUND - 44, w: 30, h: 44,
    vx: 0, vy: 0, speed: 3.15, jumpPower: -10.8,
    grounded: true, facing: 1, anim: 0,
    attackTime: 0, attackCooldown: 0, invulnerable: 0
  };
  const edric = { x: 390, y: GROUND - 52, w: 28, h: 52, atChapel: false };
  const dummy = { x: 2960, hits: 0, shake: 0, flash: 0 };
  const input = { left: false, right: false, sprint: false };
  const sprite = new Image();
  let spriteReady = false;
  sprite.onload = () => { spriteReady = true; };
  sprite.onerror = () => { spriteReady = false; };
  sprite.src = "assets/caelan-8x8.png";

  let cameraX = 0;
  let gameMode = "title";
  let storyStage = 0;
  let dialogueIndex = -1;
  let dialogueLines = [];
  let dialogueCallback = null;
  let nearEdric = false;
  let nearDummy = false;
  let currentLocation = "";
  let lastFrame = 0;
  let playTime = 0;
  let toastTimer = 0;
  let savedData = null;
  let optionalNoteFound = false;
  let trainingHits = 0;
  let lastCheckpoint = 130;

  const props = [
    { x: 1740, type: "crate", w: 62, h: 44 },
    { x: 2020, type: "crate", w: 68, h: 48 },
    { x: 2135, type: "barrel", w: 34, h: 42 }
  ];
  const collectible = { x: 1880, found: false };
  const clouds = Array.from({ length: 8 }, (_, i) => ({
    x: i * 240 + 30, y: 62 + (i % 3) * 27, w: 75 + (i % 4) * 20
  }));

  const scenes = {
    intro: [
      ["EDRIC", "Caelan. Come here for a moment."],
      ["CAELAN", "What is it? Are we going to the market?"],
      ["EDRIC", "Not today. The Royal Selection begins at the square."],
      ["CAELAN", "The soldiers are taking the children again?"],
      ["EDRIC", "Stay close to me. And whatever happens, remember who you are."]
    ],
    selection: [
      ["NARRATOR", "The village square is crowded. Children stand in silent rows while their families wait behind the soldiers."],
      ["ROYAL SOLDIER", "By decree of House Veyrath, every child must answer the Royal Selection."],
      ["CAELAN", "Edric... why are they separating the families?"],
      ["EDRIC", "Do not wander away. Stay beside me."],
      ["NARRATOR", "Names are called. Each child is led toward the keep while the crowd is ordered to remain silent."],
      ["ROYAL SOLDIER", "You. Boy in the red cloak. Step forward."],
      ["CAELAN", "Me? I didn't do anything."],
      ["EDRIC", "Caelan, listen carefully. Whatever happens, do not tell them your family name."]
    ],
    escape: [
      ["NARRATOR", "Edric notices two soldiers comparing a small paper with Caelan's face."],
      ["EDRIC", "When I tell you, run. Do not look back."],
      ["CAELAN", "But what about the other children?"],
      ["EDRIC", "I know. I am sorry."],
      ["NARRATOR", "Edric leads Caelan through a narrow alley as the bells of Varethis begin to ring."],
      ["CAELAN", "Where are we going?"],
      ["EDRIC", "Somewhere they cannot find you. I will explain everything when it is safe."]
    ],
    chapel: [
      ["NARRATOR", "Beyond the last houses stands an abandoned chapel, almost swallowed by ivy and darkness."],
      ["CAELAN", "Nobody comes here anymore."],
      ["EDRIC", "That is why it is safe. For tonight, at least."],
      ["CAELAN", "Were you hiding this place from me?"],
      ["EDRIC", "I was keeping it for a day when we had no other choice."],
      ["CAELAN", "Why are the soldiers looking for me?"],
      ["EDRIC", "I cannot answer that yet. There are things I promised to protect."],
      ["NARRATOR", "Edric places a small wrapped bundle on the chapel steps. He does not explain what is inside."]
    ],
    training: [
      ["EDRIC", "You need to know how to protect yourself. We will start with something simple."],
      ["CAELAN", "A sword? Am I going to become a soldier?"],
      ["EDRIC", "No. This is a wooden practice blade. It is for keeping danger away, never for proving your strength."],
      ["CAELAN", "I can do that."],
      ["EDRIC", "Show me three careful strikes against the practice post. Find your balance first."]
    ],
    trainingDone: [
      ["EDRIC", "That is enough. Your arms are tired, but you kept your balance."],
      ["CAELAN", "Can we do it again tomorrow?"],
      ["EDRIC", "Tomorrow, if the road is quiet."],
      ["NARRATOR", "For the first time that night, Edric allows himself to look relieved."]
    ],
    finale: [
      ["CAELAN", "Edric... were my parents soldiers too?"],
      ["EDRIC", "I do not know what they were. I only know that someone wanted you safe."],
      ["CAELAN", "Who?"],
      ["EDRIC", "One day, when the truth will not put you in danger."],
      ["CAELAN", "And until then?"],
      ["EDRIC", "Until then, you are Caelan. That is enough."],
      ["NARRATOR", "Outside, the bells of Varethis fade into the distance. The kingdom has not forgotten the boy. But tonight, he is beyond its reach."],
      ["CHAPTER END", "PROLOGUE — THE BOY WITHOUT A NAME"]
    ]
  };

  function setObjective(title, detail) {
    if (objectiveTitle) objectiveTitle.textContent = title;
    if (objectiveText) objectiveText.textContent = detail;
  }

  function notify(message) {
    toast.textContent = message;
    toast.classList.remove("hidden");
    toastTimer = 1900;
  }

  function storeSave() {
    const data = {
      version: 2, stage: storyStage, x: player.x,
      trainingHits: trainingHits, noteFound: optionalNoteFound,
      playTime: playTime, checkpoint: lastCheckpoint
    };
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      savedData = data;
      return true;
    } catch (error) {
      console.warn("Save unavailable:", error);
      return false;
    }
  }

  function readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== 2 || !Number.isFinite(data.x)) return null;
      return data;
    } catch (error) {
      return null;
    }
  }

  function applySave(data) {
    storyStage = Math.max(0, Math.min(9, Number(data.stage) || 0));
    player.x = Math.max(0, Math.min(WORLD_WIDTH - player.w, Number(data.x) || 125));
    player.y = GROUND - player.h;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    trainingHits = Math.max(0, Math.min(3, Number(data.trainingHits) || 0));
    dummy.hits = trainingHits;
    optionalNoteFound = !!data.noteFound;
    collectible.found = optionalNoteFound;
    playTime = Number(data.playTime) || 0;
    lastCheckpoint = Number(data.checkpoint) || 130;
    edric.x = storyStage >= 5 ? 2700 : 390;
    edric.atChapel = storyStage >= 5;
    updateObjectiveForStage();
    updateHud();
  }

  function newGame() {
    storyStage = 0;
    player.x = 125;
    player.y = GROUND - player.h;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.facing = 1;
    player.anim = 0;
    player.attackTime = 0;
    trainingHits = 0;
    dummy.hits = 0;
    optionalNoteFound = false;
    collectible.found = false;
    playTime = 0;
    lastCheckpoint = 125;
    cameraX = 0;
    storeSave();
    updateObjectiveForStage();
    gameMode = "play";
    startScreen.classList.add("hidden");
    notify("THE VILLAGE OF VARETHIS");
  }

  function continueGame() {
    const data = readSave();
    if (!data) return newGame();
    applySave(data);
    gameMode = "play";
    startScreen.classList.add("hidden");
    notify("Progress loaded");
  }

  function updateObjectiveForStage() {
    if (storyStage === 0) setObjective("Find Edric", "He is waiting near the old well.");
    else if (storyStage === 1) setObjective("Follow Edric", "Head east toward the village square.");
    else if (storyStage === 2) setObjective("Reach the back alley", "Stay close to Edric and leave the square.");
    else if (storyStage === 3) setObjective("Cross the old alley", "Jump over the abandoned crates and reach the chapel road.");
    else if (storyStage === 4) setObjective("Find the hidden chapel", "Follow the path beyond the last houses.");
    else if (storyStage === 5) setObjective("Speak with Edric", "He has something important to show you.");
    else if (storyStage === 6) setObjective("Practice with the wooden sword", "Strike the training post three times. " + trainingHits + "/3");
    else if (storyStage === 7) setObjective("Training complete", "Speak with Edric once more.");
    else if (storyStage === 8) setObjective("Speak with Edric", "Ask him about your family.");
    else setObjective("Prologue complete", "The boy without a name — chapter finished.");
  }

  function updateHud() {
    const x = player.x;
    let place = "THE FORGOTTEN VILLAGE";
    if (x >= 850 && x < 1600) place = "THE ROYAL SQUARE";
    else if (x >= 1600 && x < 2380) place = "THE OLD ALLEY";
    else if (x >= 2380) place = "THE HIDDEN CHAPEL";
    if (place !== currentLocation) {
      currentLocation = place;
      locationLabel.textContent = place;
    }
    if (status) status.textContent = storyStage >= 9 ? "CHAPTER COMPLETE" : "YEAR 8 · PROLOGUE";
    trainingCounter.textContent = trainingHits + " / 3";
    trainingCounter.classList.toggle("hidden", storyStage !== 6);
    if (interactionHint) {
      const showHint = gameMode === "play" && (nearEdric && [0,5,7].includes(storyStage) || nearCollectible && !optionalNoteFound);
      interactionHint.textContent = nearEdric ? "PRESS E TO TALK" : "PRESS E TO EXAMINE";
      interactionHint.classList.toggle("hidden", !showHint);
    }
  }

  function startDialogue(lines, after) {
    dialogueLines = lines;
    dialogueIndex = 0;
    dialogueCallback = typeof after === "function" ? after : null;
    gameMode = "dialogue";
    input.left = false;
    input.right = false;
    showDialogueLine();
  }

  function showDialogueLine() {
    const line = dialogueLines[dialogueIndex];
    speakerLabel.textContent = line[0];
    dialogueText.textContent = line[1];
    dialogueBox.classList.remove("hidden");
    if (interactionHint) interactionHint.classList.add("hidden");
  }

  function advanceDialogue() {
    if (gameMode !== "dialogue") return;
    dialogueIndex += 1;
    if (dialogueIndex < dialogueLines.length) {
      showDialogueLine();
      return;
    }
    dialogueBox.classList.add("hidden");
    gameMode = "play";
    const callback = dialogueCallback;
    dialogueCallback = null;
    if (callback) callback();
    storeSave();
    updateObjectiveForStage();
    updateHud();
  }

  function completeStage(stage, message) {
    storyStage = stage;
    updateObjectiveForStage();
    storeSave();
    if (message) notify(message);
  }

  function interact() {
    if (gameMode === "dialogue") {
      advanceDialogue();
      return;
    }
    if (gameMode !== "play") return;

    if (nearEdric && storyStage === 0) {
      startDialogue(scenes.intro, () => {
        completeStage(1, "Edric: Follow me.");
        lastCheckpoint = 500;
        storeSave();
      });
      return;
    }
    if (nearEdric && (storyStage === 5 || storyStage === 7)) {
      if (storyStage === 5) {
        startDialogue(scenes.training, () => {
          completeStage(6, "Training begins");
          dummy.hits = 0;
          trainingHits = 0;
          storeSave();
        });
      } else {
        startDialogue(scenes.finale, () => {
          completeStage(9, "PROLOGUE COMPLETE");
          lastCheckpoint = player.x;
          storeSave();
        });
      }
      return;
    }
    if (nearDummy && storyStage === 6) {
      notify("Press the sword button to strike the practice post.");
      return;
    }
    if (nearCollectible && !optionalNoteFound) {
      optionalNoteFound = true;
      collectible.found = true;
      notify("Found: a folded village notice");
      storeSave();
      return;
    }
  }

  function jump() {
    if (gameMode !== "play" || !player.grounded) return;
    player.vy = player.jumpPower;
    player.grounded = false;
  }

  function attack() {
    if (gameMode !== "play" || player.attackCooldown > 0) return;
    player.attackTime = 0.34;
    player.attackCooldown = 0.48;
    if (storyStage === 6 && nearDummy) {
      trainingHits += 1;
      dummy.hits = trainingHits;
      dummy.shake = 12;
      dummy.flash = 10;
      objectiveText.textContent = "Strike the training post three times. " + trainingHits + "/3";
      notify("Practice strike " + trainingHits + " / 3");
      storeSave();
      if (trainingHits >= 3) {
        setTimeout(() => {
          if (gameMode === "play" && storyStage === 6) {
            startDialogue(scenes.trainingDone, () => completeStage(7, "Training finished"));
          }
        }, 420);
      }
    } else if (storyStage !== 6) {
      notify("There is nothing to strike here.");
    }
  }

  function pauseGame() {
    if (gameMode === "dialogue") return;
    if (gameMode === "play") {
      gameMode = "pause";
      pauseScreen.classList.remove("hidden");
      storeSave();
    }
  }

  function resumeGame() {
    if (gameMode !== "pause") return;
    gameMode = "play";
    pauseScreen.classList.add("hidden");
  }

  function saveAndExit() {
    storeSave();
    gameMode = "title";
    pauseScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    continueButton.classList.remove("hidden");
    notify("Progress saved");
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function polygon(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  function drawLantern(x, y, glow) {
    const sx = x - cameraX;
    const g = ctx.createRadialGradient(sx, y, 2, sx, y, glow);
    g.addColorStop(0, "rgba(225,174,103,.30)");
    g.addColorStop(1, "rgba(225,174,103,0)");
    ctx.fillStyle = g;
    ctx.fillRect(sx - glow, y - glow, glow * 2, glow * 2);
    rect(sx - 2, y, 4, 15, "#5d4733");
    rect(sx - 5, y - 5, 10, 8, "#d5a45f");
    rect(sx - 2, y - 3, 4, 4, "#fff0ba");
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#171923");
    sky.addColorStop(0.55, "#302a35");
    sky.addColorStop(1, "#55413b");
    rect(0, 0, W, H, sky);

    ctx.fillStyle = "rgba(214,199,168,.68)";
    ctx.beginPath();
    ctx.arc(760 - cameraX * .08, 92, 31, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 10; i++) {
      const x = i * 180 - (cameraX * .17 % 180);
      polygon([[x - 35, 345], [x + 60, 225 + (i % 3) * 23], [x + 170, 345]], i % 2 ? "#302b39" : "#282632");
    }

    // The Veyrath keep watches over every district.
    const castleX = 1080 - cameraX * .32;
    rect(castleX, 190, 240, 245, "#1a1a23");
    rect(castleX + 24, 125, 48, 72, "#1a1a23");
    rect(castleX + 166, 105, 48, 92, "#1a1a23");
    polygon([[castleX + 12, 127], [castleX + 48, 78], [castleX + 84, 127]], "#15151d");
    polygon([[castleX + 154, 108], [castleX + 190, 56], [castleX + 226, 108]], "#15151d");
    for (let i = 0; i < 6; i++) rect(castleX + 18 + i * 36, 268, 12, 28, "#96714b");

    clouds.forEach(cloud => {
      const x = (cloud.x - cameraX * .07 + 1400) % 1400 - 150;
      rect(x, cloud.y, cloud.w, 5, "#6b6670");
      rect(x + 12, cloud.y - 5, cloud.w * .5, 5, "#6b6670");
    });
  }

  function drawVillage() {
    const houses = [65, 305, 555, 755];
    houses.forEach((wx, i) => {
      const x = wx - cameraX * .98;
      rect(x + 5, 330, 120, 100, i % 2 ? "#29262d" : "#302930");
      polygon([[x - 12, 332], [x + 64, 270], [x + 138, 332]], "#18171e");
      rect(x + 49, 374, 28, 56, "#111117");
      rect(x + 18, 352, 16, 18, "#a77c4d");
      rect(x + 95, 352, 13, 17, "#9b744b");
      rect(x + 12, 325, 110, 4, "#574337");
    });
    drawLantern(265, 330, 90);
    drawLantern(710, 327, 80);
  }

  function drawSquare() {
    const x = 920 - cameraX;
    rect(x, 330, 660, 100, "#2a272d");
    for (let i = 0; i < 5; i++) {
      const px = x + 75 + i * 120;
      rect(px, 290, 18, 140, "#19191f");
      polygon([[px - 15, 290], [px + 9, 260], [px + 32, 290]], "#19191f");
    }
    rect(x + 270, 300, 150, 130, "#28232a");
    rect(x + 290, 275, 110, 30, "#493a34");
    rect(x + 310, 242, 70, 33, "#65483a");
    for (let i = 0; i < 4; i++) rect(x + 295 + i * 33, 310, 9, 18, "#b38a57");
    polygon([[x + 330, 241], [x + 345, 212], [x + 360, 241]], "#8b6b4c");
    for (let i = 0; i < 5; i++) {
      rect(x + 30 + i * 120, 348, 70, 6, "#57453a");
    }
    drawLantern(990, 320, 110);
    drawLantern(1490, 320, 110);
    // Veyrath banners
    for (let i = 0; i < 3; i++) {
      const bx = x + 190 + i * 170;
      rect(bx, 168, 5, 105, "#6e573e");
      polygon([[bx + 5, 174], [bx + 45, 182], [bx + 45, 224], [bx + 5, 215]], "#763b39");
      rect(bx + 21, 186, 8, 18, "#c4a06d");
    }
  }

  function drawAlley() {
    const walls = [1640, 1850, 2110, 2290];
    walls.forEach((wx, i) => {
      const x = wx - cameraX;
      rect(x, 285 + (i % 2) * 18, 140, 145, i % 2 ? "#27252c" : "#211f26");
      rect(x + 12, 302 + (i % 2) * 18, 116, 4, "#57463d");
      rect(x + 43, 348, 36, 82, "#15151b");
      rect(x + 95, 316, 13, 15, "#a77c4d");
    });
    drawLantern(1690, 292, 90);
    drawLantern(2160, 290, 90);
    props.forEach(prop => {
      const x = prop.x - cameraX;
      if (x < -120 || x > W + 120) return;
      if (prop.type === "crate") {
        rect(x, GROUND - prop.h, prop.w, prop.h, "#654a36");
        rect(x + 5, GROUND - prop.h + 5, prop.w - 10, prop.h - 10, "#8a6343");
        ctx.strokeStyle = "#3d3028"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x + 8, GROUND - prop.h + 8); ctx.lineTo(x + prop.w - 8, GROUND - 8); ctx.moveTo(x + prop.w - 8, GROUND - prop.h + 8); ctx.lineTo(x + 8, GROUND - 8); ctx.stroke();
      } else {
        ctx.fillStyle = "#76503a"; ctx.beginPath(); ctx.ellipse(x + 17, GROUND - 21, 16, 21, 0, 0, Math.PI * 2); ctx.fill();
        rect(x + 3, GROUND - 24, 28, 5, "#3d3028");
      }
    });
    if (!optionalNoteFound) {
      const nx = collectible.x - cameraX;
      rect(nx - 7, GROUND - 7, 14, 8, "#d0c3a1");
      rect(nx - 4, GROUND - 9, 8, 2, "#f0e4c9");
    }
  }

  function drawChapel() {
    const x = 2430 - cameraX;
    rect(x, 270, 380, 160, "#29252b");
    rect(x + 45, 208, 280, 65, "#25222a");
    polygon([[x + 22, 210], [x + 185, 82], [x + 348, 210]], "#211f27");
    rect(x + 154, 280, 64, 150, "#111117");
    rect(x + 166, 295, 40, 135, "#090a0f");
    rect(x + 78, 300, 24, 34, "#a17d55");
    rect(x + 275, 300, 24, 34, "#a17d55");
    for (let i = 0; i < 8; i++) {
      const vx = x + 10 + i * 47;
      rect(vx, 190 - (i % 3) * 10, 8, 70, "#3d533d");
      rect(vx - 5, 205 - (i % 3) * 10, 18, 14, "#455c42");
    }
    drawLantern(2490, 280, 95);
    drawLantern(2785, 280, 100);
    // A small training space in the courtyard.
    rect(2880 - cameraX, 390, 185, 7, "#76614a");
    const dx = dummy.x - cameraX + dummy.shake;
    rect(dx - 4, GROUND - 68, 8, 68, "#674a34");
    rect(dx - 22, GROUND - 70, 44, 9, "#8b6a49");
    rect(dx - 14, GROUND - 91, 28, 23, "#76543a");
    rect(dx - 8, GROUND - 86, 16, 12, "#99734b");
    rect(dx - 22, GROUND - 100, 44, 7, "#523a2d");
    if (dummy.flash > 0) {
      ctx.fillStyle = "rgba(255,220,160,.7)";
      ctx.beginPath(); ctx.arc(dx, GROUND - 78, 27, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
      rect(dx - 12 + i * 12, GROUND - 115, 4, 7, i < trainingHits ? "#d9b36e" : "#4e443b");
    }
  }

  function drawGround() {
    rect(0, GROUND, W, H - GROUND, "#3b302d");
    rect(0, GROUND, W, 5, "#927453");
    for (let x = -cameraX % 48; x < W + 48; x += 48) {
      rect(x, GROUND + 25, 24, 3, "#292629");
      rect(x + 12, GROUND + 63, 18, 3, "#292629");
      rect(x + 5, GROUND + 7, 2, 5, "#657052");
    }
    for (let i = 0; i < 35; i++) {
      const x = (i * 39 - cameraX * .92 % 39);
      rect(x, GROUND + 8 + (i % 3) * 3, 2, 4, "#657052");
    }
  }

  function drawEdric() {
    const x = Math.round(edric.x - cameraX);
    const y = edric.y;
    ctx.fillStyle = "rgba(0,0,0,.38)";
    ctx.beginPath(); ctx.ellipse(x + 14, GROUND + 2, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    rect(x + 5, y + 18, 22, 25, "#51443c");
    rect(x + 2, y + 20, 6, 19, "#6a5849");
    rect(x + 23, y + 20, 6, 18, "#6a5849");
    rect(x + 8, y + 5, 17, 16, "#b88e70");
    rect(x + 6, y + 2, 20, 8, "#77706a");
    rect(x + 5, y + 7, 4, 8, "#77706a");
    rect(x + 7, y + 42, 9, 11, "#24232a");
    rect(x + 18, y + 42, 9, 11, "#24232a");
    if (nearEdric && gameMode === "play") {
      ctx.fillStyle = "#e7ce9d";
      ctx.font = "bold 15px Arial";
      ctx.fillText("E", x + 10, y - 15);
    }
  }

  function drawCaelan() {
    const x = Math.round(player.x - cameraX);
    const baseY = GROUND;
    let row = 3;
    let frame = Math.floor(player.anim * .12) % 4;
    const moving = Math.abs(player.vx) > .1 && player.grounded;
    if (player.attackTime > 0) {
      row = 4;
      frame = Math.min(3, Math.floor((.34 - player.attackTime) * 12));
    } else if (!player.grounded) {
      row = 2;
      frame = player.vy < -1 ? 2 : (player.vy < 2 ? 4 : 6);
    } else if (moving && input.sprint) {
      row = 0;
      frame = Math.floor(player.anim * .28) % 8;
    } else if (moving) {
      row = 1;
      frame = Math.floor(player.anim * .18) % 8;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0) ctx.globalAlpha = .55;
    if (spriteReady) {
      if (player.facing < 0) {
        ctx.translate(x + 44, 0);
        ctx.scale(-1, 1);
        ctx.translate(-(x + 44), 0);
      }
      ctx.drawImage(sprite, frame * 32, row * 32, 32, 32, x - 27, baseY - 84, 88, 88);
    } else {
      rect(x - 11, baseY - 48, 28, 30, "#71433b");
      rect(x - 8, baseY - 67, 24, 22, "#302522");
      rect(x - 7, baseY - 40, 9, 12, "#27242a");
      rect(x + 8, baseY - 40, 9, 12, "#27242a");
    }
    ctx.restore();
  }

  function drawWorld() {
    drawBackground();
    drawVillage();
    drawSquare();
    drawAlley();
    drawChapel();
    drawGround();
    drawEdric();
    drawCaelan();
    const shade = ctx.createLinearGradient(0, 0, 0, H);
    shade.addColorStop(0, "rgba(0,0,0,.16)");
    shade.addColorStop(.55, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,.28)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, W, H);
  }

  function nearCollectibleCheck() {
    nearCollectible = !optionalNoteFound && Math.abs(player.x - collectible.x) < 58;
  }

  let nearCollectible = false;
  function nearInteractions() {
    nearEdric = Math.abs((player.x + player.w / 2) - (edric.x + edric.w / 2)) < 76;
    nearDummy = Math.abs(player.x - dummy.x) < 105 && player.y + player.h >= GROUND - 5;
    nearCollectibleCheck();
  }

  function canMoveTo(nextX) {
    const left = nextX;
    const right = nextX + player.w;
    for (const prop of props) {
      const top = GROUND - prop.h;
      const overlapsX = right > prop.x && left < prop.x + prop.w;
      const feet = player.y + player.h;
      if (overlapsX && feet > top + 4) return false;
    }
    return true;
  }

  function triggerStory() {
    if (gameMode !== "play" || dialogueIndex >= 0) return;
    if (storyStage === 1 && player.x >= 900) {
      startDialogue(scenes.selection, () => {
        edric.x = 1430;
        lastCheckpoint = 930;
        completeStage(2, "The square is sealed. Find the back alley.");
      });
    } else if (storyStage === 2 && player.x >= 1550) {
      startDialogue(scenes.escape, () => {
        edric.x = 1800;
        lastCheckpoint = 1600;
        completeStage(3, "Escape through the old alley.");
      });
    } else if (storyStage === 3 && player.x >= 2360) {
      startDialogue(scenes.chapel, () => {
        edric.x = 2700;
        edric.atChapel = true;
        completeStage(5, "A place to hide — for now.");
        player.x = Math.max(player.x, 2470);
        lastCheckpoint = 2470;
        storeSave();
      });
    }
  }

  function update(dt) {
    if (gameMode === "play") {
      playTime += dt / 60;
      const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      player.vx = move * player.speed * (input.sprint ? 1.55 : 1);
      if (move !== 0) player.facing = move;
      const nextX = Math.max(0, Math.min(WORLD_WIDTH - player.w, player.x + player.vx * dt));
      if (canMoveTo(nextX)) player.x = nextX;
      else player.vx = 0;

      player.vy += .52 * dt;
      player.y += player.vy * dt;
      if (player.y + player.h >= GROUND) {
        player.y = GROUND - player.h;
        player.vy = 0;
        player.grounded = true;
      } else {
        player.grounded = false;
      }

      if (player.attackTime > 0) player.attackTime = Math.max(0, player.attackTime - dt / 60);
      if (player.attackCooldown > 0) player.attackCooldown = Math.max(0, player.attackCooldown - dt / 60);
      if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt / 60);
      player.anim += dt;
      if (dummy.shake > 0) dummy.shake = Math.max(0, dummy.shake - dt);
      if (dummy.flash > 0) dummy.flash = Math.max(0, dummy.flash - dt);

      cameraX += (Math.max(0, Math.min(WORLD_WIDTH - W, player.x - 410)) - cameraX) * .13;
      nearInteractions();
      triggerStory();

      if (storyStage === 4 && nearEdric) setObjective("Speak with Edric", "He has something important to show you.");
      if (storyStage === 6 && nearDummy) setObjective("Practice with the wooden sword", "Strike the training post three times. " + trainingHits + "/3");
      updateHud();
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) toast.classList.add("hidden");
      }
      if (Math.floor(playTime) % 12 === 0 && playTime > 0) {
        if (Math.floor(playTime) !== Math.floor(playTime - dt / 60)) storeSave();
      }
    }

    drawWorld();
  }

  function frame(time) {
    const dt = Math.min(2.1, Math.max(.35, (time - lastFrame) / 16.667 || 1));
    lastFrame = time;
    update(dt);
    requestAnimationFrame(frame);
  }

  startButton.addEventListener("click", newGame);
  continueButton.addEventListener("click", continueGame);
  pauseButton.addEventListener("click", pauseGame);
  resumeButton.addEventListener("click", resumeGame);
  saveQuitButton.addEventListener("click", saveAndExit);
  dialogueBox.addEventListener("click", advanceDialogue);

  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", " ", "arrowup"].includes(key)) event.preventDefault();
    if (key === "escape" || key === "p") { pauseGame(); return; }
    if (key === "a" || key === "arrowleft") input.left = true;
    if (key === "d" || key === "arrowright") input.right = true;
    if (key === "shift") input.sprint = true;
    if ((key === " " || key === "w" || key === "arrowup") && !event.repeat) jump();
    if ((key === "j" || key === "f") && !event.repeat) attack();
    if ((key === "e" || key === "enter") && !event.repeat) {
      if (gameMode === "title") continueButton.classList.contains("hidden") ? newGame() : continueGame();
      else interact();
    }
  });

  window.addEventListener("keyup", event => {
    const key = event.key.toLowerCase();
    if (key === "a" || key === "arrowleft") input.left = false;
    if (key === "d" || key === "arrowright") input.right = false;
    if (key === "shift") input.sprint = false;
  });

  document.querySelectorAll("[data-key]").forEach(button => {
    const key = button.dataset.key;
    const down = event => {
      event.preventDefault();
      if (key === "interact") interact();
      else if (key === "jump") jump();
      else if (key === "attack") attack();
      else if (key === "pause") pauseGame();
      else if (key === "sprint") input.sprint = true;
      else input[key] = true;
    };
    const up = event => {
      event.preventDefault();
      if (key === "left" || key === "right") input[key] = false;
      if (key === "sprint") input.sprint = false;
    };
    button.addEventListener("pointerdown", down);
    button.addEventListener("pointerup", up);
    button.addEventListener("pointercancel", up);
    button.addEventListener("pointerleave", up);
  });

  window.addEventListener("pagehide", storeSave);
  const existing = readSave();
  if (existing && existing.stage > 0) {
    savedData = existing;
    continueButton.classList.remove("hidden");
  }
  updateObjectiveForStage();
  updateHud();
  drawWorld();
  requestAnimationFrame(frame);
})();