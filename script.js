/* ------------------- GAME VARIABLES ------------------- */
const ROWS=6, COLS=7;
let board=[];
for(let r=0;r<ROWS;r++){ board[r]=Array(COLS).fill(null); }
let myColor=null;
let currentTurn="red";
let aiMode=false;
let conn=null;
let isHost=false;

/* ------------------- PEERJS SETUP ------------------- */
const peer = new Peer();
const hostBtn = document.getElementById("hostBtn");
const statusText = document.getElementById("status");

peer.on("open", id=>{
  document.getElementById("myId").innerText=id;
  hostBtn.disabled=false;
});

/* ------------------- HOST BUTTON ------------------- */
hostBtn.onclick = () => {
  isHost = true;
  myColor="red";
  currentTurn="red";
  statusText.innerText="Waiting for player...";
};

/* ------------------- JOIN BUTTON ------------------- */
document.getElementById("joinBtn").onclick = ()=>{
  const target = document.getElementById("joinInput").value.trim();
  if(!target) return alert("Enter Host ID");
  conn = peer.connect(target);
  conn.on("open", ()=>{
    myColor="yellow";
    currentTurn="red";
    statusText.innerText="Connected! Opponent's turn.";
    setupConn();
  });
};

/* ------------------- CONNECTION ------------------- */
peer.on("connection", connection=>{
  if(conn) connection.close();
  conn=connection;
  myColor="red";
  currentTurn="red";
  statusText.innerText="Player connected! Your turn.";
  setupConn();
});

/* ------------------- AI TOGGLE ------------------- */
document.getElementById("aiBtn").onclick = ()=>{
  aiMode=!aiMode;
  alert("AI mode " + (aiMode?"ON":"OFF"));
};

/* ------------------- BOARD RENDER ------------------- */
function renderBoard(){
  const b=document.getElementById("board");
  b.innerHTML="";
  for(let r=0;r<ROWS;r++){
    for(let c=0;c<COLS;c++){
      let cell=document.createElement("div");
      cell.className="cell";
      cell.onclick=()=>tryMove(c);
      if(board[r][c]){
        const piece=document.createElement("div");
        piece.className="piece " + board[r][c];
        cell.appendChild(piece);
      }
      b.appendChild(cell);
    }
  }
}

/* ------------------- MOVE FUNCTIONS ------------------- */
function dropPiece(color,col){
  for(let r=ROWS-1;r>=0;r--){
    if(!board[r][col]){
      board[r][col]=color;
      return r;
    }
  }
  return -1;
}

function tryMove(col, isAI=false){
  if(!isAI && myColor && currentTurn!==myColor) return;

  const colorToDrop = isAI ? "yellow" : (myColor||"red");
  const row = dropPiece(colorToDrop, col);
  if(row===-1) return;

  renderBoard();

  if(conn && !isAI && myColor) conn.send({move:col});
  if(checkWin(row,col,colorToDrop)) return winAnimation(colorToDrop);

  currentTurn = currentTurn==="red"?"yellow":"red";
  updateStatus();

  // AI move
  if(aiMode && currentTurn==="yellow" && (!myColor || myColor==="red")){
    setTimeout(()=>{
      const aiCol = getSmartAIMove();
      tryMove(aiCol, true);
    }, 400);
  }
}

/* ------------------- UPDATE STATUS ------------------- */
function updateStatus(){
  if(checkBoardFull()) {
    statusText.innerText = "Draw!";
    return;
  }
  if(!myColor) statusText.innerText = "Waiting...";
  else statusText.innerText = (currentTurn===myColor ? "Your turn" : "Opponent's turn");
}

function checkBoardFull(){
  return board[0].every(c => c !== null);
}

/* ------------------- SMART AI ------------------- */
function getSmartAIMove(){
  const valid=[];
  for(let c=0;c<COLS;c++) if(!board[0][c]) valid.push(c);

  // 1️⃣ AI winning move
  for(const c of valid){
    const tempRow = dropPiece("yellow", c);
    if(checkWin(tempRow, c, "yellow")) {
      board[tempRow][c]=null;
      return c;
    }
    board[tempRow][c]=null;
  }

  // 2️⃣ Block human win
  for(const c of valid){
    const tempRow = dropPiece("red", c);
    if(checkWin(tempRow, c, "red")) {
      board[tempRow][c]=null;
      return c;
    }
    board[tempRow][c]=null;
  }

  // 3️⃣ Random
  return valid[Math.floor(Math.random()*valid.length)];
}

/* ------------------- WIN CHECK ------------------- */
function checkWin(r,c,color){
  return checkDir(r,c,0,1,color) || checkDir(r,c,1,0,color)
      || checkDir(r,c,1,1,color) || checkDir(r,c,1,-1,color);
}
function checkDir(r,c,dr,dc,color){
  let count=1;
  for(let i=1;i<4;i++){
    let nr=r+dr*i,nc=c+dc*i;
    if(nr<0||nr>=ROWS||nc<0||nc>=COLS||board[nr][nc]!==color) break;
    count++;
  }
  for(let i=1;i<4;i++){
    let nr=r-dr*i,nc=c-dc*i;
    if(nr<0||nr>=ROWS||nc<0||nc>=COLS||board[nr][nc]!==color) break;
    count++;
  }
  return count>=4;
}

/* ------------------- WIN ANIMATION ------------------- */
function winAnimation(color){
  statusText.innerText=color.toUpperCase()+" WINS!";
  document.querySelectorAll(".piece."+color).forEach(p=>{
    p.style.boxShadow="0 0 25px 10px #00ffff";
  });
  triggerConfetti(); // Confetti
}

/* ------------------- CONNECTION HANDLER ------------------- */
function setupConn(){
  conn.on("data",data=>{
    if(data.move!==undefined){
      dropPiece(myColor==="red"?"yellow":"red",data.move);
      renderBoard();
      currentTurn = currentTurn==="red"?"yellow":"red";
      updateStatus();
    }
  });
}

/* ------------------- CONFETTI ------------------- */
const confettiCanvas = document.getElementById('confetti');
const ctx = confettiCanvas.getContext('2d');
let confettiParticles = [];

function resizeConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeConfetti);
resizeConfetti();

function createConfetti() {
  for(let i=0;i<150;i++){
    confettiParticles.push({
      x: Math.random()*confettiCanvas.width,
      y: Math.random()*confettiCanvas.height - confettiCanvas.height,
      r: Math.random()*6 + 4,
      d: Math.random()*20 + 10,
      color: `hsl(${Math.random()*360}, 100%, 50%)`,
      tilt: Math.random()*10 - 10,
      tiltAngleIncrement: Math.random()*0.07 + 0.05,
      tiltAngle: 0
    });
  }
}

function drawConfetti() {
  ctx.clearRect(0,0,confettiCanvas.width,confettiCanvas.height);
  for(let i=0;i<confettiParticles.length;i++){
    let p = confettiParticles[i];
    ctx.beginPath();
    ctx.lineWidth = p.r/2;
    ctx.strokeStyle = p.color;
    ctx.moveTo(p.x + p.tilt + p.r/4, p.y);
    ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r/4);
    ctx.stroke();
    p.tiltAngle += p.tiltAngleIncrement;
    p.y += (Math.cos(p.d) + 3 + p.r/2)/2;
    p.x += Math.sin(p.d);
  }
  confettiParticles = confettiParticles.filter(p => p.y < confettiCanvas.height + 20);
  if(confettiParticles.length>0) requestAnimationFrame(drawConfetti);
}

function triggerConfetti(){
  confettiParticles=[];
  createConfetti();
  drawConfetti();
}

/* ------------------- INITIAL RENDER ------------------- */
renderBoard();
updateStatus();