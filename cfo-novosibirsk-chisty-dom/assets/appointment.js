(() => {
  const root=document.querySelector('.customer-booking'), form=root.querySelector('[data-create]'), c=form.elements;
  const find=s=>root.querySelector(s);
  const tz=root.dataset.zone, iso=d=>d.toISOString().slice(0,10);
  const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:tz}).format(new Date());
  const utc=s=>new Date(s+'T12:00:00Z');
  const fmt=(d,opts)=>new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',...opts}).format(d);
  let month=utc(today());month.setUTCDate(1);
  const notify=el=>el.dispatchEvent(new Event('input',{bubbles:true}));
  function btn(text,click){const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=click;return b;}
  function animate(el){el.classList.remove('flip');void el.offsetWidth;el.classList.add('flip');}
  [...c.subject.options].forEach((o,i)=>{
    const l=document.createElement('label'),r=document.createElement('input'),s=document.createElement('span');
    l.className='choice';r.type='radio';r.name='cleaning-choice';r.checked=o.selected;
    s.textContent=o.text;r.onchange=()=>{c.subject.selectedIndex=i;notify(c.subject);};l.append(r,s);find('.choices').append(l);
  });
  for(const b of root.querySelectorAll('[data-adjust]'))b.onclick=()=>{
    c.area.value=String(Math.min(Number(c.area.max),Math.max(1,Math.round(((Number(c.area.value)||0)+Number(b.dataset.adjust))*10)/10)));notify(c.area);
  };
  function calendar(){
    const days=find('.days');days.replaceChildren();
    find('.month strong').textContent=fmt(month,{month:'long',year:'numeric'});
    find('[data-month="-1"]').disabled=iso(month).slice(0,7)<=today().slice(0,7);
    const offset=(month.getUTCDay()+6)%7;
    for(let i=0;i<offset;i++)days.append(document.createElement('span'));
    const d=new Date(month);
    while(d.getUTCMonth()===month.getUTCMonth()){
      const value=iso(d),b=btn(String(d.getUTCDate()),()=>{c.day.value=c.day.value===value?'':value;notify(c.day);calendar();days.querySelector('[data-value="'+value+'"]').focus({preventScroll:true});});
      b.dataset.value=value;b.disabled=value<today();b.setAttribute('aria-label',fmt(d,{day:'numeric',month:'long',year:'numeric'}));b.setAttribute('aria-pressed',String(c.day.value===value));if(value===today())b.setAttribute('aria-current','date');
      days.append(b);d.setUTCDate(d.getUTCDate()+1);
    }
  }
  for(const b of root.querySelectorAll('[data-month]'))b.onclick=()=>{month.setUTCMonth(month.getUTCMonth()+Number(b.dataset.month));calendar();animate(find('.days'));};
  const exact=find('#exact');
  function time(v){c.time.value=v;exact.value=v;exact.setCustomValidity('');notify(c.time);}
  for(const value of ['09:00','12:00','15:00','18:00'])find('.times').append(btn(value,()=>time(c.time.value===value?'':value)));
  function parseTime(){
    const raw=exact.value.trim(),digits=raw.replace(/^(\d{1,2})(\d{2})$/,'$1:$2'),valid=/^([01]?\d|2[0-3]):[0-5]\d$/.test(digits);
    exact.setCustomValidity(raw&&!valid?'Введите время в формате чч:мм.':'');c.time.value=valid?digits.padStart(5,'0'):'';notify(c.time);
  }
  exact.addEventListener('input',parseTime);exact.addEventListener('blur',()=>{if(c.time.value)exact.value=c.time.value;});
  function slots(){
    const host=find('.slots');host.replaceChildren();if(c.slot.options.length<2)return;
    for(const o of c.slot.options){const b=btn(o.text,()=>{c.slot.value=o.value;notify(c.slot);slots();});b.setAttribute('aria-pressed',String(o.selected));host.append(b);}
  }
  function summary(){
    find('[data-line="subject"]').textContent=c.subject.value;find('[data-line="area"]').textContent=c.area.value?c.area.value+' м²':'—';
    find('[data-line="when"]').textContent=c.slot.value?c.slot.selectedOptions[0].text:[c.day.value&&fmt(utc(c.day.value),{day:'numeric',month:'long'}),c.time.value].filter(Boolean).join(', ')||'По согласованию';
    for(const b of find('.times').children)b.setAttribute('aria-pressed',String(b.textContent===c.time.value));
    exact.disabled=Boolean(c.slot.value);if(exact.disabled)exact.setCustomValidity('');
  }
  form.addEventListener('submit',e=>{if(!c.slot.value&&c.time.value&&!c.day.value){e.preventDefault();e.stopImmediatePropagation();find('[data-slots]').textContent='Выберите дату для указанного времени.';find('.days button:not(:disabled)')?.focus();}},true);
  new MutationObserver(()=>{slots();summary();}).observe(c.slot,{childList:true});
  form.addEventListener('input',summary);
  form.addEventListener('reset',()=>queueMicrotask(()=>{month=utc(today());month.setUTCDate(1);root.querySelectorAll('.choice input').forEach((r,i)=>r.checked=i===c.subject.selectedIndex);calendar();slots();summary();}));
  calendar();slots();summary();
})();
