'use strict';
const N=15, dirs=[[1,0],[0,1],[1,1],[1,-1]], $=id=>document.getElementById(id);
const canvas=$('board'),ctx=canvas.getContext('2d'),pad=30,step=540/14;
let board,turn,mode,ended,last,timer,clockTimer,deadline,history=[],aiColor=2,limit=0,winningLine=null,animationStart=0,animationFrame=0;
function inside(r,c){return r>=0&&c>=0&&r<N&&c<N;}
function win(r,c,p){return dirs.some(([dr,dc])=>{let n=1;for(const s of [-1,1]){let a=r+s*dr,b=c+s*dc;while(inside(a,b)&&board[a][b]===p){n++;a+=s*dr;b+=s*dc;}}return n>=5;});}
function findWinningLine(r,c,p){for(const [dr,dc] of dirs){let a=r,b=c,x=r,y=c;while(inside(a-dr,b-dc)&&board[a-dr][b-dc]===p){a-=dr;b-=dc;}while(inside(x+dr,y+dc)&&board[x+dr][y+dc]===p){x+=dr;y+=dc;}if(Math.max(Math.abs(x-a),Math.abs(y-b))+1>=5)return [[a,b],[x,y]];}return null;}
function draw(){cancelAnimationFrame(animationFrame);const width=canvas.getBoundingClientRect().width;if(!width||!board)return;const size=Math.max(1,Math.round(width*(window.devicePixelRatio||1)));if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size;}ctx.setTransform(size/600,0,0,size/600,0,0);ctx.clearRect(0,0,600,600);const dark=settings.theme==='dark';ctx.strokeStyle=dark?'#d7b681':'#705538';ctx.lineWidth=1.4;for(let i=0;i<N;i++){let x=pad+i*step;ctx.beginPath();ctx.moveTo(x,pad);ctx.lineTo(x,600-pad);ctx.moveTo(pad,x);ctx.lineTo(600-pad,x);ctx.stroke();}ctx.fillStyle=dark?'#d7b681':'#705538';for(const [r,c] of [[3,3],[3,11],[7,7],[11,3],[11,11]]){ctx.beginPath();ctx.arc(pad+c*step,pad+r*step,3,0,Math.PI*2);ctx.fill();}for(let r=0;r<N;r++)for(let c=0;c<N;c++){if(!board[r][c])continue;ctx.beginPath();const fresh=last&&r===last[0]&&c===last[1]&&animationStart;const progress=fresh?Math.min(1,(performance.now()-animationStart)/150):1;ctx.arc(pad+c*step,pad+r*step,step*.44*(.65+.35*Math.max(0,progress)),0,Math.PI*2);ctx.fillStyle=board[r][c]===1?'#151a20':'#faf5e9';ctx.fill();ctx.strokeStyle=dark?(board[r][c]===1?'#8798aa':'#d7b681'):'#756b5d';ctx.lineWidth=dark?2:1.4;ctx.stroke();}if(last){ctx.beginPath();ctx.arc(pad+last[1]*step,pad+last[0]*step,4,0,Math.PI*2);ctx.fillStyle='#d86b42';ctx.fill();}if(winningLine){const [[a,b],[r,c]]=winningLine;ctx.beginPath();ctx.moveTo(pad+b*step,pad+a*step);ctx.lineTo(pad+c*step,pad+r*step);ctx.strokeStyle='#e35b43';ctx.lineWidth=5;ctx.lineCap='round';ctx.stroke();ctx.lineCap='butt';}if(animationStart&&performance.now()-animationStart<150)animationFrame=requestAnimationFrame(draw);}

// 設定與回合管理
const defaults={theme:'classic',scale:'medium',first:'1',player:'1',time:'0',custom:30};
let settings={...defaults};
try{settings={...defaults,...JSON.parse(localStorage.getItem('gomoku-settings')||'{}')};}catch{}
if(!['small','medium','large'].includes(settings.scale))settings.scale='medium';
if(!['1','2'].includes(settings.first))settings.first='1';
if(!['1','2'].includes(settings.player))settings.player='1';
if(!['0','15','30','60','custom'].includes(settings.time))settings.time='0';
function validSeconds(v){return Math.max(5,Math.min(300,Math.round(Number(v)||30)));}
settings.custom=validSeconds(settings.custom);
function applySettings(){if(!['classic','dark'].includes(settings.theme))settings.theme='classic';document.body.dataset.boardTheme=settings.theme;$('board-theme').value=settings.theme;document.body.dataset.scale=settings.scale;$('scale').value=settings.scale;$('first').value=settings.first;$('player').value=settings.player;$('time-limit').value=settings.time;$('custom-time').value=settings.custom;$('custom-row').hidden=settings.time!=='custom';}
function saveSettings(){settings={theme:$('board-theme').value,scale:$('scale').value,first:$('first').value,player:$('player').value,time:$('time-limit').value,custom:validSeconds($('custom-time').value)};applySettings();try{localStorage.setItem('gomoku-settings',JSON.stringify(settings));}catch{}}
function screen(name){for(const id of ['menu','game','settings'])$(id).hidden=id!==name;$('home-header').hidden=name!=='menu';}
function stopTimers(){clearTimeout(timer);clearInterval(clockTimer);}
function colorName(p){return p===1?'黑棋':'白棋';}
function isAI(){return mode==='ai'&&turn===aiColor;}
function randomMove(){let a=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(!board[r][c])a.push([r,c]);if(a.length)place(...a[Math.floor(Math.random()*a.length)]);}
function beginTurn(){
 stopTimers();$('clock').hidden=!limit||ended;
 if(ended)return;
 $('status').textContent=isAI()?'AI '+colorName(turn)+'思考中…':'輪到'+colorName(turn);
 if(limit){deadline=Date.now()+limit*1000;$('clock').textContent='剩餘 '+limit+' 秒';clockTimer=setInterval(()=>{let left=Math.max(0,Math.ceil((deadline-Date.now())/1000));$('clock').textContent='剩餘 '+left+' 秒';if(!left){stopTimers();randomMove();}},100);}
 if(isAI())timer=setTimeout(ai,220);
}
function reset(){closeResult();winningLine=null;animationStart=0;stopTimers();board=Array.from({length:N},()=>Array(N).fill(0));history=[];turn=Number(settings.first);ended=false;last=null;draw();beginTurn();}
function start(m){mode=m;aiColor=3-Number(settings.player);limit=settings.time==='custom'?settings.custom:Number(settings.time);$('mode-label').textContent=m==='ai'?'AI 對戰 · '+({'easy':'簡單','normal':'普通','hard':'困難'}[$('difficulty').value])+' · 你執'+colorName(3-aiColor):'本機雙人對戰';screen('game');reset();}
function place(r,c){if(ended||!inside(r,c)||board[r][c])return;stopTimers();let p=turn;board[r][c]=p;history.push({r,c,p});last=[r,c];animationStart=matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now();draw();if(win(r,c,p)){winningLine=findWinningLine(r,c,p);draw();ended=true;$('clock').hidden=true;$('status').textContent=(mode==='ai'&&p===aiColor?'AI ':'')+colorName(p)+'獲勝！';showResult($('status').textContent);return;}if(board.every(row=>row.every(Boolean))){ended=true;$('clock').hidden=true;$('status').textContent='和局';showResult('和局');return;}turn=3-p;beginTurn();}
function undo(){
 if(!history.length)return;
 if(mode==='ai'&&!history.some(m=>m.p!==aiColor))return;
 stopTimers();let m=history.pop();board[m.r][m.c]=0;turn=m.p;
 if(mode==='ai'&&turn===aiColor&&history.length){m=history.pop();board[m.r][m.c]=0;turn=m.p;}
 closeResult();winningLine=null;animationStart=0;ended=false;last=history.length?[history.at(-1).r,history.at(-1).c]:null;draw();beginTurn();
}
// 棋型評分：連續棋子數及兩端空位。
function score(r,c,p){
 let total=0;
 for(const [dr,dc] of dirs){
  let n=1,open=0;
  for(const s of [-1,1]){
   let a=r+s*dr,b=c+s*dc;
   while(inside(a,b)&&board[a][b]===p){n++;a+=s*dr;b+=s*dc;}
   if(inside(a,b)&&!board[a][b])open++;
  }
  total+=n>=5?1000000:open===0?0:([0,2,12,100,1500][n]||0)*(open===2?4:1);
 }
 return total;
}
function candidates(p,limit){
 let all=[];
 for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(!board[r][c]){
  let attack=score(r,c,p),defense=score(r,c,3-p);
  all.push({r,c,rank:attack>=1000000?3000000:defense>=1000000?2000000:attack+defense*1.1+(14-Math.abs(r-7)-Math.abs(c-7))*.1});
 }
 return all.sort((a,b)=>b.rank-a.rank).slice(0,limit);
}
function evaluate(){
 const a=candidates(aiColor,1)[0],b=candidates(3-aiColor,1)[0];
 return (a?score(a.r,a.c,aiColor):0)-(b?score(b.r,b.c,3-aiColor):0);
}
// 深度限制的 Minimax，Alpha-Beta 剪枝及候選點限制。
function minimax(depth,p,alpha,beta){
 if(depth===0)return evaluate();
 let moves=candidates(p,8);
 if(!moves.length)return 0;
 let best=p===aiColor?-Infinity:Infinity;
 for(const {r,c} of moves){
  board[r][c]=p;
  let val=win(r,c,p)?(p===aiColor?1:-1)*(10000000+depth):minimax(depth-1,3-p,alpha,beta);
  board[r][c]=0;
  if(p===aiColor){best=Math.max(best,val);alpha=Math.max(alpha,best);}
  else{best=Math.min(best,val);beta=Math.min(beta,best);}
  if(beta<=alpha)break;
 }
 return best;
}
function ai(){
 if(ended||!isAI())return;
 let moves=candidates(aiColor,N*N);
 if(!moves.length)return;
 let difficulty=($('difficulty')?.value||'normal'), chosen;
 if(difficulty==='easy'){
  let near=moves.filter(({r,c})=>board.some((row,i)=>Math.abs(i-r)<=2&&row.some((v,j)=>v&&Math.abs(j-c)<=2)));
  let pool=near.length?near:moves;chosen=pool[Math.floor(Math.random()*pool.length)];
 }else if(moves[0].rank>=2000000||difficulty==='normal'){chosen=moves[0];}
 else{
  let best=-Infinity;
  for(const m of moves.slice(0,10)){
   board[m.r][m.c]=aiColor;
   let val=minimax(2,3-aiColor,best,Infinity);
   board[m.r][m.c]=0;
   if(val>best){best=val;chosen=m;}
  }
 }
 if(chosen)place(chosen.r,chosen.c);
}
canvas.addEventListener('click',e=>{if(ended||isAI())return;let b=canvas.getBoundingClientRect();let x=(e.clientX-b.left)*600/b.width,y=(e.clientY-b.top)*600/b.height;place(Math.round((y-pad)/step),Math.round((x-pad)/step));});
$('solo').onclick=()=>start('ai');$('dual').onclick=()=>start('dual');$('restart').onclick=reset;$('back').onclick=()=>{stopTimers();ended=true;screen('menu');};
$('undo').onclick=undo;$('settings-open').onclick=()=>{applySettings();screen('settings');};$('settings-back').onclick=()=>{saveSettings();screen('menu');};for(const id of ['board-theme','scale','first','player','time-limit','custom-time'])$(id).addEventListener('change',saveSettings);applySettings();
if(typeof ResizeObserver!=='undefined'){new ResizeObserver(()=>{if(board&&!$('game').hidden)draw();}).observe(canvas);}else{window.addEventListener('resize',()=>{if(board&&!$('game').hidden)draw();});}

function closeResult(){if($('result-dialog').open)$('result-dialog').close();}
function showResult(title){$('result-title').textContent=title;$('result-detail').textContent='本局共 '+history.length+' 手';if(!$('result-dialog').open)$('result-dialog').showModal();}
$('result-view').onclick=closeResult;$('result-restart').onclick=reset;$('result-home').onclick=()=>{closeResult();$('back').click();};
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{$('offline-status').textContent='離線資源已就緒';}).catch(()=>{$('offline-status').textContent='離線功能尚未就緒';});}