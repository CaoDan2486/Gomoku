'use strict';
const N=15, dirs=[[1,0],[0,1],[1,1],[1,-1]], $=id=>document.getElementById(id);
const canvas=$('board'),ctx=canvas.getContext('2d'),pad=30,step=540/14;
let board,turn,mode,ended,last,timer;
function inside(r,c){return r>=0&&c>=0&&r<N&&c<N;}
function win(r,c,p){return dirs.some(([dr,dc])=>{let n=1;for(const s of [-1,1]){let a=r+s*dr,b=c+s*dc;while(inside(a,b)&&board[a][b]===p){n++;a+=s*dr;b+=s*dc;}}return n>=5;});}
function draw(){ctx.clearRect(0,0,600,600);ctx.strokeStyle='#705538';ctx.lineWidth=1.4;for(let i=0;i<N;i++){let x=pad+i*step;ctx.beginPath();ctx.moveTo(x,pad);ctx.lineTo(x,600-pad);ctx.moveTo(pad,x);ctx.lineTo(600-pad,x);ctx.stroke();}ctx.fillStyle='#705538';for(const [r,c] of [[3,3],[3,11],[7,7],[11,3],[11,11]]){ctx.beginPath();ctx.arc(pad+c*step,pad+r*step,3,0,Math.PI*2);ctx.fill();}for(let r=0;r<N;r++)for(let c=0;c<N;c++){if(!board[r][c])continue;ctx.beginPath();ctx.arc(pad+c*step,pad+r*step,step*.44,0,Math.PI*2);ctx.fillStyle=board[r][c]===1?'#151a20':'#faf5e9';ctx.fill();ctx.strokeStyle='#756b5d';ctx.stroke();}if(last){ctx.beginPath();ctx.arc(pad+last[1]*step,pad+last[0]*step,4,0,Math.PI*2);ctx.fillStyle='#d86b42';ctx.fill();}}
function reset(){clearTimeout(timer);board=Array.from({length:N},()=>Array(N).fill(0));turn=1;ended=false;last=null;draw();$('status').textContent='輪到黑棋';}
function start(m){mode=m;const label=$('mode-label');if(label)label.textContent=m==='ai'?'AI 對戰 · '+({'easy':'簡單','normal':'普通','hard':'困難'}[$('difficulty')?.value||'normal']):'本機雙人對戰';$('menu').hidden=true;$('game').hidden=false;reset();}
function place(r,c){if(ended||!inside(r,c)||board[r][c])return;let p=turn;board[r][c]=p;last=[r,c];draw();if(win(r,c,p)){ended=true;$('status').textContent=(p===1?'黑棋':mode==='ai'?'AI 白棋':'白棋')+'獲勝！';return;}if(board.every(row=>row.every(Boolean))){ended=true;$('status').textContent='和局';return;}turn=3-p;$('status').textContent=turn===1?'輪到黑棋':mode==='ai'?'AI 思考中…':'輪到白棋';if(mode==='ai'&&turn===2)timer=setTimeout(ai,220);}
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
 const a=candidates(2,1)[0],b=candidates(1,1)[0];
 return (a?score(a.r,a.c,2):0)-(b?score(b.r,b.c,1):0);
}
// 深度限制的 Minimax，Alpha-Beta 剪枝及候選點限制。
function minimax(depth,p,alpha,beta){
 if(depth===0)return evaluate();
 let moves=candidates(p,8);
 if(!moves.length)return 0;
 let best=p===2?-Infinity:Infinity;
 for(const {r,c} of moves){
  board[r][c]=p;
  let val=win(r,c,p)?(p===2?1:-1)*(10000000+depth):minimax(depth-1,3-p,alpha,beta);
  board[r][c]=0;
  if(p===2){best=Math.max(best,val);alpha=Math.max(alpha,best);}
  else{best=Math.min(best,val);beta=Math.min(beta,best);}
  if(beta<=alpha)break;
 }
 return best;
}
function ai(){
 if(ended||mode!=='ai'||turn!==2)return;
 let moves=candidates(2,N*N);
 if(!moves.length)return;
 let difficulty=($('difficulty')?.value||'normal'), chosen;
 if(difficulty==='easy'){
  let near=moves.filter(({r,c})=>board.some((row,i)=>Math.abs(i-r)<=2&&row.some((v,j)=>v&&Math.abs(j-c)<=2)));
  let pool=near.length?near:moves;chosen=pool[Math.floor(Math.random()*pool.length)];
 }else if(moves[0].rank>=2000000||difficulty==='normal'){chosen=moves[0];}
 else{
  let best=-Infinity;
  for(const m of moves.slice(0,10)){
   board[m.r][m.c]=2;
   let val=minimax(2,1,best,Infinity);
   board[m.r][m.c]=0;
   if(val>best){best=val;chosen=m;}
  }
 }
 if(chosen)place(chosen.r,chosen.c);
}
canvas.addEventListener('click',e=>{if(ended||(mode==='ai'&&turn===2))return;let b=canvas.getBoundingClientRect();let x=(e.clientX-b.left)*600/b.width,y=(e.clientY-b.top)*600/b.height;place(Math.round((y-pad)/step),Math.round((x-pad)/step));});
$('solo').onclick=()=>start('ai');$('dual').onclick=()=>start('dual');$('restart').onclick=reset;$('back').onclick=()=>{clearTimeout(timer);ended=true;$('game').hidden=true;$('menu').hidden=false;};