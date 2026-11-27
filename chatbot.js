/* ORBIT assistant: original local intent matching and source analysis; no external AI. */
(() => {
  'use strict';
  const page = document.body.dataset.world || (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
  const worlds = typeof WORLDS !== 'undefined' ? WORLDS : {};
  const sky = typeof SKY !== 'undefined' ? SKY : {};
  const catalog = window.ORBIT_CODE || [];
  const seen = new Set();
  let lastTopic = null, lastKind = '', lastMatch = null, busy = false;
  const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const topics = Object.entries(worlds).map(([key,w]) => ({key, name:w.name, aliases:[key,w.name], facts:w.facts || []}));
  topics.push({key:'sky',name:'Night sky',aliases:['sky','constellations','constellation','night sky','stars'],facts:sky.facts || []});
  if (sky.stars) for (const [key,s] of Object.entries(sky.stars)) {
    if (!topics.some(t => t.key === key)) topics.push({key,name:s[0],aliases:[s[0]],facts:[{h:s[0],t:`${s[0]} has apparent magnitude ${s[3]} and spectral class ${s[4]}.${s[5] ? ` Its light takes about ${s[5]} years to reach Earth.` : ''}`} ]});
  }
  const findTopic = q => topics.filter(t => t.aliases.some(a => normalize(a) && (` ${normalize(q)} `).includes(` ${normalize(a)} `))).sort((a,b)=>b.name.length-a.name.length)[0];
  function facts(q) {
    const explicit = resolve(q);
    const random = /\b(random|surprise|anything)\b/i.test(q);
    const follow = /\b(another|more|again|next)\b/i.test(q);
    const topic = explicit || (!random && follow && lastTopic) || (!random && topics.find(t=>t.key===page));
    let pool = (topic ? [topic] : topics.filter(t=>t.facts.length>1)).flatMap(t=>t.facts.map((f,i)=>({...f,topic:t,id:t.key+':'+i})));
    if (!pool.length) return 'I do not have a fact for that topic in ORBIT yet.';
    let available = pool.filter(f=>!seen.has(f.id));
    if (!available.length) {pool.forEach(f=>seen.delete(f.id)); available=pool;}
    const count = Math.min(available.length, /\b(?:three|3)\b/i.test(q)?3:/\b(?:five|5)\b/i.test(q)?5:/\bfacts\b/i.test(q)?3:1);
    const chosen=[];
    for(let i=0;i<count;i++){const f=available.splice(Math.floor(Math.random()*available.length),1)[0];seen.add(f.id);chosen.push(f);}
    lastStat=null;lastFact=chosen[chosen.length-1]; lastTopic=topic || lastFact.topic; lastKind='fact';
    return chosen.map(f=>`${f.topic.name} — ${f.h}\n${f.t}`).join('\n\n');
  }
  const stop = new Set('explain how does do the a an code work works this that is what why can you me please about on in of it function line show tell javascript html css page s'.split(' '));
  // Original symbolic AI: weighted token matching, context and compositional rules.
  const tokens = s => normalize(s.replace(/([a-z])([A-Z])/g,'$1 $2')).split(' ').filter(w=>w&&!stop.has(w));
  function describe(line) {
    const t=line.replace(/^\d+:\s*/, '').trim();
    if (!t || /^[};),]+$/.test(t)) return '';
    if (/^\/\//.test(t)) return '';
    let m;
    if ((m=t.match(/^(?:async )?function (\w+)\(([^)]*)\)/))) return `Defines ${m[1]} with ${m[2] || 'no explicit'} parameters. Its body runs when called.`;
    if ((m=t.match(/^(?:const|let|var) (\w+)\s*=\s*(.*)/))) return `Stores ${m[2].replace(/;$/,'')} in ${m[1]}.`;
    if ((m=t.match(/^if\s*\((.*)\)\s*\{/))) return `Checks whether ${m[1]} is true before executing this branch.`;
    if ((m=t.match(/(.*?)\.addEventListener\(["']([^"']+)/))) return `Registers a ${m[2]} event handler on ${m[1]}; the handler runs when that event occurs.`;
    if ((m=t.match(/^return\s+(.+)/))) return `Returns ${m[1].replace(/;$/,'')} to the caller.`;
    if (/requestAnimationFrame/.test(t)) return 'Schedules a callback before the browser repaints the next frame.';
    if (/\.textContent\s*=/.test(t)) return 'Changes the displayed text without interpreting it as HTML.';
    if ((m=t.match(/^([\w.]+)\s*=\s*(.*)/))) return `Updates ${m[1]} to ${m[2].replace(/;$/,'')}.`;
    if (/^for\b/.test(t)) return 'Starts a loop to repeat the enclosed operations.';
    if (/^<a\b/.test(t)) return 'Creates a clickable hyperlink to the destination in href.';
    if (/^<script\b/.test(t)) return 'Loads JavaScript from the specified source.';
    if (/^<[^/]/.test(t)) return 'Creates an HTML element with the listed attributes and content.';
    return '';
  }
  function explain(q) {
    lastKind='code';
    const words=tokens(q), query=normalize(q);
    const ranked=catalog.map(e=>({e,score:words.reduce((n,w)=>n+(tokens(e.name).includes(w)?12:0)+(tokens(e.tags).includes(w)?6:0)+(tokens(e.file).includes(w)?3:0),0)+(query.includes(normalize(e.name))?35:0)})).sort((a,b)=>b.score-a.score);
    const fileMatches=catalog.filter(e=>q.toLowerCase().includes(e.file.toLowerCase()));
    const lineRequest=q.match(/\blines?\s+(\d+)(?:\s*(?:-|to)\s*(\d+))?/i);
    let match=(fileMatches.length?ranked.find(x=>fileMatches.includes(x.e))?.e:ranked[0]?.score?ranked[0].e:null);
    if (/\b(this page|current page|page code)\b/i.test(q) || !match && !words.length) match=catalog.find(e=>e.name===(page==='sky'?'sky overview':page==='mission-log'?'mission overview':page==='compare'?'comparison table':worlds[page]?'world overview':'home overview'));
    if (!match && lastMatch && /\b(more|detail|again|line|it|that|why)\b/i.test(q)) match=lastMatch;
    if (!match) return 'I could not identify that code. Ask for a file or feature, such as explorer.js, weight calculator, cross-section, starfield, mission form, or sky map.';
    if(lineRequest && !fileMatches.length && lastMatch)match=lastMatch;
    if(lineRequest && lastMatch && fileMatches.some(e=>e.file===lastMatch.file))match=lastMatch;
    lastMatch=match;
    let source=match.code;
    if(lineRequest && window.ORBIT_SOURCES?.[match.file]) {
      const lines=window.ORBIT_SOURCES[match.file].split('\n'), start=Number(lineRequest[1]), end=Math.min(Number(lineRequest[2]||start),start+39,lines.length);
      if(start<1||start>lines.length||end<start)return `That line range is outside ${match.file} (1–${lines.length}).`;
      source=lines.slice(start-1,end).map((l,i)=>`${start+i}: ${l}`).join('\n');
    }
    const steps=source.split('\n').map(l=>{const d=describe(l);return d?`Line ${l.split(':')[0]}: ${d}`:'';}).filter(Boolean);
    return `${match.name} — ${match.file}\n\n${lineRequest?'Requested source range:':match.explanation}\n\n${steps.length?'How the recognized statements work:\n'+steps.join('\n')+'\n\n':''}Actual source excerpt:\n${source}`;
  }
  // Conversation state and semantic retrieval are implemented locally, without a model.
  let pending = null, lastStat = null, substantive = "", lastFact = null, lastAnswer = '', userName = '', preferred = null;
  const history = [];
  // Keep the conversation across page navigation when browser storage is available.
  try { const saved=JSON.parse(sessionStorage.getItem('orbit-chat-v2')||'null'); if(saved){pending=saved.pending||null;lastStat=saved.lastStat||null;substantive=saved.substantive||"";userName=saved.userName||'';lastTopic=topics.find(t=>t.key===saved.topic)||null;lastKind=saved.kind||'';lastMatch=catalog.find(e=>e.name===saved.match&&e.file===saved.file)||null;lastAnswer=saved.lastAnswer||'';history.push(...(saved.history||[]).slice(-30));for(const id of saved.seen||[])seen.add(id);} } catch (_) {}
  function persist(){try{sessionStorage.setItem('orbit-chat-v2',JSON.stringify({pending,lastStat,substantive,userName,topic:lastTopic?.key,kind:lastKind,match:lastMatch?.name,file:lastMatch?.file,lastAnswer,history,seen:[...seen]}));}catch(_) {}}
  const aliases = { 'red planet':'mars', 'our planet':'earth', 'ringed planet':'saturn', 'the moon':'moon', 'solar system':'sun' };
  const originalFind = findTopic;
  function resolve(q) { return originalFind(q) || topics.find(t=>Object.keys(aliases).some(a=>normalize(q).includes(a)&&aliases[a]===t.key)); }
  const canonical = s => normalize(s).replace(/\b(hottest|hot|cold|warm|temperature)\b/g,'temperature').replace(/\b(big|large|size|wide|diameter)\b/g,'diameter').replace(/\b(heavy|massive|mass)\b/g,'mass').replace(/\b(satellites|satellite|moons|moon)\b/g,'moons').replace(/\b(spin|rotation|day)\b/g,'day').replace(/\b(orbit|year)\b/g,'year').replace(/\b(air|atmosphere)\b/g,'atmosphere');
  const statPatterns = [ [/\b(hot|cold|temperature|warm|degrees)\w*\b/i,'temperature'], [/\b(how (big|wide|large)|diameter|size)\b/i,'diameter'], [/\b(mass|how heavy)\b/i,'mass'], [/\b(gravity|gravitational)\b/i,'gravity'], [/\b(moons|satellites|how many moons|a moon)\b/i,'moons'], [/\b(day|rotation period|spin period)\b/i,'day'], [/\b(year|orbital period|orbit period)\b/i,'year'], [/\b(atmosphere|air|breathe)\b/i,'atmosphere'], [/\b(distance|how far)\b/i,'distance'] ];
  function statKey(q){return statPatterns.find(([r])=>r.test(q))?.[1];}
  function stat(t,key){return worlds[t?.key]?.stats?.find(([label])=>canonical(label).includes(key));}
  const terms = s => [...new Set(canonical(s).split(' ').filter(w=>w.length>2&&!stop.has(w)))];
  function relevance(q,text){const a=terms(q).filter(w=>!topics.some(t=>normalize(t.name)===w)), b=terms(text);return a.reduce((n,w)=>n+(b.includes(w)?1:0),0)/Math.max(1,a.length);}
  function remember(q,response){lastAnswer=response;history.push({q,response});if(history.length>30)history.shift();persist();return response;}
  function spaceAnswer(q,t){
    const w=worlds[t?.key]; if(!t)return null;
    lastTopic=t;lastKind='space';
    const key=statKey(q), value=key&&stat(t,key);
    if(key)lastStat=key;else lastStat=null;
    if(value)return `${t.name} — ${value[0]}: ${value[1]}.`;
    if(/\b(missions?|visited|spacecraft|probes?|explorations?)\b/i.test(q)&&w?.missions?.length)return `Here are missions associated with ${t.name}:\n`+w.missions.map(m=>m.join(' — ')).join('\n');
    const records=[...(t.facts||[]),...(w?.anatomy?.items||[]).map(x=>({h:x.name,t:x.text}))];
    const ranked=records.map(f=>({f,score:relevance(q,f.h+' '+f.t)})).sort((a,b)=>b.score-a.score);
    if(ranked[0]?.score>=0.25&&!/^(?:tell me about|what is|what's|describe|introduce|learn about)\b/i.test(q)){lastFact=ranked[0].f;return `${t.name} — ${lastFact.h}\n${lastFact.t}`;}
    if(/^(?:tell me about|what is|what's|describe|introduce|learn about)\b/i.test(q)||normalize(q)===normalize(t.name))return w?`${t.name} is a ${w.type.toLowerCase()}. ${w.description}\nWhat interests you most: its gravity, temperature, moons, missions, or a fun fact?`:facts(t.name+' fact');
    return `I can look up ${t.name}'s recorded facts and statistics, but I don't have a reliable answer to that specific question. Try asking about its size, gravity, day length, or missions.`;
  }
  // Match complete social utterances, not keywords inside technical questions.
  function social(q){
    const n=normalize(q.replace(/[’‘']/g,''));
    const subject=lastKind==='code'?'the code':lastKind==='online'?lastOnlineTopic:lastTopic?.name;
    if(/^(?:hi|hello|hey|hiya|good morning|good afternoon|good evening)$/.test(n))return 'Hello! What would you like to explore?';
    if(/^(?:bye|goodbye|good night|see you|see ya)$/.test(n))return 'See you on your next orbit!';
    if(/^(?:(?:wow|oh|oh wow|omg|haha|lol|woah|whoa|well) )?(?:(?:thats|that is|it is|its|this is|i think thats) )?(?:(?:so|really|very|pretty|super|quite|actually|absolutely|too|incredibly|such a) )*(?:cool|awesome|amazing|interesting|fascinating|incredible|nice|neat|wild|crazy|mind blowing|impressive|great|funny|surprising|unbelievable|brilliant|sick|insane|good|excellent|wonderful|fantastic|lovely|perfect|helpful|alright|fine|sweet|superb|outstanding)(?: (?:fact|stuff|indeed|though|lol|haha|wow|thanks|thank you))?$/.test(n)||/^(?:wow|woah|whoa|omg|haha|lol|no way|i love (?:that|it)|i like (?:that|it)|i didnt know that|i never knew that|thats news to me)$/.test(n))return subject?`Glad you found that interesting! Want to explore more about ${subject}?`:'Glad you found that interesting! What would you like to explore next?';
    if(/^(?:sounds good|all good|well done|good job|nice work|good work|great job|thats enough|okay great|ok great|okay good|ok good|fair enough|roger|noted|alr|alright|ok|okay|yup|yep|yeah|yes|sure|absolutely|of course)$/.test(n)&&!pending)return "Great! What would you like to explore next?";
    if(/^(?:(?:oh|ah|okay|ok|alright|yeah|yep|yes) )?(?:i see|i get it(?: now)?|got it|makes sense|that makes sense|understood|i understand(?: now)?|clear now|that helps|thats helpful|perfect|that explains it)(?: (?:thanks|thank you|now))?$/.test(n))return 'Great! Feel free to ask a follow-up or explore another topic.';
    if(/^(?:(?:oh|well|okay|ok) )?(?:thanks|thank you|thx|cheers|ty|thank u)(?: (?:so much|a lot|very much|for that|for explaining|for the explanation|for your help|mate|bro))?$/.test(n))return 'You’re welcome! Happy to help.';
    if(/^(?:how are you(?: doing)?|hows it going|whats up|how do you feel)$/.test(n))return 'I’m ready to explore! What are you curious about today?';
    if(/^(?:no thanks|no thank you|not now|maybe later|im good|thats all|nothing else|nope|no)$/.test(n))return 'No problem! I’m here whenever you want to explore again.';
    if(/^(?:im confused|i dont get it|i dont understand|that doesnt make sense|im lost|huh|what do you mean)$/.test(n))return lastAnswer?'No worries. Which part would you like me to explain more simply? You can quote a word or line from my previous answer.':'Tell me what you are stuck on and I’ll try to explain.';
    return null;
  }
  function respond(q){
    const n=normalize(q), explicit=resolve(q), current=topics.find(t=>t.key===page), previous=lastTopic;
    const named=q.match(/^(?:my name is|call me)\s+([a-z][a-z '-]{0,35})[.!]?$/i);
    if(named){userName=named[1].trim();return `Nice to meet you, ${userName}! What shall we explore?`;}
    if(/\b(my name|who am i)\b/.test(n))return userName?`You asked me to call you ${userName}.`:'I do not know your name yet. You can say “Call me Alex”.';
    if(/^(hi|hello|hey|good morning|good evening)[ !?.]*$/i.test(q))return `Hello${userName?', '+userName:''}! ${previous?'Want to keep exploring '+previous.name+' or try something new?':'Would you like to explore space or learn how this website works?'}`;
    if(/^(thanks|thank you|thx|cheers)( a lot| so much)?[ !.]*$/i.test(q))return 'You’re welcome! Ask me anything else about space or ORBIT’s code.';
    if(/^(wow|cool|nice|awesome|interesting|amazing|really)[ !?.]*$/i.test(q))return previous?`It is fascinating! Want to know more about ${previous.name}?`:'Space is full of surprises. Want a fun fact?';
    if(/^(bye|goodbye|see you)[ !.]*$/i.test(q))return 'See you on your next orbit!';
    if(/\b(who are you|what are you|are you (an? )?ai|how were you built|how do you work|what can you do|help)\b/i.test(q))return 'I am ORBIT’s original symbolic AI assistant. I use local language rules, ranked knowledge retrieval and conversation memory, not an external AI model. I can explain source code, answer questions about worlds, compare statistics and share facts.';
    if(/\b(forget|reset|clear)\b.*\b(chat|conversation|memory|everything)\b/i.test(q)){pending=null;lastStat=null;substantive="";window.OrbitTutor?.reset();lastTopic=null;lastKind='';lastMatch=null;lastFact=null;userName='';preferred=null;seen.clear();history.length=0;return 'Conversation context reset. What would you like to explore?';}
    if(/\b(what were we|what did we|what was i|what did i ask|recap|summarize our)\b/i.test(q))return history.length?'Our recent conversation:\n'+history.slice(-5).map(x=>'• '+x.q).join('\n'):'We have not discussed anything yet.';
    if(/\b(compare|versus|vs|difference between|bigger than|hotter than|more moons)\b/i.test(q)){
      let ts=topics.filter(t=>t.aliases.some(a=>(' '+n+' ').includes(' '+normalize(a)+' ')));
      if(ts.length===1&&previous&&previous!==ts[0])ts.unshift(previous);
      if(ts.length>=2){const key=statKey(q);lastTopic=ts[ts.length-1];lastKind='space';lastStat=key||null;return ts.map(t=>{const w=worlds[t.key];return t.name+': '+(key?(stat(t,key)?.join(': ')||'Statistic unavailable'):(w?.stats||[]).slice(0,6).map(x=>x.join(': ')).join('; ')||'No comparable statistics');}).join('\n\n');}
      pending={type:'compare',first:ts[0]?.name||null,question:q};return 'Which two celestial bodies would you like me to compare?';
    }
    if(/\b(facts?|trivia|surprise|random)\b/i.test(q)&&!/\b(code|source|function)\b/i.test(q))return facts(explicit? q+' '+explicit.name:q);
    const codeFollow=lastKind==='code'&&/^(why|how|what about|and|can you|could you|more|simpler|shorter|show|explain|line|again|make|break|could|can)\b/i.test(q)&&!explicit&&!statKey(q);
    if(/\b(code|javascript|html|css|function|algorithm|programming|source|script|implemented|implementation)\b/i.test(q)||/\b(lines? \d+|how .*(calculator|starfield|renderer|button|form|animation))\b/i.test(q)||codeFollow){
      if(lastMatch&&codeFollow&&/\b(simple|simpler|short|shorter|summarize|beginner|plain english)\b/i.test(q))return lastMatch.explanation;
      if(lastMatch&&codeFollow&&!/\b(lines? \d+)\b/i.test(q)&&!catalog.some(e=>n.includes(normalize(e.name))))return explain(lastMatch.name+' '+lastMatch.file+' '+q);
      return explain(codeFollow&&lastMatch&&!/\.(js|html|css)\b/i.test(q)?lastMatch.file+' '+q:q);
    }
    if(/^(yes|sure|okay|ok|please|go on|another|more|again|next)[ !?.]*$/i.test(q))return facts((previous?.name||'')+' another fact');
    if(/\b(another|more|again)\b/i.test(q)&&lastKind==='fact'&&!statKey(q))return facts((explicit?.name||previous?.name||'')+' another fact');
    if(explicit||statKey(q)||/\b(it|its|they|there|that|this planet)\b/i.test(q)&&previous){return spaceAnswer(q,explicit||previous||current)||(pending={type:'stat',question:q},'Which world are you asking about?');}
    if(/\b(explain|how does|how do|how is)\b/i.test(q)&&catalog.some(e=>normalize(e.name)!=='explain'&&normalize(q).includes(normalize(e.name))))return explain(q);
    if(/\b(what page|where am i)\b/i.test(q))return `You are on ${current?.name||page==='index'?'the '+(current?.name||'home')+' page':page+' page'}.`;
    if(/\b(repeat|say that again)\b/i.test(q)&&lastAnswer)return lastAnswer;
    return 'I’m not sure I understood. I can discuss space and ORBIT’s source code. '+(previous?'Are you still asking about '+previous.name+'?':'Which world or website feature do you mean?');
  }
  // Dialogue manager: preserve the subject and the last substantive answer, not merely the last turn.
  function local(raw){
    let q=raw.trim(); if(!q)return 'What would you like to explore?';
    const n=normalize(q.replace(/[’‘']/g,''));
    const done=(answer,content=true)=>{if(content)substantive=answer;return remember(raw,answer);};
    if(/\b(reset|clear|forget)\b.*\b(chat|conversation|memory|everything)\b/i.test(q))return done(respond(q),false);
    // Never rewrite pasted code or file names. Expand informal speech only in ordinary questions.
    if(!/```|\.(?:js|html|css)\b|^explain (?:this )?code\s*:/i.test(q)){
      q=q.replace(/\b(?:pls|plz)\b/gi,'please').replace(/\babt\b/gi,'about').replace(/\bu\b/gi,'you').replace(/\bwanna\b/gi,'want to').replace(/\bcuz\b/gi,'because').replace(/\bfunfact(s?)\b/gi,'fun fact$1');
      // Acknowledge conversational openings but answer the actual question after them.
      q=q.replace(/^(?:(?:wow|oh|ah|okay|ok|cool|nice|thanks|thank you|awesome|lol|wait|actually)[,!;.]+\s*)+/i,'').trim()||raw;
      q=q.replace(/^(?:no[,.!]?\s+)?(?:i meant|i mean|instead of that)\s+/i,'');
    }
    const topic=resolve(q), key=statKey(q), tutor=window.OrbitTutor;
    const isBareTopic=topic&&normalize(q)===normalize(topic.name);
    if(pending && (topic||/^(?:both|either)$/i.test(q))){
      const p=pending;pending=null;
      if(p.type==='stat')q=p.question+' '+q;
      if(p.type==='compare')q=p.question+' '+(p.first||'')+' '+q;
    }
    if(/^(?:repeat|say that again|what did you just say|can you repeat that)[?.! ]*$/i.test(q)&&substantive)return done(substantive,false);
    const casual=social(raw)||social(q);
    if(casual){
      if(/confused|dont understand|dont get|lost|what do you mean/.test(n)&&lastKind==='code'){
        const answer=tutor?.answer('make it simpler',page);if(answer)return done('Let me explain that more simply.\n'+answer);
      }
      if(lastKind!=='online'&&/glad you found/i.test(casual))pending={type:'offer',topic:lastTopic?.name,kind:lastKind};
      if(/no problem/i.test(casual))pending=null;
      return done(casual,false);
    }
    if(/^(?:yes|yeah|yep|yup|sure|go ahead|why not|of course|absolutely|please|sounds good)[!.? ]*$/i.test(q)){
      const p=pending;pending=null;
      if(p?.type==='offer'&&p.kind==='code')return done(tutor?.answer('next lines',page)||'Which part of the code should we explore?');
      if(p?.type==='offer'&&p.kind==='lesson')return done(tutor?.answer('explain that',page)||substantive);
      if(lastKind==='fact'||p?.type==='offer')return done(facts((p?.topic||lastTopic?.name||'')+' another fact'));
      return done(lastTopic?`What would you like to learn about ${lastTopic.name}: its gravity, moons, temperature or something else?`:'Would you prefer a space fact or a code explanation?',false);
    }
    if(pending?.type==='offer')pending=null;
    // Ellipsis: “and Venus?”, “what about Jupiter?”, or a corrected subject inherits the last requested property.
    if(topic&&lastStat&&(isBareTopic||/^(?:and|what about|how about|instead|actually)\b/i.test(q)||/^(?:no|i meant|i mean)\b/i.test(raw))&&!key&&!/\b(fact|code|compare|tell me|explain)\b/i.test(q))q=topic.name+' '+lastStat;
    if(!topic&&lastTopic&&/^(?:and\s+)?(?:how many|how much|how long|how far|how hot|how big|how heavy|what about|and)\b/i.test(q)&&key)q+=' '+lastTopic.name;
    if(/^(?:more|tell me more|go on|continue|next|another|again|more please)[!.? ]*$/i.test(q)){
      if(lastKind==='code') {const a=tutor?.answer('next lines',page);if(a)return done(a);}
      if(lastKind==='lesson'){const a=tutor?.answer('explain that',page);if(a)return done(a);}
      if(lastTopic)return done(facts(lastTopic.name+' another fact'));
    }
    if(lastKind==='lesson'&&/^(?:why|how come|how so|why is that)[?.! ]*$/i.test(q))return done('Which part of that explanation would you like to understand in more depth?',false);
    if(lastKind==='fact'&&lastFact&&/^(?:why|how come|how so|why is that|how does that happen)[?.! ]*$/i.test(q))return done(`You are asking about “${lastFact.h}”. Here is the explanation in ORBIT’s data: ${lastFact.t}\nI don't have a more detailed cause recorded for that fact.`,false);
    if(lastKind==='code'&&!topic&&/^(?:can you |could you |please )?(?:break (?:it|that) down|simplify (?:it|that)|explain (?:it|that) (?:again|better|simply)|in (?:simple|plain) (?:words|english)|make (?:that|it) easier)/i.test(q))q='make it simpler';
    // Route explicit planet statistics before the code tutor's broad follow-up matcher.
    let a;
    if(!tutor?.featureIntent(q,page)&&resolve(q)&&statKey(q)&&!/\b(code|function|calculator|compare|versus|vs|difference)\b/i.test(q)&&!/^(?:why|what is|explain)\b/i.test(q))a=spaceAnswer(q,resolve(q));
    else {
      if(lastKind!=='code'&&tutor?.context()?.active)tutor.reset();
      a=tutor?.answer(q,page);
      if(a!=null){const state=tutor?.context();lastKind=state?.lesson?'lesson':'code';if(lastKind==='code')lastStat=null;}
      else a=respond(q);
    }
    if(/^I’m not sure I understood/.test(a)){
      if(lastKind==='code')a='Are you asking about the code we were discussing, or a different part of ORBIT? You can name a function, file or line.';
      else if(lastKind==='lesson')a='Which part of that astronomy explanation would you like to explore further?';
      else if(lastTopic)a=`Are you asking about ${lastTopic.name}, or changing topics? Tell me what you want to know about it.`;
      else a='I can help with astronomy or ORBIT’s programming. Which subject are you interested in?';
      return done(a,false);
    }
    return done(a);
  }
  window.ORBITAssistant = { answer: local, history:()=>history.slice(), onlineAnswer:learningAnswer };
  const root=document.createElement('div');root.id='orbit-chat';
  root.innerHTML=`<button class="oc-launch" type="button" aria-expanded="false" aria-controls="oc-panel">✦ Ask ORBIT</button><section id="oc-panel" hidden aria-label="ORBIT assistant"><header><div><strong>✦ ORBIT Assistant</strong><small id="oc-mode">Combined AI • memory + live research</small></div><button type="button" class="oc-close" aria-label="Close chat">×</button></header><div class="oc-log" role="log" aria-live="polite"></div><label style="font-size:12px;padding:6px 10px;display:block"><input id="oc-share" type="checkbox" checked> Online research &amp; shared public topic cache (not chat history)</label><div class="oc-aid" hidden><button type="button" id="oc-aid-toggle">Enable free on-device AI aid</button><span id="oc-aid-status" role="status"></span></div><div class="oc-quick"><button type="button">Fun fact</button><button type="button">Explain this page's code</button><button type="button">Random space fact</button></div><form><textarea rows="2" aria-label="Your message" placeholder="Ask about any public topic or ORBIT code…" maxlength="12000" required></textarea><button type="submit">Send</button></form></section>`;
  document.body.append(root);
  const $=s=>root.querySelector(s), panel=$('#oc-panel'), launch=$('.oc-launch'), input=$('textarea'), log=$('.oc-log'), mode=$('#oc-mode');
  if(window.OrbitAIAid){
    const area=$('.oc-aid'),toggle=$('#oc-aid-toggle'),status=$('#oc-aid-status');
    window.OrbitAIAid.status().then(s=>{if(s==='unavailable')return;area.hidden=false;status.textContent=s==='available'?'Model ready on this device.':'Optional browser model download required.';});
    toggle.onclick=async()=>{if(window.OrbitAIAid.active()){window.OrbitAIAid.disable();toggle.textContent='Enable free on-device AI aid';status.textContent='Off';return;}toggle.disabled=true;status.textContent='Preparing browser model…';const ok=await window.OrbitAIAid.enable(p=>{status.textContent='Model download '+p+'%';});toggle.disabled=false;toggle.textContent=ok?'Disable on-device AI aid':'Enable free on-device AI aid';status.textContent=ok?'Active · no cloud AI calls':'Unavailable; ORBIT core still works.';};
  }
  function renderText(el,msg){el.textContent='';const re=/https:\/\/[^\s<>]+/g;let end=0;for(const m of msg.matchAll(re)){el.append(document.createTextNode(msg.slice(end,m.index)));const a=document.createElement('a');a.href=m[0];a.textContent=m[0];a.target='_blank';a.rel='noopener noreferrer';el.append(a);end=m.index+m[0].length;}el.append(document.createTextNode(msg.slice(end)));}
  function add(who,msg){const el=document.createElement('div');el.className='oc-msg '+who;if(who==='bot'&&document.createTextNode)renderText(el,msg);else el.textContent=msg;log.append(el);log.scrollTop=log.scrollHeight;return el;}
  for(const item of history.slice(-10)){add('user',item.q);add('bot',item.response);}
  add('bot',`Welcome, explorer! ${worlds[page]?'You are exploring '+worlds[page].name+'.':page==='sky'?'You are exploring the night sky.':'Ask me about space or ORBIT’s code.'} What would you like to discover?`);
  function open(v){panel.hidden=!v;launch.setAttribute('aria-expanded',String(v));if(v){log.scrollTop=log.scrollHeight;input.focus();}else launch.focus();}
  launch.onclick=()=>open(panel.hidden);$('.oc-close').onclick=()=>open(false);
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)open(false);});
  // Reveal a locally generated answer progressively; no network streaming is involved.
  const sendButton=$('form button'), quickButtons=[...root.querySelectorAll('.oc-quick button')];
  let animation=null, following=true;
  function scrollToLatest(){log.scrollTop=log.scrollHeight;}
  log.addEventListener('scroll',()=>{if(!panel.hidden)following=log.scrollHeight-log.scrollTop-log.clientHeight<32;});
  function addFeedback(el,text){
    if(!document.createTextNode||!/^ORBIT overview/.test(text))return;
    const actions=document.createElement('div');actions.className='oc-feedback';
    const status=document.createElement('span');status.setAttribute('role','status');
    for(const [label,rating] of [['Helpful','helpful'],['Needs correction','needs correction']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{try{const raw=localStorage.getItem('orbit-feedback-v1');const rows=raw?JSON.parse(raw):[];rows.push({topic:text.split('\n')[0].replace(/^ORBIT overview — /,''),rating,date:new Date().toISOString()});localStorage.setItem('orbit-feedback-v1',JSON.stringify(rows.slice(-100)));status.textContent='Feedback saved on this device.';}catch(_){status.textContent='Local storage unavailable.';} };actions.append(b);}
    const copy=document.createElement('button');copy.type='button';copy.textContent='Copy answer';copy.onclick=async()=>{try{await navigator.clipboard.writeText(text);status.textContent='Answer copied.';}catch(_){status.textContent='Copy unavailable; select answer text manually.';}};actions.append(copy,status);el.append(actions);
  }
  function finishTyping(){
    if(!animation)return;
    const {el,text,timer}=animation;clearTimeout(timer);animation=null;
    if(document.createTextNode)renderText(el,text);else el.textContent=text;el.classList.remove('oc-typing');addFeedback(el,text);log.setAttribute('aria-busy','false');
    busy=false;mode.textContent='Combined AI • memory + live research';sendButton.textContent='Send';sendButton.type='submit';
    quickButtons.forEach(b=>b.disabled=false);if(following)scrollToLatest();
  }
  function typeAnswer(text){
    mode.textContent='ORBIT is typing…';
    const el=add('bot','');el.classList.add('oc-typing');
    const chars=Array.from(text), reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    animation={el,text,timer:null};let position=0;
    const step=Math.max(2,Math.ceil(chars.length/300));
    function tick(){
      position=Math.min(chars.length,position+step);el.textContent=chars.slice(0,position).join('');
      if(following&&!panel.hidden)scrollToLatest();
      if(position>=chars.length)finishTyping();else animation.timer=setTimeout(tick,22);
    }
    if(reduced)finishTyping();else animation.timer=setTimeout(tick,180);
  }
  // Learning is opt-in; normal conversations stay in the original local engine.
  async function learningAPI(action,data={}) {
    return window.OrbitCloud.api(action,data);
  }
  let previousQuestion='', lastOnlineTopic='', lastResearchTopic='';
  try{lastOnlineTopic=sessionStorage.getItem('orbit-online-topic')||'';}catch(_){}
  function onlineContext(topic){lastOnlineTopic=topic;lastKind='online';lastTopic=null;lastStat=null;pending=null;window.OrbitTutor?.reset();try{sessionStorage.setItem('orbit-online-topic',topic);}catch(_){}}
  function replaceAnswer(answer){if(history.length)history[history.length-1].response=answer;lastAnswer=answer;substantive=answer;persist();return answer;}
  function shareEnabled(){return root.querySelector('#oc-share').checked;}
  
  try{previousQuestion=sessionStorage.getItem('orbit-learning-last')||'';}catch(_){}
  // Extract and rank supporting passages, preserving their provenance.
  async function combinedResearch(topic,localEvidence){
    const [memory,web]=await Promise.allSettled([learningAPI('lookup',{topic}),learningAPI('autoResearch',{topic,fresh:true})]);
    const passages=[],sources=[];lastResearchTopic=web.status==='fulfilled'&&web.value?.topic?web.value.topic:topic;const key=s=>normalize(s).replace(/\s+/g,' ').trim();
    function addPassage(text,origin,refs=[]){text=text.trim();if(!text)return;const k=key(text);if(k.length<12)return;
      const words=new Set(k.split(' '));const duplicate=passages.find(p=>{const other=new Set(key(p.text).split(' '));const common=[...words].filter(w=>other.has(w)).length;return k===key(p.text)||common/Math.max(1,words.size+other.size-common)>.82;});
      if(duplicate){if(!duplicate.origins.includes(origin))duplicate.origins.push(origin);for(const u of refs)if(!duplicate.refs.includes(u))duplicate.refs.push(u);return;}passages.push({text,origins:[origin],refs:[...refs]});}
    function ingest(result,origin){if(result.status!=='fulfilled'||!result.value)return;const x=result.value;
      const raw=x.rawAnswer||x.answer||'';const parts=raw.split(/\n\s*Sources\s*\n/i);const body=parts[0].replace(/^.*? — overview\n/i,'').replace(/^Overview[^\n]*\n*/i,'').replace(/\n(?:Retrieved from shared memory|Saved to shared reference memory|Not stored|Not submitted)[^\n]*$/i,'');
      const byNumber=new Map();for(const m of (parts[1]||'').matchAll(/^\[(\d+)\]\s+[^\n]+\n(https:\/\/[^\s]+)$/gm))byNumber.set(Number(m[1]),m[2]);for(const block of body.split(/\n\s*\n/)){const m=block.match(/\s*\[(\d+)\]\s*$/);const t=block.replace(/\s*\[\d+\]\s*$/,'').trim();addPassage(t,origin,m&&byNumber.has(Number(m[1]))?[byNumber.get(Number(m[1]))]:[]);}
      for(const url of raw.match(/https:\/\/[^\s<>]+/g)||[])if(!sources.includes(url))sources.push(url);
      if(x.sourceUrl&&!sources.includes(x.sourceUrl))sources.push(x.sourceUrl);
    }
    if(localEvidence)addPassage(localEvidence.replace(/\nWhat interests you most:[^\n]*$/i,''),'ORBIT local knowledge');
    ingest(web,'Live web');ingest(memory,'Shared memory');
    if(!passages.length)return 'I could not find a reliable overview for '+topic+'. '+(web.status==='rejected'?web.reason.message:'Try a more specific question.');
    const terms=key(topic).split(' ').filter(w=>w.length>2);const rank=p=>terms.filter(w=>key(p.text).split(' ').includes(w)).length;
    passages.sort((a,b)=>rank(b)-rank(a));
    const out=['ORBIT overview — '+lastResearchTopic];
    if(lastResearchTopic.toLowerCase()!==topic.toLowerCase())out.push('Interpreted your topic as: '+lastResearchTopic+'.');
    const aid=await window.OrbitAIAid?.explain(lastResearchTopic,passages);
    if(aid)out.push('Optional on-device explanation (AI-assisted draft; verify against numbered evidence below):\n'+aid);
    out.push('Supporting evidence (quoted where available; not independently verified):',...passages.slice(0,10).map((p,i)=>'['+(i+1)+'] '+p.text+'\n['+p.origins.join(' + ')+(p.refs.length?' · '+p.refs.map(u=>'source '+(sources.indexOf(u)+1)).join(', '):'')+']'));
    const quantities=new Map(),conflicts=[];
    for(const p of passages){for(const m of p.text.matchAll(/\b([a-z][a-z -]{2,30})\s+(?:is|was|are|were|of)\s+(?:about|approximately|around)?\s*([0-9]+(?:\.[0-9]+)?)\s*(km|kg|degrees celsius|°c|years|million years|billion years)\b/gi)){const k=m[1].toLowerCase().trim()+' '+m[3].toLowerCase();const val=Number(m[2]);if(quantities.has(k)&&Math.abs(quantities.get(k)-val)>Math.max(1,Math.abs(val)*.15)&&!conflicts.includes(k))conflicts.push(k);else if(!quantities.has(k))quantities.set(k,val);}}
    if(conflicts.length)out.push('Possible numerical discrepancy: '+conflicts.slice(0,3).join('; ')+'. Check the sources and measurement context before relying on these figures.');
    if(sources.length)out.push('Evidence coverage: '+sources.length+' linked source'+(sources.length===1?'':'s')+'. Source count is not a confidence score.');
    if(memory.status==='fulfilled'&&memory.value?.retrievedAt){const age=Date.now()-Date.parse(memory.value.retrievedAt);if(age>30*86400000)out.push('Shared knowledge was last updated over 30 days ago; check the live results for newer evidence.');}
    if(sources.length)out.push('Sources\n'+sources.map((u,i)=>`${i+1}. ${u}`).join('\n'));
    if(memory.status==='fulfilled'&&memory.value)out.push('Shared memory checked: matching knowledge found.');else if(memory.status==='rejected')out.push('Shared memory could not be checked.');else out.push('Shared memory checked: no matching entry.');
    if(web.status==='fulfilled'&&web.value){const x=web.value;
      if(x.storageStatus==='enriched')out.push('Shared knowledge improved: revision '+x.revision+'; '+x.addedPassages+' new supporting passages saved.');
      else if(x.storageStatus==='already_saved')out.push('Shared memory checked: no distinct new evidence to add. Existing knowledge retained.');
      else if(x.storageStatus==='legacy_memory_preserved')out.push('Previous shared knowledge retained; this older entry could not be safely merged.');
      else out.push(x.storageStatus==='partially_saved'?'Live research completed; eligible portions saved.':x.shared?'Live research completed; shared memory entry confirmed.':'Live research completed; not saved.');
    }else out.push('Live research unavailable: '+(web.reason?.message||'No relevant results.'));
    return out.join('\n\n');
  }
  async function learningAnswer(q){
    // Social turns never enter shared prediction or research and do not replace the last research question.
    if(social(q)||/^(?:hi|hey|hello|hiya|good morning|good afternoon|good evening|good night|bye|goodbye|see you|see ya|ok|okay|alr|alright|yes|yeah|yep|yup|sure|go ahead|sounds good|of course|absolutely)[!?. ,]*$/i.test(q.trim()))return local(q);
    // Teach from indexed source, not public web search. Keep quiz and simplification turns local.
    const tutor=window.OrbitTutor;
    if(tutor?.featureIntent(q,page))return local(q);
    if(lastKind==='code'&&tutor?.context()?.active&&tutor.isTeachingFollow(q))return local(q);
    if(Object.keys(window.ORBIT_SOURCES||{}).some(f=>q.toLowerCase().includes(f.toLowerCase()))||/```|^explain (?:this )?code\s*:/i.test(q))return local(q);
    if(/\b(?:function|variable|symbol)\s+[\w$]+/i.test(q)&&/^(?:explain|show|describe|teach me about)\b/i.test(q)){
      const name=q.match(/\b(?:function|variable|symbol)\s+([\w$]+)/i)[1];
      if(Object.keys(window.ORBIT_SOURCES||{}).some(f=>/\.js$/.test(f)&&tutor?.symbols(f).some(x=>x.name===name)))return local(q);
    }
    const teach=q.match(/^learn\s*:\s*(.+?)\s*=>\s*(.+)$/i);
    const correct=q.match(/^correct my question\s*:\s*(.+)$/i);
    const research=q.match(/^(?:research and share|research|search online|look up online)\s*:\s*(.+)$/i);
    const stats=/^(?:learning stats|what have you learned)\??$/i.test(q);
    const clear=/^clear learned data$/i.test(q);
    if(teach||correct||research||stats||clear){
      try{
        if(teach||correct){const phrase=teach?teach[1]:previousQuestion;const canonical=teach?teach[2]:correct[1];if(!phrase)return remember(q,'Ask a standalone question first, or use learn: phrase => clearer question.');await learningAPI('teach',{phrase,canonical});return remember(q,'Submitted for automatic validation or owner review. Once approved, I can interpret “'+phrase+'” as “'+canonical+'” in future sessions.');}
        if(clear){await learningAPI('clear');return remember(q,'All saved learning examples and online references cleared.');}
        if(stats){const x=await learningAPI('stats');return remember(q,`Learned question examples: ${x.examples}. Cached online sources: ${x.sources + (x.autoSources||0)}.`);}
        const share=/^research and share/i.test(q);const x=share?await learningAPI('autoResearch',{topic:research[1]}):await learningAPI('research',{topic:research[1],share:false});if(x.topic){onlineContext(x.topic);}return remember(q,x.answer);
      }catch(e){return remember(q,'Learning/online mode could not complete this request. '+e.message+' Check your internet connection and Supabase setup.');}
    }
    if(/^(?:clear|reset|forget)\b.*\b(?:chat|conversation|memory|everything)\b/i.test(q)){lastOnlineTopic='';previousQuestion='';try{sessionStorage.removeItem('orbit-online-topic');}catch(_){}try{sessionStorage.removeItem('orbit-learning-last');}catch(_){}return local(q);}
    const natural=q.match(/^(?:no[,!]?\s+)?(?:i meant|i mean|actually i meant)\s+(.+)$/i);
    if(natural&&previousQuestion&&shareEnabled()&&window.OrbitCloud?.researchTopic(previousQuestion)&&window.OrbitCloud?.researchTopic(natural[1])){
      try{await learningAPI('teach',{phrase:previousQuestion,canonical:natural[1]});}catch(_){}
    }
    const follow=lastKind==='online'&&lastOnlineTopic&&/^(?:(?:please|can you|could you)\s+)*(?:repeat|tell me more|more about (?:it|them)|what was that|more|go on|explain further)[?.! ]*$/i.test(q);
    const more=!!follow&&!/^(?:repeat|what was that)/i.test(q.replace(/^please\s+/i,''));
    const contextual=lastKind==='online'&&lastOnlineTopic&&/^(?:how|why|what|when|where)\b/i.test(q)&&/\b(it|they|them|its|their)\b/i.test(q)?q.replace(/\b(it|they|them|its|their)\b/gi,lastOnlineTopic):q;
    const effective=natural?natural[1]:follow?lastOnlineTopic:contextual;
    if(follow&&!more)return remember(q,substantive||lastAnswer);
    if(follow&&more&&shareEnabled()){try{mode.textContent='Researching more about '+lastOnlineTopic+'…';const x=await combinedResearch((lastOnlineTopic+' details').slice(0,120),'');onlineContext((lastResearchTopic||lastOnlineTopic).replace(/ details$/i,''));return remember(q,x);}catch(e){return remember(q,'Further research could not complete: '+e.message);}}
    previousQuestion=q;try{sessionStorage.setItem('orbit-learning-last',q);}catch(_){}
    let interpreted=effective;
    if(window.OrbitCloud){
      try{const x=await learningAPI('predict',{question:effective});if(x.match)interpreted=x.match.canonical;}catch(_){}
    }
    if(tutor?.featureIntent(interpreted,page))return local(interpreted);
    const priorKind=lastKind;
    const explicitCode=/\.(?:js|html|css)\b|\b(?:line(?:s)? \d+|(?:this|your|orbit.s|website.s|page.s|source) code|(?:weight|light.year) calculator code)\b|^(?:explain|show|read) (?:the )?(?:code|function)\s*:|```/i.test(interpreted);
    const directTopic=!explicitCode&&window.OrbitCloud?.researchTopic(interpreted);
    if(directTopic){pending=null;if(lastKind==='code'){lastKind='';lastMatch=null;window.OrbitTutor?.reset();}}
    let answer=local(interpreted);
    if(directTopic&&lastKind==='code'){lastKind='';lastMatch=null;window.OrbitTutor?.reset();answer=replaceAnswer('I do not have a local answer for '+directTopic+'.');}
    if(history.length){history[history.length-1].q=q;persist();}
    const gap=/^(?:I[’']m not sure|I can help with|I can look up|Are you asking|Which part|Which subject|Which world|I do not have|I don't have|I couldn.t find|What would you like)/i.test(answer);
    const resolvedFollow=lastTopic&&priorKind!=='code'&&/^(?:how|why|what|when|where)\b/i.test(interpreted)&&/\b(it|its|they|their|them)\b/i.test(interpreted)?interpreted.replace(/\b(it|its|they|their|them)\b/gi,lastTopic.name):interpreted;
    const onlineTopic=!explicitCode&&!social(q)&&!(lastKind==='code'&&/^(?:make (?:it|that) simpler|simplify|next lines|show lines|break (?:it|that) down)/i.test(q))&&window.OrbitCloud?.researchTopic(resolvedFollow);
    // One combined pipeline: independent cache lookup and fresh research every eligible turn.
    if(onlineTopic&&shareEnabled()){
      const localEvidence=gap||/I (?:don't|do not) have|Which world|What would you like/i.test(answer)?'':answer;
      mode.textContent='Combining local knowledge, shared memory and live web research…';
      const combined=await combinedResearch(onlineTopic,localEvidence);
      onlineContext(lastResearchTopic||onlineTopic);return replaceAnswer(combined);
    }
    return answer;
  }
  async function send(q){q=q.trim();if(!q||busy)return;busy=true;following=true;input.value='';add('user',q);
    mode.textContent='ORBIT is preparing a response…';sendButton.textContent='Skip';sendButton.type='button';quickButtons.forEach(b=>b.disabled=true);log.setAttribute('aria-busy','true');
    let answer;try{answer=await learningAnswer(q);}catch(e){answer='I could not process that question. Try a specific topic or source file.';}
    typeAnswer(answer);input.focus();
  }
  sendButton.onclick=e=>{if(busy){e.preventDefault();finishTyping();}};
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!busy)send(input.value);}});
  $('form').addEventListener('submit',e=>{e.preventDefault();if(busy)finishTyping();else send(input.value);});root.querySelectorAll('.oc-quick button').forEach(b=>b.onclick=()=>send(b.textContent));
})();
