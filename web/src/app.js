'use strict';
const bundle=JSON.parse(document.getElementById('model-data').textContent);
const $=id=>document.getElementById(id);
const names={'Медиана':'Медианный прогноз',Ridge:'Линейная Ridge',RandomForest:'Случайный лес',ANN_A:'Нейросеть A',ANN_B:'Нейросеть B',ANN_C:'Нейросеть C',ANN_D:'Нейросеть D'};
const labels={MSSubClass:'Тип жилого здания',MSZoning:'Зонирование',LotFrontage:'Фасад участка, футы',LotArea:'Площадь участка, фут²',Street:'Покрытие улицы',Alley:'Подъездная аллея',LotShape:'Форма участка',LandContour:'Рельеф участка',Utilities:'Коммунальные сети',LotConfig:'Конфигурация участка',LandSlope:'Уклон участка',Neighborhood:'Район',Condition1:'Окружение: основное',Condition2:'Окружение: дополнительное',BldgType:'Тип дома',HouseStyle:'Этажность и стиль',OverallQual:'Общее качество',OverallCond:'Общее состояние',YearBuilt:'Год постройки',YearRemodAdd:'Год реконструкции',RoofStyle:'Форма крыши',RoofMatl:'Материал крыши',Exterior1st:'Наружная отделка: основная',Exterior2nd:'Наружная отделка: дополнительная',MasVnrType:'Тип облицовки',MasVnrArea:'Площадь облицовки, фут²',ExterQual:'Качество наружной отделки',ExterCond:'Состояние наружной отделки',Foundation:'Тип фундамента',BsmtQual:'Качество подвала',BsmtCond:'Состояние подвала',BsmtExposure:'Освещённость подвала',BsmtFinType1:'Отделка подвала: основная',BsmtFinSF1:'Отделанный подвал, фут²',BsmtFinType2:'Отделка подвала: дополнительная',BsmtFinSF2:'Вторая отделанная часть, фут²',BsmtUnfSF:'Неотделанный подвал, фут²',TotalBsmtSF:'Весь подвал, фут²',Heating:'Тип отопления',HeatingQC:'Качество отопления',CentralAir:'Центральный кондиционер',Electrical:'Электросистема','1stFlrSF':'Первый этаж, фут²','2ndFlrSF':'Второй этаж, фут²',LowQualFinSF:'Площадь низкого качества, фут²',GrLivArea:'Жилая площадь, фут²',BsmtFullBath:'Полные санузлы в подвале',BsmtHalfBath:'Неполные санузлы в подвале',FullBath:'Полные санузлы',HalfBath:'Неполные санузлы',BedroomAbvGr:'Спальни над землёй',KitchenAbvGr:'Кухни над землёй',KitchenQual:'Качество кухни',TotRmsAbvGrd:'Комнаты без санузлов',Functional:'Функциональность',Fireplaces:'Камины',FireplaceQu:'Качество камина',GarageType:'Расположение гаража',GarageYrBlt:'Год постройки гаража',GarageFinish:'Отделка гаража',GarageCars:'Мест в гараже',GarageArea:'Площадь гаража, фут²',GarageQual:'Качество гаража',GarageCond:'Состояние гаража',PavedDrive:'Покрытие подъезда',WoodDeckSF:'Деревянная терраса, фут²',OpenPorchSF:'Открытая веранда, фут²',EnclosedPorch:'Закрытая веранда, фут²','3SsnPorch':'Трёхсезонная веранда, фут²',ScreenPorch:'Веранда с сеткой, фут²',PoolArea:'Площадь бассейна, фут²',PoolQC:'Качество бассейна',Fence:'Ограждение',MiscFeature:'Дополнительный объект',MiscVal:'Стоимость доп. объекта, USD',MoSold:'Месяц оценки',YrSold:'Год оценки'};
const neighborhoods={NAmes:'North Ames',CollgCr:'College Creek',OldTown:'Old Town',Edwards:'Edwards',Somerst:'Somerset',Gilbert:'Gilbert',NridgHt:'Northridge Heights',Sawyer:'Sawyer',NWAmes:'Northwest Ames',SawyerW:'Sawyer West',BrkSide:'Brookside',Crawfor:'Crawford',Mitchel:'Mitchell',NoRidge:'Northridge',Timber:'Timberland',IDOTRR:'Iowa DOT / Railroad',ClearCr:'Clear Creek',SWISU:'South & West ISU',StoneBr:'Stone Brook',Blmngtn:'Bloomington',MeadowV:'Meadow Village',BrDale:'Briardale',Veenker:'Veenker',NPkVill:'Northpark Villa',Blueste:'Bluestem'};
const quality={Ex:'Отличное',Gd:'Хорошее',TA:'Среднее',Fa:'Ниже среднего',Po:'Плохое',NA:'Отсутствует',Unknown:'Неизвестно'};
const basic=['Neighborhood','OverallQual','GrLivArea','YearBuilt','GarageCars','TotalBsmtSF','YrSold'];
const nullable=new Set(['LotFrontage','MasVnrArea','GarageYrBlt']);
const numeric=new Set(bundle.numericSource.filter(k=>k!=='MSSubClass'));
const test=Object.fromEntries(bundle.summary.test.map(r=>[r['Модель'],r]));
const order=bundle.summary.validation.slice().sort((a,b)=>a.MAE-b.MAE).map(r=>r['Модель']);
let state={},exampleIndex=0,selected=bundle.summary.best_ann,predictions={},valid=true,timer;
const format=(v,d=0)=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:d,minimumFractionDigits:d}).format(v);
const usd=v=>format(v)+' $';
function categoryText(key,value){
  if(key==='Neighborhood')return (neighborhoods[value]||value)+' · '+value;
  if(['ExterQual','ExterCond','BsmtQual','BsmtCond','HeatingQC','KitchenQual','FireplaceQu','GarageQual','GarageCond','PoolQC'].includes(key))return (quality[value]||value)+' ('+value+')';
  if(value==='NA')return 'Отсутствует (NA)';
  if(key==='CentralAir')return value==='Y'?'Да':'Нет';
  return value;
}
function field(key){
  const wrap=document.createElement('div');wrap.className='field'+(['Neighborhood','OverallQual','GrLivArea'].includes(key)?' wide':'');wrap.dataset.key=key;
  const label=document.createElement('label');label.htmlFor='field-'+key;label.textContent=labels[key]||key;
  const code=document.createElement('span');code.className='code';code.textContent=key;label.append(code);wrap.append(label);
  let input;
  if(!numeric.has(key)){
    input=document.createElement('select');const i=bundle.preprocessing.categorical.indexOf(key);const options=new Set(bundle.preprocessing.categories[i]);
    bundle.examples.forEach(e=>options.add(String(e.values[key])));
    [...options].sort().forEach(v=>{const op=document.createElement('option');op.value=v;op.textContent=categoryText(key,v);input.append(op);});
  }else{
    input=document.createElement('input');input.type='number';input.inputMode='decimal';input.step='any';input.min='0';
    if(['OverallQual','OverallCond'].includes(key)){input.min='1';input.max='10';input.step='1';}
    if(key==='MoSold'){input.min='1';input.max='12';input.step='1';}
    if(nullable.has(key))input.placeholder='Неизвестно';else input.required=true;
  }
  input.id='field-'+key;input.name=key;input.addEventListener('input',()=>{setField(key,input.value);clearTimeout(timer);timer=setTimeout(recalculate,100);});wrap.append(input);
  if(['OverallQual','GrLivArea'].includes(key)){
    const range=document.createElement('input');range.type='range';range.id='range-'+key;range.setAttribute('aria-label',labels[key]);
    range.min=key==='OverallQual'?1:334;range.max=key==='OverallQual'?10:5642;range.step=1;
    range.addEventListener('input',()=>{input.value=range.value;input.dispatchEvent(new Event('input',{bubbles:true}));});wrap.append(range);
    const help=document.createElement('small');help.id='help-'+key;help.textContent=key==='OverallQual'?'1 — очень низкое, 10 — отличное':'1 фут² = 0,092903 м². Площади этажей меняются пропорционально.';wrap.append(help);
  }
  return wrap;
}
basic.forEach(k=>$('main-fields').append(field(k)));
bundle.features.filter(k=>!basic.includes(k)).forEach(k=>$('extra-fields').append(field(k)));
bundle.examples.forEach((e,i)=>{const b=document.createElement('button');b.textContent=e.name;b.type='button';b.addEventListener('click',()=>setExample(i));$('examples').append(b);});
function syncFields(){bundle.features.forEach(k=>{$('field-'+k).value=state[k]??'';const r=$('range-'+k);if(r)r.value=state[k]??r.min;});}
function withArea(row,area){
  const old=Number(row['1stFlrSF'])+Number(row['2ndFlrSF']);const usable=Math.max(0,area-Number(row.LowQualFinSF||0));const first=old>0?Math.round(usable*Number(row['1stFlrSF'])/old):usable;
  return {...row,GrLivArea:area,'1stFlrSF':first,'2ndFlrSF':usable-first};
}
function setField(key,value){
  state[key]=numeric.has(key)?(value===''?null:Number(value)):value;
  if(key==='GrLivArea'&&state[key]!==null&&state[key]>0){state=withArea(state,state[key]);['1stFlrSF','2ndFlrSF'].forEach(k=>$('field-'+k).value=state[k]);}
  if(['1stFlrSF','2ndFlrSF','LowQualFinSF'].includes(key)){state.GrLivArea=Number(state['1stFlrSF'])+Number(state['2ndFlrSF'])+Number(state.LowQualFinSF);$('field-GrLivArea').value=state.GrLivArea;$('range-GrLivArea').value=state.GrLivArea;}
  const r=$('range-'+key);if(r)r.value=state[key]??r.min;
  $('actual').hidden=true;
}
function setExample(i){exampleIndex=i;state=structuredClone(bundle.examples[i].values);syncFields();[...$('examples').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));$('actual').hidden=true;recalculate();}
function validate(){
  const errors=[],warnings=[];
  for(const key of bundle.features){
    const v=state[key],input=$('field-'+key);let bad=false;
    if(numeric.has(key)){
      bad=(v===null&&!nullable.has(key))||(v!==null&&(!Number.isFinite(v)||v<0));
      if(['OverallQual','OverallCond'].includes(key)&&(!Number.isInteger(v)||v<1||v>10))bad=true;
      if(key==='MoSold'&&(!Number.isInteger(v)||v<1||v>12))bad=true;
      if(key==='GrLivArea'&&v<=0)bad=true;
      if(bad)errors.push(labels[key]);
      else if(v!==null&&bundle.bounds[key]&&(v<bundle.bounds[key].min||v>bundle.bounds[key].max))warnings.push(labels[key]);
    }
    input.setAttribute('aria-invalid',String(bad));
  }
  if(state.YearBuilt!==null&&state.YrSold!==null&&state.YearBuilt>state.YrSold)errors.push('Год постройки должен быть не позже года оценки');
  if(Number(state.LowQualFinSF)>Number(state.GrLivArea))errors.push('Площадь низкого качества превышает жилую площадь');
  $('validation').textContent=errors.length?'Проверьте: '+errors.join('; ')+'.':warnings.length?'Вне диапазона обучения: '+warnings.join(', ')+'. Оценка менее надёжна.':'';
  valid=errors.length===0;$('download').disabled=!valid;
  return valid;
}
function renderRows(){
  $('model-rows').replaceChildren();
  order.forEach(name=>{const b=document.createElement('button');b.type='button';b.className='model-row';b.setAttribute('aria-pressed',String(name===selected));
    const n=document.createElement('span');const dot=document.createElement('i');dot.setAttribute('aria-hidden','true');n.append(dot,document.createTextNode(names[name]));
    const price=document.createElement('span');price.textContent=valid?format(predictions[name]):'—';const mae=document.createElement('span');mae.textContent=format(test[name].MAE);b.append(n,price,mae);
    b.addEventListener('click',()=>{selected=name;renderResult();});$('model-rows').append(b);
  });
}
function renderResult(){
  $('prediction-title').textContent=names[selected];$('price').textContent=valid?usd(predictions[selected]):'Проверьте данные';
  $('metric-mae').textContent=usd(test[selected].MAE);$('metric-r2').textContent=format(test[selected].R2,3);
  $('model-badge').textContent=selected===bundle.summary.best_ann?'Выбрана по валидации':'Модель для сравнения';renderRows();drawChart();
}
function recalculate(){
  if(validate())try{predictions=HouseModel.all(state,bundle);}catch(e){valid=false;$('validation').textContent=e.message;$('download').disabled=true;}
  renderResult();
}
function drawChart(){
  if(!valid){$('chart').innerHTML='<p class="empty">Исправьте отмеченные поля, чтобы построить график.</p>';$('chart-note').textContent='';return;}
  const key=$('axis').value,points=[];const current=Number(state[key]);
  const min=key==='OverallQual'?1:key==='GrLivArea'?Math.max(334,Math.min(current*.55,1000)):1872;
  const max=key==='OverallQual'?10:key==='GrLivArea'?Math.min(5642,Math.max(current*1.6,2500)):Math.min(2010,Number(state.YrSold));
  const n=key==='OverallQual'?10:31;
  for(let i=0;i<n;i++){const x=Math.round(min+(max-min)*i/(n-1));const row=key==='GrLivArea'?withArea(state,x):{...state,[key]:x};points.push([x,HouseModel.predict(row,selected,bundle)]);}
  const ys=points.map(p=>p[1]);ys.push(predictions[selected]);const lo=Math.max(0,Math.min(...ys)*.9),hi=Math.max(...ys)*1.1+1;
  const w=Math.max(300,$('chart').clientWidth),h=235,l=62,r=18,t=14,b=34;
  const px=x=>l+(x-min)/(max-min||1)*(w-l-r),py=y=>h-b-(y-lo)/(hi-lo)*(h-t-b);
  let svg=`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img"><title>Прогноз ${names[selected]} в зависимости от ${labels[key]}</title>`;
  for(let i=0;i<4;i++){const y=lo+(hi-lo)*i/3,yy=py(y);svg+=`<line x1="${l}" x2="${w-r}" y1="${yy}" y2="${yy}" stroke="#e1e9e4"/><text x="${l-10}" y="${yy+4}" text-anchor="end" font-size="11" fill="#607176">${format(y/1000)} тыс.</text>`;}
  for(let i=0;i<5;i++){const x=Math.round(min+(max-min)*i/4);svg+=`<text x="${px(x)}" y="${h-10}" text-anchor="middle" font-size="11" fill="#607176">${format(x)}</text>`;}
  const xy=points.map(p=>`${px(p[0])},${py(p[1])}`).join(' ');svg+=`<polyline points="${xy}" fill="none" stroke="#086f68" stroke-width="2.5" stroke-linejoin="round"/>`;
  if(current>=min&&current<=max)svg+=`<line x1="${px(current)}" x2="${px(current)}" y1="${t}" y2="${h-b}" stroke="#b7733a" stroke-dasharray="4 4"/><circle cx="${px(current)}" cy="${py(predictions[selected])}" r="5" fill="#b7733a" stroke="white" stroke-width="2"/>`;
  svg+='</svg>';$('chart').innerHTML=svg;
  $('chart-note').textContent=(key==='GrLivArea'?'Жилая площадь и площади этажей меняются согласованно; другие поля фиксированы. ':'Другие поля фиксированы, даже если сочетание редко встречается в данных. ')+'Оранжевая точка — текущий объект. Линия соединяет рассчитанные значения.';
}
$('reset').addEventListener('click',()=>setExample(exampleIndex));$('axis').addEventListener('change',drawChart);
$('house-form').addEventListener('submit',e=>e.preventDefault());
$('field-search').addEventListener('input',e=>{const q=e.target.value.toLowerCase();[...$('extra-fields').children].forEach(el=>{el.hidden=!((labels[el.dataset.key]||'')+' '+el.dataset.key).toLowerCase().includes(q);});});
$('show-actual').addEventListener('click',()=>{$('actual').hidden=!$('actual').hidden;$('actual').textContent=`Исходный дом Id ${bundle.examples[exampleIndex].id}: фактическая цена ${usd(bundle.examples[exampleIndex].actual)}. После изменения полей это цена исходного дома, а не изменённого сценария.`;});
$('download').addEventListener('click',()=>{
  if(!valid)return;const keys=['Модель','Прогноз_USD','MAE_теста_USD',...bundle.features];const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
  const rows=[keys,...order.map(n=>[n,predictions[n].toFixed(2),test[n].MAE.toFixed(2),...bundle.features.map(k=>state[k])])];
  const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='house-price-scenario.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
document.querySelectorAll('nav button').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id===button.dataset.tab));
  document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',String(b===button)));
  history.replaceState(null,'','#'+button.dataset.tab);if(button.dataset.tab==='estimate')drawChart();
}));
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();document.querySelector('nav button[data-tab="estimate"]').click();});
const summary=bundle.summary,chosen=test[summary.best_ann];
const cards=[['MAE выбранной сети',usd(chosen.MAE),'Средняя абсолютная ошибка'],['Снижение MAE',format((1-chosen.MAE/test['Медиана'].MAE)*100,1)+'%','По сравнению с медианой'],['Архитектура','128 → 64','ReLU · Dropout 0,1 · L2 0,0001']];
for(const [title,value,sub] of cards){const a=document.createElement('article');a.innerHTML=`<span>${title}</span><strong>${value}</strong><p>${sub}</p>`;$('results-cards').append(a);}
order.forEach(name=>{const r=test[name],tr=document.createElement('tr');if(name===summary.best_ann)tr.className='chosen';[names[name],format(r.MAE),format(r.RMSE),format(r.R2,3),format(r.RMSLE,3)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});$('results-table').querySelector('tbody').append(tr);});
$('bootstrap-text').textContent=`95%-й парный бутстрэп-интервал разницы MAE сети и случайного леса: от ${format(summary.ann_rf_mae_difference_ci[0])} до ${format(summary.ann_rf_mae_difference_ci[1])} USD. Он включает ноль. Проверка относится к фиксированным моделям и текущему тесту.`;
$('segment-text').textContent=`У ${summary.segments[1].N} дорогих объектов MAE равна ${usd(summary.segments[1].MAE)}, у остальных ${summary.segments[0].N} — ${usd(summary.segments[0].MAE)}. Граница сегмента определена по 90-му перцентилю обучающих цен.`;
const seedMAEs=summary.stability.map(r=>r.MAE);$('stability-text').textContent=`Для трёх инициализаций валидационная MAE составила от ${format(Math.min(...seedMAEs))} до ${format(Math.max(...seedMAEs))} USD. Основным остался запуск seed=42, наиболее удачный seed не выбирался.`;
let resize;window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(drawChart,180);});
setExample(0);
const initialTab=location.hash.slice(1);const initialButton=[...document.querySelectorAll('nav button')].find(b=>b.dataset.tab===initialTab);if(initialButton)initialButton.click();
