// Move existing controls into spacious workbench views without duplicating IDs or state.
export function arrangeWorkbench(){
 const controls=document.querySelector('.controls'),sections=[...controls.children].filter(x=>x.tagName==='SECTION'),tabs=controls.querySelector('.console-tabs');
 const named=title=>sections.find(s=>s.querySelector('h2')?.textContent===title);
 const nav=document.createElement('div');nav.className='bench-nav';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Lab workspace');
 const groups=[['experiments','Experiments'],['brain','Neural training'],['world','Body & world'],['records','Recordings']];
 const panes={};for(const [key,label] of groups){const button=document.createElement('button');button.id='bench-tab-'+key;button.textContent=label;button.setAttribute('role','tab');button.setAttribute('aria-controls','bench-'+key);button.setAttribute('aria-selected',key==='experiments'?'true':'false');button.tabIndex=key==='experiments'?0:-1;nav.append(button);const panel=document.createElement('div');panel.id='bench-'+key;panel.className='bench-panel bench-'+key;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);panel.hidden=key!=='experiments';panes[key]=panel;}
 controls.prepend(nav);for(const pane of Object.values(panes))controls.append(pane);
 const tools=document.createElement('div');tools.className='experiment-tools';tools.append(tabs,...sections.filter(s=>['objects-panel','character-panel','gun-panel'].includes(s.id)));panes.experiments.append(tools,named('Physical instruments'),named('Experiment challenges'));
 const brain=named('Neural movement lab');panes.brain.append(brain);const behavior=named('Character behavior'),controller=named('Controller'),environment=named('Test environment');panes.world.append(behavior,controller,environment);
 panes.records.append(document.querySelector('.replay-console'),document.querySelector('.chart-wrap'),named('Experiment log'));
 document.querySelector('.diagnostics').classList.add('compact-diagnostics');
 // Neural training form, measured results and autonomous operation each get a column.
 const training=document.createElement('div'),results=document.createElement('div'),operation=document.createElement('div');training.className='brain-training';results.className='brain-results';operation.className='brain-operation';
 let column=training;for(const child of [...brain.children]){if(child.tagName==='H2'||child.classList.contains('section-description'))continue;if(child.id==='brain-progress')column=results;if(child.classList.contains('toggle')&&child.querySelector('#brain-use'))column=operation;column.append(child);}brain.append(training,results,operation);
 const heading=document.createElement('h3');heading.textContent='Training results';results.prepend(heading);const operationHeading=document.createElement('h3');operationHeading.textContent='Autonomous control';operation.prepend(operationHeading);
 function choose(key){for(const [name] of groups){panes[name].hidden=name!==key;const b=document.getElementById('bench-tab-'+name);b.setAttribute('aria-selected',name===key?'true':'false');b.tabIndex=name===key?0:-1;}controls.dataset.view=key;document.querySelector('.lab').dataset.view=key;}
 for(const [key] of groups){const b=document.getElementById('bench-tab-'+key);b.onclick=()=>choose(key);b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=groups.findIndex(g=>g[0]===key),next=e.key==='Home'?0:e.key==='End'?groups.length-1:(i+(e.key==='ArrowRight'?1:groups.length-1))%groups.length;choose(groups[next][0]);nav.children[next].focus();};}
 const destination=id=>id.startsWith('brain-')?'brain':['capture-replay','scrub','leave-inspection','export','csv','import','replay-file'].includes(id)?'records':['personality','population','protective','persistent','heal','grab-mode','grab-height','hold-selected','release','gain','active','auto','recover','environment','show-com','show-support','show-joints'].includes(id)?'world':'experiments';
 return {choose,reveal:id=>choose(destination(id))};
}
