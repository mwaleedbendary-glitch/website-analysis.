// Growth tools: calculators run locally; the content studio asks Claude.
const toolsBox=document.querySelector('[data-view=tools]');
function card(title,note){const c=el('div',null,'card');c.append(el('h3',title));if(note)c.append(el('div',note,'mute'));toolsBox.append(c);return c}
function calculator(title,note,fields,compute){
 const c=card(title,note),g=el('div',null,'grid'),out=el('div',null,'tiles'),msg=el('p'),inp={};
 fields.forEach(([k,label,val])=>{const l=el('label',label),i=el('input');i.type='number';i.min=0;i.step='any';i.id='t_'+k;i.value=val;inp[k]=i;l.append(i);g.append(l)});
 out.style.marginTop='12px';c.append(g,out,msg);
 const run=()=>{const v=Object.fromEntries(Object.entries(inp).map(([k,i])=>[k,i.value===''?NaN:+i.value])),r=compute(v);out.replaceChildren(...r.tiles.map(([l,x])=>tile(l,x)));msg.textContent=r.msg||'';msg.className=r.cls||'mute'};
 c.addEventListener('input',run);run()}

calculator('محاكي النمو','جرّب: لو حسّنت الزيارات أو التحويل أو متوسط الطلب، الإيراد الشهري يبقى كام؟ (سيناريو حسابي وليس توقعًا)',
 [['v','الزيارات الشهرية',10000],['cr','معدل التحويل %',1],['aov','متوسط الطلب',500],['uv','زيادة الزيارات %',0],['ucr','تحسين التحويل %',20],['ua','زيادة متوسط الطلب %',10]],
 x=>{const now=x.v*x.cr/100*x.aov,next=now*(1+x.uv/100)*(1+x.ucr/100)*(1+x.ua/100);return {tiles:[['الإيراد الحالي',fmt(now)],['بعد التحسين',fmt(next)],['الفرق شهريًا',fmt(next-now)],['الفرق سنويًا',fmt((next-now)*12)]]}});

calculator('اقتصاديات العميل','هل العميل بيرجّع تكلفة اكتسابه؟',
 [['aov','متوسط الطلب',500],['m','هامش الربح الإجمالي %',40],['f','طلبات العميل في السنة',2],['cac','تكلفة اكتساب العميل',150]],
 x=>{const ltv=x.aov*x.m/100*x.f,ratio=x.cac>0?ltv/x.cac:null;return {tiles:[['ربح العميل في سنة',fmt(ltv)],['العائد ÷ تكلفة الاكتساب',fmt(ratio,2)],['ROAS التعادل لأول طلب',x.m>0?fmt(100/x.m,2):'—']],msg:ratio==null?'':ratio<1?'بتخسر على العميل خلال أول سنة.':ratio<3?'مربح لكن الهامش ضيق: ركّز على إعادة الشراء ومتوسط الطلب.':'وضع صحي: عندك مساحة تزود الإنفاق الإعلاني بحذر.',cls:ratio!=null&&ratio<1?'bad':'mute'}});

// Two-sided two-proportion z-test with a pooled standard error.
const phi=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
function abTest(na,ca,nb,cb){
 if(!(na>0&&nb>0&&ca>=0&&cb>=0&&ca<=na&&cb<=nb))return null;
 const a=ca/na,b=cb/nb,p=(ca+cb)/(na+nb),se=Math.sqrt(p*(1-p)*(1/na+1/nb));
 return {a,b,uplift:a>0?(b-a)/a*100:null,pValue:se>0?2*(1-phi(Math.abs(b-a)/se)):1}}
calculator('نتيجة اختبار A/B','النسخة A هي الحالية و B الجديدة. حدد مدة الاختبار مسبقًا ولا توقفه بدري.',
 [['na','زوار A',5000],['ca','تحويلات A',50],['nb','زوار B',5000],['cb','تحويلات B',70]],
 x=>{const r=abTest(x.na,x.ca,x.nb,x.cb);if(!r)return {tiles:[],msg:'راجع الأرقام: التحويلات لا تزيد عن الزوار.',cls:'bad'};const sig=r.pValue<.05,few=Math.min(x.ca,x.cb)<10;
  return {tiles:[['تحويل A',fmt(r.a*100,2)+'%'],['تحويل B',fmt(r.b*100,2)+'%'],['الفرق النسبي',r.uplift==null?'—':fmt(r.uplift,1)+'%'],['p-value',r.pValue.toFixed(3)]],
  msg:few?'التحويلات أقل من اللازم للحكم.':sig?(r.b>r.a?'B أفضل بفرق مؤكد إحصائيًا (ثقة 95%).':'B أسوأ بفرق مؤكد. ابق على A.'):'الفرق ممكن يكون صدفة. كمّل الاختبار لحجم العينة المطلوب.'}});

// 95% confidence, 80% power.
const sampleSize=(base,lift)=>{const p=base/100,q=p*(1+lift/100);if(!(p>0&&q<1&&lift>0))return null;const m=(p+q)/2;return Math.ceil((1.96*Math.sqrt(2*m*(1-m))+.8416*Math.sqrt(p*(1-p)+q*(1-q)))**2/(q-p)**2)};
calculator('حجم العينة قبل الاختبار','محتاج كام زائر علشان تكتشف التحسن اللي بتستهدفه؟',
 [['base','معدل التحويل الحالي %',1.5],['lift','التحسن المستهدف %',20],['day','زوار الصفحة يوميًا',500]],
 x=>{const n=sampleSize(x.base,x.lift);return {tiles:[['زوار لكل نسخة',fmt(n)],['المدة التقريبية بالأيام',n&&x.day>0?fmt(Math.ceil(2*n/x.day)):'—']],msg:n&&x.day>0&&2*n/x.day>60?'المدة طويلة: اختبر تغييرًا أكبر أو صفحة زياراتها أعلى.':''}});

// Content studio
const KINDS={product:'Rewrite a product page: 3 headline options, benefit bullets, description, FAQ (5), and call-to-action options.',
 cart:'Write an abandoned-cart recovery sequence: 3 WhatsApp messages and 2 emails with timing. No fake scarcity or invented discounts.',
 ads:'Write 6 ad angles: hook, primary text, headline, creative idea, and who it targets.',
 seo:'Write SEO titles, meta descriptions and 10 search phrases for this product or category.',
 season:'Build a 12-month seasonal marketing calendar for these markets and niche, with preparation dates. Verify dates of moving occasions such as Ramadan and Eid with web search and say they depend on moon sighting.',
 confirm:'Write WhatsApp and phone scripts to confirm cash-on-delivery orders and reduce refused deliveries, including handling common objections.'};
const studio=card('مولّد المحتوى','اختر المتجر ونوع المحتوى. بيستخدم رصيد Claude بتاعك.'),sg=el('div',null,'grid');
const pick=(label,opts)=>{const l=el('label',label),s=el('select');opts.forEach(([v,t])=>{const o=el('option',t);o.value=v;s.append(o)});l.append(s);sg.append(l);return s};
const selStore=pick('المتجر',[['','بدون متجر محدد']]),selKind=pick('المحتوى',[['product','صفحة منتج'],['cart','استرجاع السلة المتروكة'],['confirm','تأكيد طلبات الدفع عند الاستلام'],['ads','أفكار ونصوص إعلانية'],['seo','عناوين وكلمات SEO'],['season','تقويم المواسم']]);
selStore.id='s_store';selKind.id='s_kind';
const brief=el('textarea');brief.id='s_brief';brief.rows=4;brief.maxLength=3000;const bl=el('label','المنتج أو العرض (الاسم، المميزات الحقيقية، السعر)');bl.append(brief);
const gen=el('button','اكتب','main'),copy=el('button','نسخ'),output=el('p'),bar=el('p');output.style.whiteSpace='pre-wrap';output.dir='auto';copy.hidden=true;bar.append(gen,' ',copy);studio.append(sg,bl,bar,output);
function fillStores(){const v=selStore.value;selStore.replaceChildren(...[{id:'',name:'بدون متجر محدد'},...stores].map(s=>{const o=el('option',s.name);o.value=s.id;return o}));selStore.value=stores.some(s=>s.id===v)?v:''}
gen.onclick=async()=>{
 if(!sample){output.textContent='المولّد يعمل عند فتح الأداة داخل Claude.';return}
 const s=stores.find(x=>x.id===selStore.value),f=s?s.form:formState();
 gen.disabled=true;copy.hidden=true;output.textContent='بيكتب…';
 try{const season=selKind.value==='season',opts={cache:false,onText:({text})=>{output.textContent=text}};
  if(season&&(await sample.limits().catch(()=>({}))).webSearch!==false)opts.webSearch=true;
  const r=await sample('You are an e-commerce marketer. '+KINDS[selKind.value]+' Write in '+(f.lang==='English'?'English':'Arabic, using the everyday tone of the target market')+'. Use only the product facts given; put [placeholders] for anything missing. Plain text, no markdown. Today is '+new Date().toLocaleDateString('en-CA')+'.\n'+JSON.stringify({store:s?.name||f.name,niche:f.niche,detail:f.detail,markets:s?undefined:markets(),storeMarkets:s?marketsOf(f):undefined,brief:brief.value}),opts);
  output.textContent=r.text;copy.hidden=false
 }catch(e){output.textContent=ERR[e.code]||'تعذر التوليد. حاول تاني.'}
 gen.disabled=false};
copy.onclick=async()=>{try{await navigator.clipboard.writeText(output.textContent);copy.textContent='تم النسخ';setTimeout(()=>copy.textContent='نسخ',1500)}catch{toast('حدّد النص وانسخه يدويًا.')}};
