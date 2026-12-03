"use strict";
(() => {
  const picker=document.getElementById("gamePicker"), view=document.getElementById("extraGameView");
  const title=document.getElementById("extraGameTitle"), root=document.getElementById("extraGameArea");
  const playerPanel=document.getElementById("gamePlayerPanel");
  const labels={nonogram:"Nonograms (Picross)",minesweeper:"Minesweeper","2048":"2048",wordguess:"Word Guess",connections:"Connections",crossword:"Mini Crossword",wordtiles:"Word Tiles",klondike:"Klondike Solitaire",spider:"Spider Solitaire",mahjong:"Mahjong Pairs",uno:"UNO"};
  let game="";
  const rnd=n=>Math.floor(Math.random()*n), pick=a=>a[rnd(a.length)];
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;};
  function draw(html){root.innerHTML=html;}
  function begin(key){
    game=key;clearPendingGameWin();title.textContent=labels[key];
    document.querySelectorAll(".game-view").forEach(v=>v.hidden=true);
    picker.hidden=true;view.hidden=false;playerPanel.hidden=false;
    view.querySelector(".game-toolbar").after(playerPanel);
    ({nonogram:picross,minesweeper:mines,"2048":two,wordguess:word,connections:connect,crossword:cross,wordtiles:tiles,klondike:klondike,spider:spider,mahjong:mahjong,uno:uno})[key]();
    view.scrollIntoView({behavior:"smooth",block:"start"});
  }
  document.querySelectorAll("[data-open-extra-game]").forEach(b=>b.addEventListener("click",()=>{pauseSudokuTimer();begin(b.dataset.openExtraGame);}));
  document.getElementById("extraGameBack").addEventListener("click",()=>{view.hidden=true;showPicker();});
  function status(s){const e=root.querySelector(".extra-status");if(e)e.textContent=s;}

  function picross(){
    clearPendingGameWin();
    const sol=["10101","11111","01110","11111","10101"],cells=Array(25).fill(0);let solved=false;
    const runs=x=>x.split("0").map(s=>s.length).filter(Boolean).join(" ")||"0";
    function render(msg){const cols=Array.from({length:5},(_,c)=>runs(sol.map(r=>r[c]).join("")));
      draw('<p>Fill the squares using the clues to reveal the picture.</p><div class="picross-head">'+cols.map(c=>'<span>'+c.replace(/ /g,"<br>")+'</span>').join("")+'</div><div class="picross-body"><div class="picross-rows">'+sol.map(r=>'<span>'+runs(r)+'</span>').join("")+'</div><div class="picross-grid">'+cells.map((v,i)=>'<button data-i="'+i+'" class="'+(v?"marked":"")+'">'+(v?"●":"")+'</button>').join("")+'</div></div><p class="extra-status">'+(msg||"Tap squares, then check your picture.")+'</p><button class="game-action primary-action" id="pcCheck">Check picture</button><button class="game-action" id="pcNew">Reset</button>');
      root.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{let i=+b.dataset.i;cells[i]^=1;render(msg);});
      root.querySelector("#pcCheck").onclick=()=>{if(solved)return;let ok=cells.every((v,i)=>v===+(sol[i/5|0][i%5]));if(ok){solved=true;prepareGameWin("nonogram");}render(ok?"Picture complete! Great logic!":"A few squares need checking.");};
      root.querySelector("#pcNew").onclick=()=>{cells.fill(0);clearPendingGameWin();render();};
    } render();
  }

  function mines(){
    clearPendingGameWin();
    const n=8,total=10;let bombs=Array(64).fill(0),open=Array(64).fill(0),flags=Array(64).fill(0),mode=false,done=false;
    shuffle(Array.from({length:64},(_,i)=>i)).slice(0,total).forEach(i=>bombs[i]=1);
    const near=i=>{let r=i/8|0,c=i%8,a=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){let R=r+y,C=c+x;if((x||y)&&R>=0&&R<8&&C>=0&&C<8)a.push(R*8+C);}return a;};
    function flood(i){if(open[i]||flags[i]||done)return;open[i]=1;if(!bombs[i]&&!near(i).some(x=>bombs[x]))near(i).forEach(flood);}
    function render(msg){draw('<p>Find all safe squares. Turn on flag mode to mark possible mines.</p><button id="mineMode" class="game-action">'+(mode?"🚩 Flag mode on":"🚩 Flag mode off")+'</button> <button id="mineNew" class="game-action">New board</button><p class="extra-status">'+(msg||"Choose a square.")+'</p><div class="mine-grid">'+open.map((v,i)=>'<button data-m="'+i+'" '+(done?"disabled":"")+'>'+(flags[i]?"🚩":v?(bombs[i]?"💣":near(i).filter(x=>bombs[x]).length||""):"")+'</button>').join("")+'</div>');
      root.querySelector("#mineMode").onclick=()=>{mode=!mode;render(msg);};root.querySelector("#mineNew").onclick=mines;
      root.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{let i=+b.dataset.m;if(mode)flags[i]^=1;else flood(i);
        if(bombs[i]&&!mode){done=true;open=bombs.map(()=>1);render("Mine! Start a new board and try again.");return;}
        let win=open.filter(Boolean).length===54;if(win){done=true;prepareGameWin("minesweeper");}
        render(win?"You found every safe square! 🎉":"Keep going!");
      });
    }render();
  }

  function two(){
    clearPendingGameWin();
    let b=Array(16).fill(0),score=0,won=false,over=false;const spawn=()=>{let z=b.map((v,i)=>v? -1:i).filter(i=>i>=0);if(z.length)b[pick(z)]=Math.random()<.9?2:4;};
    const lines=d=>Array.from({length:4},(_,n)=>Array.from({length:4},(_,k)=>{let r,c;if(d==="left"){r=n;c=k;}else if(d==="right"){r=n;c=3-k;}else if(d==="up"){r=k;c=n;}else{r=3-k;c=n;}return r*4+c;}));
    function render(){draw('<p>Slide tiles together to reach 2048. Use the arrows or keyboard.</p><p class="extra-status">Score: '+score+(won?" · 2048 reached!":over?" · No moves left.":"")+'</p><div class="tile2048-grid">'+b.map(v=>'<div class="tile2048-cell tile-'+v+'">'+(v||"")+'</div>').join("")+'</div><div class="direction-pad"><button data-d="up">⬆️</button><button data-d="left">⬅️</button><button data-d="down">⬇️</button><button data-d="right">➡️</button></div><button id="twoNew" class="game-action">New game</button>');
      root.querySelectorAll("[data-d]").forEach(x=>x.onclick=()=>move(x.dataset.d));root.querySelector("#twoNew").onclick=two;}
    function move(d){if(over)return;let old=b.join(),ls=lines(d);ls.forEach(line=>{let a=line.map(i=>b[i]).filter(Boolean),out=[];for(let j=0;j<a.length;j++){if(a[j]===a[j+1]){out.push(a[j]*2);score+=a[j]*2;j++;}else out.push(a[j]);}line.forEach((idx,j)=>b[idx]=out[j]||0);});
      if(old!==b.join())spawn();if(!won&&b.includes(2048)){won=true;prepareGameWin("2048");}
      over=!b.includes(0)&&!b.some((v,i)=>i%4<3&&v===b[i+1]||i<12&&v===b[i+4]);render();}
    b=Array(16).fill(0);spawn();spawn();render();
  }
  document.addEventListener("keydown",e=>{if(game==="2048"&&!view.hidden&&["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();root.querySelector('[data-d="'+e.key.slice(5).toLowerCase()+'"]')?.click();}});

  function word(){
    clearPendingGameWin();
    const bank=["PLANT","BRICK","CLOUD","SMILE","GRAPE","CHAIR","LIGHT","WATER","TRAIN","MOUSE","BREAD","SHEEP","CROWN","STONE","FLAME"];
    let answer=pick(bank),guesses=[],ended=false;
    function render(msg){
      draw('<p>Find the five-letter word in six tries. Green means right letter and place; yellow means the letter is elsewhere.</p><div class="guess-board">'+Array.from({length:6},(_,r)=>'<div class="guess-row">'+Array.from({length:5},(_,c)=>{let g=guesses[r]||"",l=g[c]||"",cl=g?(l===answer[c]?" exact":answer.includes(l)?" present":" absent"):"";return '<span class="guess-cell'+cl+'">'+l+'</span>';}).join("")+'</div>').join("")+'</div><input id="wordInput" maxlength="5" placeholder="5 letters"><button id="wordSubmit" class="game-action primary-action">Guess</button><button id="wordNew" class="game-action">New word</button><p class="extra-status">'+(msg||"Enter a five-letter word.")+'</p>');
      const input=root.querySelector("#wordInput"),submit=root.querySelector("#wordSubmit");
      input.oninput=e=>e.target.value=e.target.value.replace(/[^a-z]/gi,"").toUpperCase();
      input.disabled=ended;submit.disabled=ended;
      submit.onclick=()=>{if(ended)return;let g=input.value;if(!bank.includes(g)){status("Use a word from this mini game's word list.");return;}guesses.push(g);
        if(g===answer){ended=true;prepareGameWin("wordguess");render("You found it! 🌟");}
        else if(guesses.length===6){ended=true;render("The word was "+answer+". Start a new word to play again.");}
        else render("Try again · "+(6-guesses.length)+" guesses left.");
      };
      root.querySelector("#wordNew").onclick=word;
    }render();
  }

  function connect(){
    clearPendingGameWin();
    const sets=[
      [["Apple","Pear","Plum","Peach"],["Red","Blue","Green","Gold"],["Piano","Drum","Flute","Harp"],["Winter","Spring","Summer","Autumn"]],
      [["Shark","Whale","Dolphin","Seal"],["Circle","Square","Triangle","Oval"],["Monday","Tuesday","Friday","Sunday"],["Oak","Pine","Birch","Maple"]]
    ];
    let groups=pick(sets).map(words=>({words,found:false})),words=shuffle(groups.flatMap(g=>g.words)),sel=[],miss=0;
    function render(msg){draw('<p>Pick four words that belong together. You have four mistakes.</p><div class="connections-grid">'+words.map(w=>'<button data-w="'+w+'" class="connection-word '+(sel.includes(w)?"selected":"")+'">'+w+'</button>').join("")+'</div><p class="extra-status">'+(msg||"Choose a group of four.")+' · Mistakes '+miss+'/4</p><button id="conCheck" class="game-action primary-action">Check group</button><button id="conShuffle" class="game-action">Shuffle</button><button id="conNew" class="game-action">New puzzle</button><div>'+groups.filter(g=>g.found).map(g=>'<p>'+g.words.join(" · ")+'</p>').join("")+'</div>');
      root.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{let w=b.dataset.w;sel=sel.includes(w)?sel.filter(x=>x!==w):sel.length<4?[...sel,w]:sel;render(msg);});
      root.querySelector("#conShuffle").onclick=()=>{words=shuffle(words);render(msg);};root.querySelector("#conNew").onclick=connect;
      root.querySelector("#conCheck").onclick=()=>{if(miss>=4||groups.every(g=>g.found))return;if(sel.length!==4){render("Select four first.");return;}let g=groups.find(x=>!x.found&&x.words.every(w=>sel.includes(w)));if(!g){miss++;sel=[];render(miss>=4?"Four mistakes. Start a new puzzle.":"Not a group. Try again.");return;}
        g.found=true;words=words.filter(w=>!sel.includes(w));sel=[];let win=groups.every(x=>x.found);if(win)prepareGameWin("connections");render(win?"All groups found! 🎉":"Correct! "+groups.filter(x=>!x.found).length+" groups left.");};
      if(miss>=4||groups.every(g=>g.found))root.querySelectorAll("[data-w],#conCheck,#conShuffle").forEach(b=>b.disabled=true);
    }render();
  }

  function cross(){
    clearPendingGameWin();
    const ans="CATARETEN";let solved=false;
    draw('<p>Fill the word square. The rows and columns spell the same three words.</p><div class="crossword-layout"><div><b>Across</b><ol><li>A pet that says meow</li><li>Be verb for you/we/they</li><li>Number after nine</li></ol></div><div><b>Down</b><ol><li>A pet that says meow</li><li>Be verb for you/we/they</li><li>Number after nine</li></ol></div></div><div class="crossword-grid">'+Array.from({length:9},(_,i)=>'<input maxlength="1" data-c="'+i+'">').join("")+'</div><p class="extra-status">Enter one letter per square.</p><button id="crossCheck" class="game-action primary-action">Check</button><button id="crossClear" class="game-action">Clear</button>');
    root.querySelectorAll("[data-c]").forEach(x=>x.oninput=()=>x.value=x.value.replace(/[^a-z]/gi,"").toUpperCase().slice(0,1));
    root.querySelector("#crossCheck").onclick=()=>{let v=[...root.querySelectorAll("[data-c]")].map(x=>x.value).join("");if(v===ans){prepareGameWin("crossword");status("Solved! ACE, COT and END read across and down.");}else status("Check the clues and crossing letters.");};
    root.querySelector("#crossClear").onclick=cross;
  }

  function tiles(){
    clearPendingGameWin();
    const sets=[["STREAMS",["stream","master","tamers","teams","stare","rates","steam","meat","team"]],["PLANETS",["planet","plants","planes","panel","plane","least","plates"]],["GARDENS",["garden","danger","ranges","anger","dear","read"]]];
    let [rack,dict]=pick(sets),played=[],score=0,points={a:1,b:3,c:3,d:2,e:1,f:4,g:2,h:4,i:1,j:8,k:5,l:1,m:3,n:1,o:1,p:3,q:10,r:1,s:1,t:1,u:1,v:4,w:4,x:8,y:4,z:10};
    function render(msg){draw('<p>Build words from the seven tiles. Score 18 points in four words to win. Compact built-in word list.</p><div class="word-rack">'+rack.split("").map(c=>'<span>'+c+'</span>').join("")+'</div><input id="tilesInput" maxlength="7" placeholder="Your word"><button class="game-action primary-action" id="tilesPlay">Play word</button><button class="game-action" id="tilesNew">New rack</button><p class="extra-status">Score '+score+'/18 · words '+played.length+'/4. '+(msg||"")+'</p><ul>'+played.map(w=>'<li>'+w.w.toUpperCase()+' · '+w.p+' points</li>').join("")+'</ul>');
      root.querySelector("#tilesInput").oninput=e=>e.target.value=e.target.value.replace(/[^a-z]/gi,"").toLowerCase();
      root.querySelector("#tilesPlay").onclick=()=>{let w=root.querySelector("#tilesInput").value.toLowerCase();if(!dict.includes(w)||played.some(x=>x.w===w)){status("Try an unused word shown by this rack.");return;}let chars=rack.toLowerCase().split("");for(let c of w){let i=chars.indexOf(c);if(i<0){status("Those letters aren't all on the rack.");return;}chars.splice(i,1);}let p=[...w].reduce((a,c)=>a+points[c],0);played.push({w,p});score+=p;if(score>=18)prepareGameWin("wordtiles");render(score>=18?"You reached 18 points!":"Word accepted.");};
      root.querySelector("#tilesNew").onclick=tiles;if(score>=18||played.length>=4)root.querySelector("#tilesPlay").disabled=true;
    }render();
  }

  function klondike(){
    clearPendingGameWin();
    const suits=["♠","♥","♦","♣"],deck=shuffle(suits.flatMap(s=>Array.from({length:13},(_,i)=>({s:s,n:i+1,up:false}))));
    const piles=Array.from({length:7},()=>[]),found=Array.from({length:4},()=>[]),stock=[];let waste=[],selected=null;
    for(let c=0;c<7;c++)for(let r=0;r<=c;r++){let card=deck.pop();card.up=r===c;piles[c].push(card);}stock.push(...deck);
    const val=n=>["","A","2","3","4","5","6","7","8","9","10","J","Q","K"][n],red=c=>c.s==="♥"||c.s==="♦",face=c=>val(c.n)+c.s;
    const source=()=>selected&&selected.kind==="waste"?waste:selected?piles[selected.col]:null;
    const sourceIndex=()=>selected&&selected.kind==="waste"?waste.length-1:selected?selected.index:-1;
    function render(msg){
      draw('<p>Build foundations from Ace to King. In columns, stack descending cards with alternating colours. Tap a card, then its destination.</p><div class="solitaire-top"><button class="solitaire-pile" id="kStock">'+(stock.length?"🂠":"↻")+'<small>Stock '+stock.length+'</small></button><button class="solitaire-pile" data-waste>'+(waste.length?face(waste.at(-1)):"Waste")+'<small>Waste</small></button>'+found.map((f,i)=>'<button class="solitaire-pile" data-f="'+i+'">'+(f.length?face(f.at(-1)):"A")+'<small>Foundation</small></button>').join("")+'</div><div class="solitaire-tableau">'+piles.map((p,i)=>'<div class="solitaire-pile tableau-pile" data-col="'+i+'">'+(p.map((c,j)=>c.up?'<button class="sol-card '+(red(c)?"red ":"")+(selected&&selected.kind==="pile"&&selected.col===i&&selected.index===j?"chosen":"")+'" data-card="'+i+'-'+j+'">'+face(c)+'</button>':'<span class="sol-card facedown">▧</span>').join("")||'<span class="empty-slot">K</span>')+'</div>').join("")+'</div><p class="extra-status">'+(msg||"Draw from stock or move a card.")+'</p><button id="kNew" class="game-action">New deal</button>');
      root.querySelector("#kStock").onclick=()=>{if(stock.length)waste.push(stock.pop());else if(waste.length)stock.push(...waste.splice(0).reverse());selected=null;render();};
      root.querySelector("[data-waste]").onclick=()=>{if(waste.length){selected={kind:"waste"};render("Waste card selected. Choose a column or foundation.");}};
      function tryColumn(dest){
        const src=source(),idx=sourceIndex();if(!src||idx<0)return false;
        if(selected.kind==="pile"&&selected.col===dest)return false;
        const moving=src.slice(idx),card=moving[0],top=piles[dest].at(-1);
        if((!top&&card.n===13)||(top&&top.up&&top.n===card.n+1&&red(top)!==red(card))){
          piles[dest].push(...src.splice(idx));if(selected.kind==="pile"&&src.length)src.at(-1).up=true;
          selected=null;return true;
        }return false;
      }
      root.querySelectorAll("[data-card]").forEach(el=>el.onclick=e=>{
        e.stopPropagation();const [col,index]=el.dataset.card.split("-").map(Number);
        if(selected){if(tryColumn(col)){render("Card moved.");return;}selected=null;}
        if(piles[col][index].up){selected={kind:"pile",col,index};render("Card selected. Choose a destination.");}
      });
      root.querySelectorAll("[data-col]").forEach(el=>el.onclick=()=>{if(selected&&tryColumn(+el.dataset.col))render("Card moved.");});
      root.querySelectorAll("[data-f]").forEach(el=>el.onclick=()=>{
        const src=source(),idx=sourceIndex();if(!src||idx<0)return;
        const moving=src.slice(idx);if(moving.length!==1)return;
        const card=moving[0],f=found[+el.dataset.f],top=f.at(-1);
        if((!top&&card.n===1)||(top&&card.s===top.s&&card.n===top.n+1)){
          f.push(src.pop());if(selected.kind==="pile"&&src.length)src.at(-1).up=true;selected=null;
          const win=found.every(x=>x.length===13);if(win)prepareGameWin("klondike");render(win?"Solitaire complete!":"Moved to foundation.");
        }
      });
      root.querySelector("#kNew").onclick=klondike;
    }
    render();
  }

  function spider(){
    clearPendingGameWin();
    const deck=shuffle(Array.from({length:104},(_,i)=>({n:i%13+1,up:false}))),p=Array.from({length:10},()=>[]),stock=[];let selected=-1;
    for(let c=0;c<10;c++)for(let r=0;r<(c<4?6:5);r++){let card=deck.pop();card.up=r===(c<4?5:4);p[c].push(card);}stock.push(...deck);
    const label=n=>["","A","2","3","4","5","6","7","8","9","10","J","Q","K"][n]+"♠";
    function clean(){p.forEach(x=>{if(x.length>=13&&x.slice(-13).every((c,i)=>c.up&&c.n===13-i))x.splice(-13);});}
    function render(msg){draw('<p>Build descending same-suit runs from King to Ace. Deal a row when needed.</p><button class="game-action primary-action" id="spDeal" '+(stock.length<10?"disabled":"")+'>Deal row</button><button class="game-action" id="spNew">New deal</button><div class="spider-tableau">'+p.map((x,i)=>'<button class="solitaire-pile spider-pile" data-sp="'+i+'">'+(x.map((c,j)=>c.up?'<span class="sol-card '+(selected===i&&j===x.length-1?"chosen":"")+'" data-sc="'+i+'-'+j+'">'+label(c.n)+'</span>':"▧").join("<br>")||"+")+'</button>').join("")+'</div><p class="extra-status">'+(msg||"Select a top card, then its destination.")+'</p>');
      root.querySelector("#spDeal").onclick=()=>{if(stock.length<10||p.some(x=>!x.length))return;p.forEach(x=>{let c=stock.pop();c.up=true;x.push(c);});clean();render("Row dealt.");};
      root.querySelectorAll("[data-sc]").forEach(el=>el.onclick=e=>{e.stopPropagation();let [c,j]=el.dataset.sc.split("-").map(Number);if(j!==p[c].length-1)return;if(selected>=0&&selected!==c){let card=p[selected].at(-1),top=p[c].at(-1);if(!top||top.n===card.n+1){p[c].push(p[selected].pop());if(p[selected].length)p[selected].at(-1).up=true;selected=-1;clean();if(p.every(x=>!x.length)&&stock.length===0)prepareGameWin("spider");render("Card moved.");return;}}selected=c;render();});
      root.querySelectorAll("[data-sp]").forEach(el=>el.onclick=()=>{let d=+el.dataset.sp;if(selected<0||selected===d)return;let card=p[selected].at(-1),top=p[d].at(-1);if(!top||top.n===card.n+1){p[d].push(p[selected].pop());if(p[selected].length)p[selected].at(-1).up=true;selected=-1;clean();if(p.every(x=>!x.length))prepareGameWin("spider");render("Good move.");}});
      root.querySelector("#spNew").onclick=spider;
    }render();
  }

  function mahjong(){
    clearPendingGameWin();
    const icons=["🀄","🌸","🍃","☀️","🌙","⭐","🐉","🎋","🪭","🏮","🪷","💮","🍀","🦋","🐢","🎐","🧧","🎴","🌼","🍁","🌺","🪻","🐦","🌈","🍉","🍇","🍓","🍒","🥝","🍊","🥥","🥕","🌻","🐝","🐸","🐼"];
    let tiles=shuffle(icons.flatMap((_,i)=>[i,i])),sel=-1,busy=false;
    function render(msg){draw('<p>Match identical tiles. This gentle version keeps all pairs available.</p><div class="mahjong-grid">'+tiles.map((x,i)=>x<0?'<span></span>':'<button data-t="'+i+'" class="mahjong-tile '+(i===sel?"chosen":"")+'">'+icons[x]+'</button>').join("")+'</div><p class="extra-status">'+(msg||"Choose any two matching tiles.")+'</p><button id="mahNew" class="game-action">New layout</button>');
      root.querySelectorAll("[data-t]").forEach(el=>el.onclick=()=>{let i=+el.dataset.t;if(busy)return;if(sel<0){sel=i;render("Now find the same tile.");}else if(sel===i){sel=-1;render();}else if(tiles[sel]===tiles[i]){tiles[sel]=tiles[i]=-1;sel=-1;if(tiles.every(x=>x<0))prepareGameWin("mahjong");render(tiles.every(x=>x<0)?"All pairs matched! 🎉":"Pair matched.");}else{sel=-1;busy=true;render("Not a pair. Try again.");setTimeout(()=>{busy=false;render();},650);}});
      root.querySelector("#mahNew").onclick=mahjong;
    }render();
  }

  function uno(){
    clearPendingGameWin();
    const colors=["Red","Green","Blue","Yellow"];let deck=shuffle(colors.flatMap(c=>Array.from({length:10},(_,i)=>[{c,v:String(i)},{c,v:String(i)}]).flat()).concat(Array.from({length:4},()=>({c:"Wild",v:"Wild"}))));
    let hand=deck.splice(0,7),computerHand=deck.splice(0,7),discard=[deck.pop()],color=discard[0].c==="Wild"?pick(colors):discard[0].c,turn="you",done=false;
    function can(x){return x.c==="Wild"||x.c===color||x.v===discard.at(-1).v;}
    function refill(h){if(!deck.length){let top=discard.pop();deck=shuffle(discard);discard=[top];}if(deck.length)h.push(deck.pop());}
    function render(msg){draw('<p>Match the colour or number. Wild changes colour. Empty your hand before the computer.</p><p class="uno-pile">Top: <b>'+discard.at(-1).c+' '+discard.at(-1).v+'</b> · Colour: <b>'+color+'</b> · Computer cards: '+computerHand.length+'</p><p class="extra-status">'+(msg||"Your turn. Play or draw.")+'</p><div class="uno-hand">'+hand.map((x,i)=>'<button class="uno-card uno-'+x.c.toLowerCase()+'" data-u="'+i+'" '+(turn!=="you"||done||!can(x)?"disabled":"")+'>'+x.c+' '+x.v+'</button>').join("")+'</div><button id="unoDraw" class="game-action" '+(turn!=="you"||done?"disabled":"")+'>Draw</button> <button id="unoNew" class="game-action">New match</button><div id="unoColors" class="uno-colors" hidden>'+colors.map(c=>'<button data-uc="'+c+'" class="uno-color uno-'+c.toLowerCase()+'">'+c+'</button>').join("")+'</div>');
      root.querySelectorAll("[data-u]").forEach(b=>b.onclick=()=>play(+b.dataset.u));
      root.querySelector("#unoDraw").onclick=()=>{if(turn!=="you"||done)return;refill(hand);render("You drew a card.");};
      root.querySelector("#unoNew").onclick=uno;
      root.querySelectorAll("[data-uc]").forEach(b=>b.onclick=()=>{color=b.dataset.uc;turn="cpu";render("Colour changed. Computer's turn.");setTimeout(cpuTurn,500);});
    }
    function finish(){if(!hand.length){done=true;prepareGameWin("uno");render("You win UNO! 🎉");return true;}if(!computerHand.length){done=true;render("The computer won this round. Try again!");return true;}return false;}
    function play(i){if(turn!=="you"||!can(hand[i]))return;let x=hand.splice(i,1)[0];discard.push(x);if(finish())return;if(x.c==="Wild"){turn="colour";render("Choose a colour.");root.querySelector("#unoColors").hidden=false;return;}color=x.c;turn="cpu";render("Card played. Computer's turn.");setTimeout(cpuTurn,500);}
    function cpuTurn(){if(done||turn!=="cpu")return;let i=computerHand.findIndex(can);if(i<0){refill(computerHand);i=computerHand.findIndex(can);}if(i<0){turn="you";render("Computer draws. Your turn.");return;}let x=computerHand.splice(i,1)[0];discard.push(x);if(finish())return;color=x.c==="Wild"?pick(colors):x.c;turn="you";render("Computer played a card. Your turn.");}
    render();
  }
})();