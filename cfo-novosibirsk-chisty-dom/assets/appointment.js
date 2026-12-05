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
  const hoursField = find('#hours');
  const minutesField = find('#minutes');
  const timeFields = [hoursField, minutesField];

  function time(value) {
    const [hours = '', minutes = ''] = value.split(':');
    hoursField.value = hours;
    minutesField.value = minutes;
    setExactTime();
  }
  for(const value of ['09:00','12:00','15:00','18:00'])find('.times').append(btn(value,()=>time(c.time.value===value?'':value)));

  function setExactTime() {
    const hours = hoursField.value;
    const minutes = minutesField.value;
    const hoursError = hours && Number(hours) > 23 ? 'Введите часы от 00 до 23.' : '';
    const minutesError = minutes && Number(minutes) > 59 ? 'Введите минуты от 00 до 59.' : '';
    hoursField.setCustomValidity(hoursError || (!hours && minutes ? 'Введите часы.' : ''));
    minutesField.setCustomValidity(minutesError || (!minutes && hours ? 'Введите минуты.' : ''));
    c.time.value = hours && minutes && !hoursError && !minutesError
      ? hours.padStart(2, '0') + ':' + minutes.padStart(2, '0')
      : '';
    notify(c.time);
  }

  for (const field of timeFields) {
    field.addEventListener('input', () => {
      const digits = field.value.replace(/\D/g, '');
      if (digits !== field.value) field.value = digits;
      setExactTime();
    });
    field.addEventListener('blur', () => {
      if (field.value && field.validity.valid) field.value = field.value.padStart(2, '0');
    });
  }
  function slots(){
    const host=find('.slots');host.replaceChildren();if(c.slot.options.length<2)return;
    for(const o of c.slot.options){const b=btn(o.text,()=>{c.slot.value=o.value;notify(c.slot);slots();});b.setAttribute('aria-pressed',String(o.selected));host.append(b);}
  }
  function summary(){
    find('[data-line="subject"]').textContent=c.subject.value;find('[data-line="area"]').textContent=c.area.value?c.area.value+' м²':'—';
    find('[data-line="when"]').textContent=c.slot.value?c.slot.selectedOptions[0].text:[c.day.value&&fmt(utc(c.day.value),{day:'numeric',month:'long'}),c.time.value].filter(Boolean).join(', ')||'По согласованию';
    for(const b of find('.times').children)b.setAttribute('aria-pressed',String(b.textContent===c.time.value));
    for (const field of timeFields) field.disabled = Boolean(c.slot.value);
  }
  const dayError = find('#day-error');
  form.addEventListener('submit', event => {
    if (c.slot.value || !c.time.value || c.day.value) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dayError.textContent = 'Выберите дату для указанного времени.';
    find('.days button:not(:disabled)')?.focus();
  }, true);
  form.addEventListener('input', () => {
    if (c.day.value || !c.time.value || c.slot.value) dayError.textContent = '';
  });

  function areaError() {
    const validity = c.area.validity;
    if (validity.badInput) return 'Введите площадь числом.';
    if (validity.valueMissing) return 'Укажите площадь помещения.';
    if (validity.rangeUnderflow) return 'Укажите площадь от ' + c.area.min + ' м².';
    if (validity.rangeOverflow) return 'Укажите площадь до ' + c.area.max + ' м².';
    return 'Укажите площадь с точностью до 0,1 м².';
  }

  function inlineValidation(targetForm, rules) {
    const groups = new Map();
    for (const field of rules.keys()) {
      const id = field.getAttribute('aria-describedby');
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(field);
    }
    const displayed = new Set();
    let firstInvalid;
    function updateError(id, fields) {
      const first = fields.find(field => field.willValidate && !field.validity.valid);
      const message = first ? rules.get(first)() : '';
      const error = document.getElementById(id);
      if (error.textContent !== message) error.textContent = message;
      for (const field of fields) {
        if (field.willValidate && !field.validity.valid) field.setAttribute('aria-invalid', 'true');
        else field.removeAttribute('aria-invalid');
      }
      if (!first) displayed.delete(id);
    }
    targetForm.addEventListener('invalid', event => {
      const field = event.target;
      if (!rules.has(field)) return;
      event.preventDefault();
      const id = field.getAttribute('aria-describedby');
      displayed.add(id);
      updateError(id, groups.get(id));
      if (firstInvalid) return;
      firstInvalid = field;
      queueMicrotask(() => {
        firstInvalid.focus();
        firstInvalid = undefined;
      });
    }, true);
    targetForm.addEventListener('input', () => {
      for (const id of displayed) updateError(id, groups.get(id));
    });
    targetForm.addEventListener('reset', () => {
      for (const id of displayed) document.getElementById(id).textContent = '';
      for (const field of rules.keys()) field.removeAttribute('aria-invalid');
      displayed.clear();
    });
  }

  const receipt = find('#receipt');
  inlineValidation(form, new Map([
    [c.area, areaError],
    [hoursField, () => hoursField.validationMessage],
    [minutesField, () => minutesField.validationMessage],
  ]));
  inlineValidation(receipt.form, new Map([
    [receipt, () => receipt.validity.valueMissing
      ? 'Введите код обращения.'
      : 'Проверьте код. В нём должно быть 32 символа — цифры и буквы от A до F.'],
  ]));
  form.addEventListener('reset', () => { dayError.textContent = ''; });
  new MutationObserver(()=>{slots();summary();}).observe(c.slot,{childList:true});
  form.addEventListener('input',summary);
  form.addEventListener('reset',()=>queueMicrotask(()=>{month=utc(today());month.setUTCDate(1);root.querySelectorAll('.choice input').forEach((r,i)=>r.checked=i===c.subject.selectedIndex);calendar();slots();setExactTime();}));
  calendar();slots();summary();

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  for (const disclosure of root.querySelectorAll('details.disclosure')) {
    const trigger = disclosure.querySelector(':scope > summary');
    const content = disclosure.querySelector(':scope > .disclosure-content');
    let animation;

    function settle(open) {
      disclosure.open = open;
      disclosure.removeAttribute('data-animating');
      disclosure.removeAttribute('data-closing');
      content.inert = false;
      animation = undefined;
    }

    trigger.addEventListener('click', event => {
      if (!animation && (reducedMotion.matches || !content.animate)) return;

      event.preventDefault();
      const opening = !disclosure.open || disclosure.hasAttribute('data-closing');
      const from = disclosure.open ? content.getBoundingClientRect().height : 0;
      const fromOpacity = disclosure.open ? getComputedStyle(content).opacity : 0;
      animation?.cancel();
      if (reducedMotion.matches) {
        settle(opening);
        return;
      }

      disclosure.open = true;
      disclosure.toggleAttribute('data-closing', !opening);
      disclosure.setAttribute('data-animating', '');
      content.inert = !opening;
      animation = content.animate(
        [
          { height: `${from}px`, opacity: fromOpacity },
          { height: opening ? `${content.scrollHeight}px` : '0px', opacity: opening ? 1 : 0 },
        ],
        { duration: 300, easing: 'ease-in-out' },
      );
      animation.onfinish = () => settle(opening);
    });
  }
})();
