"use strict";
(() => {
  const all = selector => [...document.querySelectorAll(selector)];
  const get = id => document.getElementById(id);
  function switchPanels(kind, withNavigation) {
    const buttons=all("[data-"+kind+"]"), panels=all("[data-"+kind+"-panel]");
    if(!buttons.length||buttons.length!==panels.length)return;
    let selected=0;
    function select(index) {
      if(index<0||index>=buttons.length)return;
      selected=index;
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
      panels.forEach((p,i)=>p.hidden=i!==index);
      if(withNavigation){
        get("evidence-prev").disabled=index===0;
        get("evidence-next").disabled=index===buttons.length-1;
        get("evidence-position").textContent=(index+1)+" / "+buttons.length;
      }
    }
    buttons.forEach((b,i)=>b.addEventListener("click",()=>select(i)));
    if(withNavigation){
      get("evidence-prev").addEventListener("click",()=>select(selected-1));
      get("evidence-next").addEventListener("click",()=>select(selected+1));
    }
    select(0);
  }
  switchPanels("evidence",true);
  switchPanels("path",false);
  // Keep the temporal comparator fixed; only filter the cross-sectional snapshot.
  const hospitalFilters=all("[data-hospital-filter]");
  const childPoints=all('[data-hospital-point="child"]');
  hospitalFilters.forEach(button=>button.addEventListener("click",()=>{
    const other=button.dataset.hospitalFilter==="other";
    hospitalFilters.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    childPoints.forEach(p=>{p.style.display=other?"none":"";});
    get("snapshot-r").textContent=other?"r = 0.70":"r = 0.60";
    get("snapshot-scope").textContent=other?"Between 27 other sites, 2025":"Between 30 sites, 2025";
    get("snapshot-insight").textContent=other?"The correlation is stronger without the three specialist children’s hospitals. The remaining sites may still treat children; case mix and other differences are not controlled for.":"Excluding the three specialist children’s hospitals strengthens the cross-site correlation to 0.70. They have different clinical populations; the remaining sites can also treat children.";
  }));

  const stories=[{"name":"Aisha Khan","title":"A birthday","scenes":[{"title":"Before A&E","text":"My son turns six today. Before school he shows me the dinosaur he's drawn and asks if I can make the birthday cake look just like it. We're having a few of his friends round after school. I've taken the day off to get everything ready.\n\nAfter he's gone, I'm trimming the cake into shape when the knife slips. The cut across my palm is deep and it won't stop bleeding properly. My sister Sana comes round to help. NHS 24 advises me to go to A&E, so she takes me there. I don't know if I'll be back for the party.","image":{"file":"aisha-home.webp","alt":"Aisha photographs her son’s dinosaur drawing as he points to one of its legs."}},{"title":"Arriving","text":"It's just before eleven. I've still got icing on my sleeve. The receptionist asks for my details while I try to keep my hand still. I'm frightened by how much it has bled. I tell Sana not to worry about the cake for now.","image":{"file":"aisha-reception.webp","alt":"Aisha smiles at the receptionist, with a tea towel around her hand and icing on her sleeve."}},{"title":"Waiting","text":"Sana sends me a photo she took of my son trying on his party hat before school. I look at the time. He'll need picking up in a few hours, and I have no idea how long I'll be here.\n\nI ask Sana if she can collect him if I'm not back. She says of course. I try to concentrate on my hand rather than the party.","image":{"file":"aisha-waiting.webp","alt":"Aisha looks at a photograph of her son trying on his birthday hat before school."}},{"title":"Receiving care","text":"A nurse checks the movement and feeling in my fingers and explains what needs to happen. The cut needs cleaning and closing. I look towards the curtain while she works. I can move my fingers, and she tells me what I need to do to look after the dressing.\n\nI'm relieved. I'd been imagining all sorts of things going wrong, but it turns out they can treat me here and I won't need to stay in hospital.","image":{"file":"aisha-care.webp","alt":"Aisha watches the blue curtain while a nurse supports her wrist."}},{"title":"Leaving A&E","text":"It's twenty past twelve. I'm ready to leave, with my hand dressed and instructions about what to do if there's a problem. Sana's waiting outside to take me home. I hadn't dared hope I'd be back before school finished.\n\nI text her: ‘We're still doing the party.’","image":null},{"title":"Afterwards","text":"Later that afternoon, my son is standing in front of his dinosaur cake with his friends. Sana finished decorating it, and she helps me cut the slices. I get to be there when he blows out his candles.\n\nI arrived at A&E scared about my hand and about missing his birthday. Eighty-two minutes later, I'd been assessed, treated and discharged. I still have to take care of my hand, but I get the rest of the day back.","image":{"file":"aisha-after.webp","alt":"Later that afternoon, Aisha’s son celebrates his sixth birthday with a dinosaur cake, after she has returned home."}}]},{"name":"Jean McBride","title":"Independence","scenes":[{"title":"Before A&E","text":"I’m eighty-odd and I live on my own. I like it that way. Morag has been asking me to get one of those alarms you wear round your neck, and I keep saying I’ll think about it. This morning I get as far as the kitchen. One minute I’m standing by the counter; the next I’m on the floor. I can reach the phone but I can’t get up. Morag hears my voice and says she’s coming straight over.\n\nThe paper is still open on the table when the ambulance arrives. I’m embarrassed about the state of the kitchen. I can’t bear the thought of strangers seeing me like this.","image":{"file":"jean-home.webp","alt":"Jean sits by the kitchen window with a crossword, a mug and family photos."}},{"title":"Arriving","text":"They ask me what happened and whether I hit my head. Morag keeps trying to explain for me. I know she’s frightened, but I want to answer the questions myself. I tell them I was making breakfast. I tell them I live alone. The question about the stairs makes me feel worse than the pain in my hip.","image":{"file":"jean-reception.webp","alt":"Jean speaks to the receptionist from a trolley, with Morag standing beside her."}},{"title":"Waiting","text":"Morag has been sitting beside me for most of the morning. She was meant to be at work. I hear her on the phone telling someone she won’t be in, and I feel awful. I ask her to get my keys out of my bag.\n\n‘Can you go round and feed the cat later?’\n\nShe says of course. I know she’d rather be here, and I know she has a family of her own. I wish I could do one small thing for myself.","image":{"file":"jean-waiting.webp","alt":"Jean holds out her house keys to Morag, who has the crossword open on her lap."}},{"title":"Receiving care","text":"They explain that I’m not going home today. I nod, but I’m not really listening to the rest. My bathroom is upstairs. I’ve lived in that house for decades. I ask whether they think I’ll be able to manage it again. They tell me it’s too early to say. Morag takes my hand. I’m glad she doesn’t tell me everything will be fine.","image":{"file":"jean-care.webp","alt":"Morag leans towards Jean at her bedside, their hands close together on the blanket."}},{"title":"Leaving A&E","text":"It’s nearly four in the afternoon. I’ve been here since nine. The porter comes to take me upstairs and I ask Morag to go home. She’s been in the same clothes since she left for work. At the doorway she tells me she’ll bring in my own nightdress tomorrow. I suddenly want that more than anything.","image":{"file":"jean-departure.webp","alt":"Jean looks back at Morag as her trolley passes through the doorway."}},{"title":"Afterwards","text":"Morag goes back to the house with my keys. She feeds the cat and puts the breakfast things away. She has to ring her brother and work out what to do about tomorrow.\n\nI ring her from the ward that evening. I tell her not to make any arrangements about my house until I’m home. She says we’ll talk about it when we know more. For now, I just want to sleep in my own bed.","image":{"file":"jean-after.webp","alt":"Morag talks on the phone in Jean’s kitchen, with toast and keys on the counter and the cat eating behind her."}}]},{"name":"Davie Ross","title":"Life outside hospital","scenes":[{"title":"Before A&E","text":"I drive a van for a living. Most days I eat lunch wherever I can park, with my phone propped against the steering wheel. Al and I work different shifts, so I usually send him a picture of whatever I’ve got. It’s a way of checking in.\n\nToday my stomach’s been hurting since I woke up. I tell myself I’ll see how I feel after the first delivery. By the time I get home to pick up something I’ve forgotten, I’m struggling to stand straight. Al sees me and calls an ambulance. I’m still worried about the deliveries.","image":{"file":"davie-van.webp","alt":"Davie photographs his sandwich in his parked van, with the keys on the dashboard."}},{"title":"Arriving","text":"I keep saying I’ve left the van somewhere it’ll be in the way. The ambulance crew have brought me in and I’m trying to explain what the pain feels like, but every time it eases I think I might have made too much of it. Then it comes back. I ask Al to head home and tell him I’ll call as soon as I know anything.","image":{"file":"davie-reception.webp","alt":"Davie grips his van keys and holds his belly at the reception desk, with a paramedic beside him."}},{"title":"Waiting","text":"It’s been hours. My phone’s nearly dead. I’m sore and I haven’t a clue what’s happening. Someone who arrived after me gets called through. I know they might need help more urgently than I do, but I’m struggling not to get angry.\n\nI go to the desk and ask whether I’m still on the list. They check and explain that I am. I sit back down. I’d hoped they could tell me how much longer it would be.","image":{"file":"davie-waiting.webp","alt":"Davie watches another visitor follow a staff member while his keys rest on his knee."}},{"title":"Receiving care","text":"They tell me I need to be admitted. I ring Al and ask him to come back. He arrives with a charger and something to read. I tell him I’m all right, but when he sits beside me I realise I don’t have to keep pretending. I’m exhausted. We’re waiting for a bed upstairs and neither of us knows when it’ll be ready.","image":{"file":"davie-care.webp","alt":"Davie rests his head against Al’s shoulder. The crossword is open and Davie’s phone is charging."}},{"title":"Leaving A&E","text":"It’s after two in the morning when they come for me. I’ve been here since yesterday morning. Al has to be up for work in a few hours. I give him the van keys and ask him to sort things out with my boss. We say goodbye at the ward. I feel awful about the state he’s in, but I’m so relieved to be somewhere I can lie down properly.","image":{"file":"davie-departure.webp","alt":"Davie lowers the van keys into Al’s open hand as they head towards the ward."}},{"title":"Afterwards","text":"Al gets home in the early hours. He’s going to be exhausted at work. My boss knows I’m in hospital, but I don’t know when I’ll be able to drive again, or what that means for our money.\n\nThe next day Al sends me a photo of his lunch from our kitchen. I ring him instead of replying with a picture. For the first time since yesterday, we have a conversation that isn’t about the hospital.","image":{"file":"davie-after.webp","alt":"Al’s photo of his cheese-and-pickle sandwich, on a plate beside a rainbow-striped mug."}}]}];
  const dialog=get("human-reader");
  if(!dialog||typeof dialog.showModal!=="function")return;
  let current=0, scene=0, trigger=null;
  function render(){
    const story=stories[current], item=story.scenes[scene], image=get("reader-image");
    get("reader-name").textContent=story.name;
    get("reader-step").textContent="Scene "+(scene+1)+" of "+story.scenes.length;
    get("reader-scene").textContent=item.title;
    image.hidden=!item.image;
    if(item.image){image.src="story-images/"+item.image.file;image.alt=item.image.alt;}
    else{image.removeAttribute("src");image.alt="";}
    const body=get("reader-text");
    body.replaceChildren(...item.text.split(/\n\n/).map(text=>{const p=document.createElement("p");p.textContent=text;return p;}));
    get("reader-prev").disabled=scene===0;
    get("reader-next").textContent=scene===story.scenes.length-1?"Return to article":"Next →";
    get("reader-position").textContent=(scene+1)+" / "+story.scenes.length;
    get("reader-progress-fill").style.width=(100*(scene+1)/story.scenes.length)+"%";
    get("reader-scroll").scrollTop=0;
  }
  all("[data-story]").forEach((link,i)=>link.addEventListener("click",event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();current=i;scene=0;trigger=link;render();dialog.showModal();
    document.body.classList.add("reader-open");get("reader-close").focus();
  }));
  get("reader-close").addEventListener("click",()=>dialog.close());
  get("reader-prev").addEventListener("click",()=>{if(scene>0){scene--;render();}});
  get("reader-next").addEventListener("click",()=>{if(scene+1>=stories[current].scenes.length){dialog.close();return;}scene++;render();});
  dialog.addEventListener("close",()=>{document.body.classList.remove("reader-open");trigger?.focus();});
})();
