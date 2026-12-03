(() => {
  'use strict';
  const root=document.querySelector('.customer-booking');
  if(!root)return;
  const url='https://tenec-service-booking.netlify.app/api/booking';
  const {tenant,zone}=root.dataset;
  const form=root.querySelector('[data-create]'),lookup=root.querySelector('[data-lookup]');
  const control=form.elements;
  const submit=form.querySelector('[type=submit]'), result=root.querySelector('[data-result]');
  const status=root.querySelector('[data-status]'),note=root.querySelector('[data-slots]');
  const stateText={requested:'Ожидает подтверждения',confirmed:'Запись подтверждена',in_progress:'В работе',ready:'Готово',closed:'Завершено',cancelled:'Отменено'};
  const fmt=new Intl.DateTimeFormat('ru-RU',{timeZone:zone,dateStyle:'long',timeStyle:'short'});
  const currentDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(new Date());
  const key='booking:'+tenant;
  const get=(name)=>{try{return localStorage.getItem(key+name)||'';}catch{return '';}};
  const set=(name,v)=>{try{localStorage.setItem(key+name,v);}catch{}};
  async function request(body){
    const res=await fetch(body?url:url+'?tenant='+encodeURIComponent(tenant),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tenant,...body}),signal:AbortSignal.timeout(16000)}:{signal:AbortSignal.timeout(16000),cache:'no-store'});
    const data=await res.json();
    if(!res.ok)throw Error(data.error||'Не удалось выполнить запрос.');
    return data;
  }
  const message=e=>e instanceof TypeError||['TimeoutError','AbortError'].includes(e.name)?'Нет связи с сервером. Попробуйте ещё раз.':e.message;
  function show(el,record,code){
    el.replaceChildren();
    const heading=document.createElement('strong');heading.textContent=stateText[record.state]||record.state;
    const details=document.createElement('p');details.textContent=[record.subject,record.starts_at?fmt.format(new Date(record.starts_at)):record.preferred].filter(Boolean).join(' · ');
    el.append(heading,details);
    if(code){
      const p=document.createElement('p'),value=document.createElement('code');
      value.textContent=code;p.append('Сохраните код для проверки статуса: ',value);el.append(p);
      const copy=document.createElement('button');copy.type='button';copy.className='copy-code';copy.textContent='Скопировать код';
      copy.onclick=async()=>{try{await navigator.clipboard.writeText(code);copy.textContent='Скопировано';}catch{const selection=getSelection(),range=document.createRange();range.selectNodeContents(value);selection.removeAllRanges();selection.addRange(range);}};
      el.append(copy);
    }
  }
  function update(){
    const slot=control.slot.value;
    const pref=root.querySelector('.preferred');pref.hidden=Boolean(slot);
    control.day.disabled=control.time.disabled=Boolean(slot);
    submit.textContent=slot?'Подтвердить запись':'Оставить заявку';
    if(control.area){
      const selected=control.subject.selectedOptions?.[0];
      const rate=Number(selected?.dataset.rate||0),minimum=Number(selected?.dataset.min||1);
      control.area.min=String(Math.max(1,minimum));
      const area=Number(control.area.value);
      root.querySelector('[data-price]').textContent=rate&&area>=minimum&&area>0?'Предварительная стоимость — '+new Intl.NumberFormat('ru-RU').format(Math.round(area*rate))+' ₽':minimum>1?'Минимальная площадь — '+minimum+' м².':'Стоимость уточняется по заявке.';
    }
  }
  async function loadSlots(){
    try{
      const data=await request();control.slot.replaceChildren(new Option('Запросить удобное время',''),...data.slots.map(s=>new Option(fmt.format(new Date(s)),s)));
      note.textContent=data.slots.length?'Выберите свободное время или укажите свои пожелания.':'Свободное время пока не опубликовано. Можно оставить заявку и проверить ответ по коду.';
    }catch(e){note.textContent=message(e);}
    update();
  }
  const query=new URLSearchParams(location.search);
  if(control.subject.options){
    const preset=query.get('services')||query.get('jobs')||query.get('kind');
    const opt=[...control.subject.options].find(o=>preset&&(o.dataset.id===preset||o.value===preset));if(opt)opt.selected=true;
  }
  const receipt=lookup.elements.code;
  receipt.value=get(':last');
  control.day.min=currentDay();
  let pending;
  try{pending=JSON.parse(sessionStorage.getItem(key+':pending')||'null');}catch{}
  form.addEventListener('input',()=>{result.replaceChildren();update();});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(control.time.value&&!control.day.value&&!control.slot.value){note.textContent='Выберите дату для указанного времени.';control.day.focus();return;}
    const subject=control.subject.value.trim()+(control.area?' · '+control.area.value+' м²':'');
    const preferred=control.slot.value?'':[control.day.value,control.time.value].filter(Boolean).join(' ');
    const values={op:'create',subject,preferred,startsAt:control.slot.value||null};
    const fingerprint=JSON.stringify(values);
    if(!pending||pending.fingerprint!==fingerprint){
      const bytes=crypto.getRandomValues(new Uint8Array(16));
      pending={fingerprint,code:[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('')};
      try{sessionStorage.setItem(key+':pending',JSON.stringify(pending));}catch{}
    }
    const code=pending.code;
    submit.disabled=true;result.textContent='Сохраняем заявку…';
    try{
      const record=await request({...values,code});set(':last',code);receipt.value=code;show(result,record,code);
      form.hidden=true;
      try{sessionStorage.removeItem(key+':pending');}catch{}pending=null;
      const again=document.createElement('button');again.type='button';again.textContent='Новое обращение';again.className='copy-code';
      again.onclick=()=>{form.reset();form.hidden=false;result.replaceChildren();loadSlots();};result.append(again);
    }catch(err){result.textContent=message(err);await loadSlots();}
    finally{submit.disabled=false;}
  });
  lookup.addEventListener('submit',async e=>{
    e.preventDefault();const btn=lookup.querySelector('button');btn.disabled=true;
    try{const rec=await request({op:'status',code:receipt.value.trim().toLowerCase()});show(status,rec);}
    catch(err){status.textContent=message(err);}finally{btn.disabled=false;}
  });
  lookup.querySelector('button').disabled=false;submit.disabled=false;update();loadSlots();
})();
