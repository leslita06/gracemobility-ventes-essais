(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
var chat=$('#chat'),sheet=$('#sheet'),sheetL=$('#sheetL'),sheetT=$('#sheetT'),sheetSend=$('#sheetSend');
var Q=new URLSearchParams(location.search);
var FIN=Q.get('fin')==='1';
var run=0;
var IMG='assets/img/bingo-plus-avant.jpg';
function esc(s){return String(s).replace(/[&<>]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})}
function wait(ms){var id=run;return new Promise(function(res,rej){if(FIN){res();return}setTimeout(function(){id===run?res():rej('stop')},ms)})}

/* ---------- agenda ---------- */
var DAYS=[['Lun.','7 déc.'],['Mar.','8 déc.'],['Mer.','9 déc.'],['Jeu.','10 déc.'],['Ven.','11 déc.'],['Sam.','12 déc.']];
var HOURS=['9 h','10 h','11 h','14 h','15 h','16 h'];
/* X = deux véhicules pris ; 1 = VE1 pris (VE2 libre) ; 2 = VE2 pris (VE1 libre) */
var BASE=[
 ['X','X','X','X','X','2'],
 ['X','X','X','X','X','X'],
 ['1','X','X','X','X','2'],
 ['X','X','2','X','X','X'],
 ['X','X','X','X','X','X'],
 ['X','2','X','X','1','X']];
var ag={};
function agReset(){ag={offer:{},me:{},extra:[]};}
function key(d,h){return d+'-'+h}
function renderGrid(flashKey){
  var t='<tr><th></th>'+DAYS.map(function(d){return '<th>'+d[0]+'<small>'+d[1]+'</small></th>'}).join('')+'</tr>';
  HOURS.forEach(function(h,hi){
    t+='<tr><td class="h">'+h+'</td>';
    DAYS.forEach(function(d,di){
      var b=BASE[di][hi],k=key(di,hi),cls,txt,sm;
      var freeCar=b==='1'?'VE2':(b==='2'?'VE1':'');
      if(ag.me[k]){cls=ag.me[k].done?'done':'me';txt=ag.me[k].t;sm=ag.me[k].s}
      else if(b==='X'){cls='busy';txt='Pris';sm=''}
      else if(ag.offer[k]){cls='offer';txt='Proposé';sm=freeCar+' libre'}
      else {cls='free';txt='Libre';sm=freeCar}
      t+='<td><div class="slot '+cls+(flashKey===k?' flash':'')+'">'+txt+(sm?'<small>'+sm+'</small>':'')+'</div></td>';
    });
    t+='</tr>';
  });
  $('#grid').innerHTML=t;
  var f=$('#agFoot');
  if(ag.extra.length){
    f.innerHTML=ag.extra.map(function(e){return '<div class="slot pro" style="margin-top:6px;min-height:0;flex-direction:row;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>'+e[0]+'</span><small>'+e[1]+'</small></div>'}).join('')+'<div style="margin-top:8px">Showroom Cocody ENA · essais de 45 min · 2 véhicules d\'essai</div>';
  } else f.innerHTML='Showroom Cocody ENA · essais de 45 min · 2 véhicules d\'essai';
}

/* ---------- fiche prospect ---------- */
var FIELDS={};
var ORDER=[];
function setPanel(p,silent){
  if(!p)return;
  if(p.kind)$('#pKind').textContent=p.kind;
  if(p.name)$('#pName').textContent=p.name;
  if(p.score){var s=$('#pScore');s.textContent=p.score;s.className='p-score'+(p.hot?' hot':'')}
  if(p.st!==undefined){
    [].forEach.call($('#steps').children,function(li,i){li.className=i<p.st?'done':(i===p.st?'cur':'')});
  }
  var changed=[];
  if(p.f){Object.keys(p.f).forEach(function(k){FIELDS[k]=p.f[k];changed.push(k)})}
  if(p.f||p.order)renderFields(silent?[]:changed);
  if(p.next!==undefined){var n=$('#next');n.innerHTML=p.next;n.className='next'+(p.next?' on':'')}
  var fk=null;
  if(p.offer){p.offer.forEach(function(k){ag.offer[k]=1})}
  if(p.unoffer){ag.offer={}}
  if(p.me){Object.keys(p.me).forEach(function(k){ag.me[k]=p.me[k];fk=k})}
  if(p.extra){ag.extra=p.extra}
  if(p.offer||p.me||p.unoffer||p.extra)renderGrid(silent?null:fk);
}
function renderFields(changed){
  $('#fields').innerHTML=ORDER.map(function(k){
    var v=FIELDS[k],fl=changed.indexOf(k)>=0?' flash':'';
    return '<div class="fi'+(v?'':' empty')+fl+'"><span>'+k+'</span><b>'+(v||'à compléter')+'</b></div>';
  }).join('');
}

/* ---------- bulles ---------- */
function add(html){chat.insertAdjacentHTML('beforeend',html);chat.scrollTop=chat.scrollHeight;return chat.lastElementChild}
function bubble(who,inner,time,extra){return add('<div class="b '+who+(extra?' '+extra:'')+'">'+inner+'<span class="t">'+time+'</span></div>')}
function setClock(t){$('#clock').textContent=t.replace(' h ',':')}
async function typing(ms){
  if(FIN)return;
  var pr=$('#presence');pr.textContent='en train d\'écrire…';pr.className='typing';
  var el=add('<div class="typing-b"><i></i><i></i><i></i></div>');
  try{await wait(ms)}finally{el.remove();pr.textContent='en ligne';pr.className=''}
}
function cardHTML(s){
  if(s.card==='fiche')return '<img class="ph" src="'+IMG+'" alt="Wuling Bingo Plus"><div class="cap"><h4>Wuling Bingo Plus · la fiche</h4><div class="specs"><div><b>jusqu\'à 401 km</b><small>autonomie annoncée*</small></div><div><b>30 → 80 %</b><small>en 30 à 35 min en charge rapide</small></div><div><b>75 kW</b><small>puissance du moteur</small></div><div><b>5 places</b><small>SUV compact, 100 % électrique</small></div></div><div class="hyp">* Selon la conduite et la climatisation. Vos 200 km par jour tiennent sur une charge, faite la nuit.</div></div><div class="credit">Photo : gracemobilityci.io</div>';
  if(s.card==='eco')return '<div class="cap"><h4>Votre économie estimée</h4><div class="muted">200 km × 26 jours ≈ 5 200 km par mois</div><table class="calc"><tr><td>Essence aujourd\'hui</td><td>329 400 FCFA</td></tr><tr><td>Électricité, Bingo Plus</td><td>72 800 FCFA</td></tr><tr class="big"><td>Économie par mois</td><td>≈ 256 600 FCFA</td></tr></table><div class="hyp">Hypothèses : essence 7 L aux 100 km à 905 FCFA le litre ; électricité 14 kWh aux 100 km à 100 FCFA le kWh. Hors entretien et assurance.</div></div>';
  if(s.card==='simu')return '<div class="cap"><h4>Simulation de financement</h4><table class="calc"><tr><td>Prix indicatif TTC</td><td>14 900 000 FCFA</td></tr><tr><td>Apport 20 %</td><td>2 980 000 FCFA</td></tr><tr><td>Montant financé</td><td>11 920 000 FCFA</td></tr><tr><td>Durée</td><td>36 mois</td></tr><tr class="big"><td>Mensualité</td><td>≈ 395 900 FCFA</td></tr></table><div class="hyp">Taux d\'exemple : 12 % par an. Conditions définitives fixées par la banque partenaire après étude du dossier. Votre économie de carburant estimée (≈ 256 600 FCFA par mois) en couvre près des deux tiers.</div></div>';
  if(s.card==='map')return '<div class="map">'+MAP+'</div><div class="map-l"><b>gracemobility. · Showroom Cocody ENA</b><small>Cocody 2 Plateaux, derrière l\'ENA · <a href="https://www.google.com/maps/search/?api=1&query=gracemobility+showroom+Cocody+ENA+Abidjan" target="_blank" rel="noopener">ouvrir le plan</a></small></div>';
  if(s.card==='devis')return '<div class="doc" data-devis="1"><div class="thumb"><div class="mini">'+devisHTML()+'</div></div><div class="dm"><b>Devis-Bingo-Plus-Kouadio.pdf</b><small>1 page · PDF</small><br><span class="open">Ouvrir l\'aperçu</span></div></div>';
  return '';
}
var MAP='<svg viewBox="0 0 300 130" preserveAspectRatio="xMidYMid slice" aria-label="Plan d\'accès simplifié"><rect width="300" height="130" fill="#EEF0EE"/><rect x="190" y="8" width="80" height="44" rx="6" fill="#E1E6E1"/><text x="230" y="34" font-size="9" text-anchor="middle" fill="#6B7280" font-family="Poppins">ENA</text><path d="M-5 72 C 80 66, 160 70, 305 62" stroke="#fff" stroke-width="10" fill="none"/><path d="M-5 72 C 80 66, 160 70, 305 62" stroke="#E5E5E5" stroke-width="1" fill="none"/><path d="M150 -5 C 156 40, 160 90, 166 135" stroke="#fff" stroke-width="7" fill="none"/><path d="M60 -5 L 70 135" stroke="#fff" stroke-width="5" fill="none"/><text x="18" y="88" font-size="8.5" fill="#6B7280" font-family="Poppins">Boulevard Latrille</text><text x="88" y="118" font-size="8.5" fill="#6B7280" font-family="Poppins">Les 2 Plateaux</text><circle cx="206" cy="83" r="16" fill="#00B386" opacity=".15"/><path d="M206 66 c-7 0-12 5-12 12 c0 9 12 20 12 20 s12-11 12-20 c0-7-5-12-12-12z" fill="#111"/><circle cx="206" cy="78" r="4.5" fill="#fff"/></svg>';
function devisHTML(){
  return '<div class="devis"><div class="dh"><img src="assets/img/logo-gracemobility.png" alt="gracemobility."><span>Devis n° GM-2612-014<br>Abidjan, le 12/12/2026</span></div><h3>Wuling Bingo Plus</h3><div class="sub">Pour M. Serge Kouadio · Yopougon · conseiller : Yannick</div><img class="car-img" src="'+IMG+'" alt=""><table><tr><td>Wuling Bingo Plus, 100 % électrique</td><td>1</td></tr><tr><td>Couleur</td><td>Vert d\'eau</td></tr><tr><td>Prix indicatif TTC</td><td>14 900 000 FCFA</td></tr><tr><td>Apport 20 %</td><td>2 980 000 FCFA</td></tr><tr class="tot"><td>Montant à financer</td><td>11 920 000 FCFA</td></tr></table><div class="box">Financement par la banque partenaire, 36 mois, taux d\'exemple 12 % par an : <b>≈ 395 900 FCFA par mois</b>, sous réserve d\'acceptation du dossier.</div><div class="fine">Livraison au showroom Cocody ENA. Devis valable 30 jours. Données d\'exemple.</div></div>';
}
function openDevis(){$('#modalIn').innerHTML=devisHTML();$('#modal').className='modal on'}
chat.addEventListener('click',function(e){if(e.target.closest('[data-devis]'))openDevis()});
$('#modal').addEventListener('click',function(){this.className='modal'});

async function choose(s,el){
  var btn=el.querySelector('.btn');
  if(FIN){bubble('out',esc(s.opts[s.pick][0]),s.rt||s.time);return}
  await wait(900);btn.classList.add('on');
  sheetT.textContent=s.title||'Choisir';
  sheetL.innerHTML=s.opts.map(function(o){return '<li><span>'+esc(o[0])+(o[1]?'<small>'+esc(o[1])+'</small>':'')+'</span><i></i></li>'}).join('');
  sheetSend.className='sheet-send';
  sheet.className='sheet on';
  await wait(1100);
  sheetL.children[s.pick].className='sel';sheetSend.className='sheet-send on';
  await wait(900);
  sheet.className='sheet';btn.classList.remove('on');
  await wait(300);
  bubble('out',esc(s.opts[s.pick][0]),s.rt||s.time);
}

async function play(n){
  run++;var id=run;
  chat.innerHTML='';sheet.className='sheet';agReset();FIELDS={};
  var S=SCEN[n];ORDER=S.order;
  $('#pScore').className='p-score none';$('#pScore').textContent='';
  setPanel(S.init,true);renderFields([]);renderGrid();
  $('#cap').textContent=S.cap;
  [].forEach.call(document.querySelectorAll('.scen button[data-s]'),function(b){b.className=b.dataset.s==n?'on':''});
  $('.live').classList.add('on');
  try{
    for(var i=0;i<S.steps.length;i++){
      if(id!==run)return;
      var s=S.steps[i];
      if(s.time)setClock(s.time);
      if(s.day){add('<div class="day"><span>'+s.day+'</span></div>');await wait(500);continue}
      if(s.note){add('<div class="note">'+s.note+'</div>');await wait(700);setPanel(s.p);continue}
      if(s.p0)setPanel(s.p0);
      if(s.who==='out'){await wait(s.d||1400);bubble('out',s.text,s.time)}
      else {
        await typing(s.d||1100);
        if(s.card){bubble('in',(s.text?'<div style="padding:2px 6px 6px">'+s.text+'</div>':'')+cardHTML(s),s.time,'card')}
        else if(s.opts){var el=bubble('in',s.text+'<div class="btn">'+esc(s.btn||'Choisir')+'</div>',s.time,'list');if(s.pOpen)setPanel(s.pOpen);await choose(s,el)}
        else bubble('in',s.text,s.time);
      }
      await wait(350);
      setPanel(s.p);
    }
  }catch(e){if(e!=='stop')throw e}
  if(id===run)$('.live').classList.remove('on');
}

/* ---------- scénarios ---------- */
var P1=['Nom','Téléphone','Premier contact','Usage','Kilométrage','Véhicule actuel','Modèle','Financement','Économie estimée','Essai','Conseiller'];
var S1END={
 'Nom':'M. Serge Kouadio · Yopougon','Téléphone':'+225 07 •• •• •• 48','Premier contact':'WhatsApp · dim. 6/12 · 20 h 15 · réponse en 5 s','Usage':'Chauffeur VTC','Kilométrage':'≈ 200 km par jour, 6 jours sur 7','Véhicule actuel':'Voiture essence','Modèle':'Wuling Bingo Plus · prix indicatif 14 900 000 FCFA','Financement':'Banque partenaire · apport 20 % envisagé','Économie estimée':'≈ 256 600 FCFA par mois (hypothèses)','Essai':'Sam. 12/12 · 10 h · showroom Cocody ENA · VE1','Conseiller':'Yannick'};
var SCEN={
1:{cap:'Dimanche 6 décembre, 20 h 15 : le showroom est fermé, l\'assistant répond tout de suite',order:P1,
 init:{kind:'Prospect particulier',name:'Nouveau contact WhatsApp',st:0,f:{},next:''},
 steps:[
 {day:"Aujourd'hui · dimanche 6 décembre",time:'20 h 15'},
 {who:'out',time:'20:15',d:600,text:"Bonsoir, je fais du VTC, la Bingo Plus m'intéresse, c'est combien et je peux l'essayer ?",
  p:{name:'M. Serge Kouadio',f:{'Nom':'M. Serge Kouadio','Téléphone':'+225 07 •• •• •• 48','Premier contact':'WhatsApp · dim. 6/12 · 20 h 15','Modèle':'Wuling Bingo Plus'}}},
 {who:'in',time:'20:15',text:"Bonsoir M. Kouadio, merci pour votre message. Oui, la Bingo Plus s'essaie au showroom : je vous propose un créneau juste après. Deux questions pour vous donner le bon prix et la bonne estimation :",
  p:{f:{'Premier contact':'WhatsApp · dim. 6/12 · 20 h 15 · réponse en 5 s'}}},
 {who:'in',time:'20:16',text:'<strong>1/2</strong> · Pour quel usage principal ?',btn:"Choisir l'usage",title:'Usage principal',opts:[['VTC ou taxi','Je roule pour une plateforme ou en indépendant'],['Usage personnel ou familial',''],['Pour mon entreprise',''],['Autre','Je précise par message']],pick:0,
  p:{f:{'Usage':'Chauffeur VTC'}}},
 {who:'out',time:'20:16',text:"Je fais environ 200 km par jour, 6 jours sur 7. Aujourd'hui je roule en essence.",
  p:{f:{'Nom':'M. Serge Kouadio · Yopougon','Kilométrage':'≈ 200 km par jour, 6 jours sur 7','Véhicule actuel':'Voiture essence'}}},
 {who:'in',time:'20:17',text:'<strong>2/2</strong> · Comment pensez-vous payer le véhicule ?',btn:'Choisir',title:'Mode de paiement',opts:[['Comptant',''],['Financement bancaire','Un apport, puis des mensualités'],['Je ne sais pas encore',''],['Autre','Je précise par message']],pick:1,
  p:{st:1,score:'Prospect chaud',hot:1,f:{'Financement':'Banque partenaire · apport à définir'}}},
 {who:'in',time:'20:17',text:"Merci, c'est clair. La Wuling Bingo Plus est à <strong>14 900 000 FCFA TTC</strong> (prix indicatif). Avec la banque partenaire, vous pouvez démarrer avec un apport de 20 %, soit 2 980 000 FCFA, et financer le reste sur 36 mois, sous réserve d'acceptation du dossier.",
  p:{f:{'Modèle':'Wuling Bingo Plus · prix indicatif 14 900 000 FCFA','Financement':'Banque partenaire · apport 20 % envisagé'}}},
 {who:'in',time:'20:17',card:'fiche',d:900},
 {who:'in',time:'20:18',card:'eco',d:1000,p:{f:{'Économie estimée':'≈ 256 600 FCFA par mois (hypothèses)'}}},
 {who:'in',time:'20:18',text:"Pour l'essai (45 min, avec un conseiller), voici les prochains créneaux libres au showroom Cocody ENA :",btn:'Voir les créneaux',title:"Créneaux d'essai",
  opts:[['Lundi 7/12 · 16 h',''],['Mercredi 9/12 · 16 h',''],['Jeudi 10/12 · 11 h',''],['Samedi 12/12 · 10 h',''],['Samedi 12/12 · 15 h',''],['Autre jour ou heure','Je propose un moment']],pick:3,
  pOpen:{offer:['0-5','2-5','3-2','5-1','5-4']},
  p:{unoffer:1,st:2,me:{'5-1':{t:'S. Kouadio',s:'VE1 · Yannick'}},f:{'Essai':'Sam. 12/12 · 10 h · showroom Cocody ENA · VE1','Conseiller':'Yannick'}}},
 {who:'in',time:'20:19',text:"C'est réservé ✅<br><strong>Samedi 12 décembre 2026 à 10 h</strong><br>Showroom gracemobility., Cocody 2 Plateaux, derrière l'ENA.<br>Votre conseiller : Yannick, avec une Bingo Plus Vert d'eau."},
 {who:'in',time:'20:19',card:'map',d:700},
 {who:'in',time:'20:19',text:"À apporter :<ul><li>votre permis de conduire, obligatoire pour l'essai ;</li><li>une pièce d'identité.</li></ul>Je vous envoie un rappel vendredi soir. Pour changer l'heure, répondez simplement ici.",
  p:{next:'<b>Prochaine action</b> · rappel automatique vendredi 11/12 à 18 h. Yannick reçoit la fiche et prépare la Bingo Plus Vert d\'eau (VE1).'}},
 {who:'out',time:'20:20',text:'Merci, à samedi 👍'}
 ]},
2:{cap:"La veille de l'essai, puis juste après : rappel, avis, financement et devis",order:P1.concat(['Rappel','Avis après essai','Couleur','Simulation','Devis']),
 init:{kind:'Prospect particulier',name:'M. Serge Kouadio',st:2,score:'Prospect chaud',hot:1,f:S1END,me:{'5-1':{t:'S. Kouadio',s:'VE1 · Yannick'}},next:'<b>Prochaine action</b> · rappel automatique vendredi 11/12 à 18 h.'},
 steps:[
 {day:'Vendredi 11 décembre',time:'18 h 00'},
 {who:'in',time:'18:00',d:800,text:"Bonsoir M. Kouadio, petit rappel : votre essai de la Bingo Plus, c'est <strong>demain samedi 12/12 à 10 h</strong>, showroom Cocody ENA. Yannick vous attend avec la Vert d'eau. Pensez à votre permis de conduire 🪪",btn:'Répondre',title:'Votre essai de demain',opts:[['Je confirme',''],["Décaler l'heure",''],["Annuler l'essai",''],['Autre','Je précise par message']],pick:0,
  p:{f:{'Rappel':'Envoyé ven. 11/12 à 18 h · essai confirmé'},next:'<b>Prochaine action</b> · essai samedi 12/12 à 10 h avec Yannick (VE1).'}},
 {who:'in',time:'18:00',text:"Merci, c'est confirmé. À demain !"},
 {day:'Samedi 12 décembre',time:'11 h 15'},
 {note:'Essai effectué au showroom de 10 h à 10 h 50',p:{me:{'5-1':{t:'Essai effectué',s:'S. Kouadio · VE1',done:1}}}},
 {who:'in',time:'11:15',text:"Merci d'être passé ce matin, M. Kouadio. Comment avez-vous trouvé la Bingo Plus ?",btn:'Donner mon avis',title:'Votre avis sur l\'essai',opts:[['Très bien, elle me convient',''],["Bien, j'ai encore des questions",''],['Pas convaincu',''],['Autre','Je précise par message']],pick:0,
  p:{f:{'Avis après essai':'Très bien, elle me convient'}}},
 {who:'out',time:'11:17',text:'Très silencieuse, et la clim est bonne. Je prends la Vert d\'eau.',p:{f:{'Couleur':"Vert d'eau"}}},
 {who:'in',time:'11:17',text:'Excellent choix. Je vous prépare une simulation de financement avec la banque partenaire ?',btn:'Choisir',title:'Simulation de financement',opts:[["Oui, avec 20 % d'apport",''],['Oui, avec un autre apport',''],['Non, je paie comptant',''],['Autre','Je précise par message']],pick:0},
 {who:'in',time:'11:18',card:'simu',d:1000,p:{f:{'Simulation':'Apport 2 980 000 · 36 mois · ≈ 395 900 FCFA par mois'}}},
 {who:'in',time:'11:18',card:'devis',text:'Voici votre devis :',d:900,p:{st:3,f:{'Devis':'Envoyé sam. 12/12 à 11 h 18 · 14 900 000 FCFA TTC (prix indicatif)'}}},
 {who:'in',time:'11:19',text:"Yannick vous appelle lundi 14/12 pour monter le dossier de financement avec vous. D'ici là, je reste disponible ici pour toute question.",
  p:{next:'<b>Prochaine action</b> · lundi 14/12, Yannick appelle M. Kouadio pour le dossier de la banque partenaire.'}},
 {who:'out',time:'11:20',text:'Parfait, merci 🙏'}
 ]},
3:{cap:'Lundi 7 décembre, 8 h 42 : une entreprise de livraison veut passer à l\'électrique',
 order:['Société','Secteur','Premier contact','Besoin','Usage','Kilométrage','Recharge','Financement','Potentiel','Rendez-vous','Journée d\'essai'],
 init:{kind:'Prospect entreprise · flotte',name:'Nouveau contact WhatsApp',st:0,f:{},next:''},
 steps:[
 {day:'Lundi 7 décembre',time:'8 h 42'},
 {who:'out',time:'08:42',d:600,text:"Bonjour, nous sommes une société de livraison urbaine à Marcory. Nous voulons passer 8 véhicules à l'électrique. Vous avez une offre pour les entreprises ?",
  p:{name:'Lagune Express Livraison',f:{'Société':'Lagune Express Livraison','Secteur':'Livraison urbaine · Marcory','Premier contact':'WhatsApp · lun. 7/12 · 8 h 42','Besoin':'8 véhicules électriques'}}},
 {who:'in',time:'08:42',text:"Bonjour et merci pour votre message. Oui : gracemobility. équipe déjà des flottes professionnelles à Abidjan, par exemple Flot, qui roule avec 10 Bingo Plus. Trois questions pour préparer une proposition adaptée à vos 8 véhicules :"},
 {who:'in',time:'08:43',text:'<strong>1/3</strong> · À quoi serviront les véhicules ?',btn:'Choisir',title:'Usage des véhicules',opts:[['Livraison de colis en ville',''],['Transport de personnel',''],['Véhicules de service ou commerciaux',''],['Autre','Je précise par message']],pick:0,p:{f:{'Usage':'Livraison de colis en ville'}}},
 {who:'in',time:'08:43',text:'<strong>2/3</strong> · Combien de kilomètres par véhicule et par jour ?',btn:'Choisir',title:'Kilométrage par jour',opts:[['Moins de 100 km',''],['100 à 200 km',''],['Plus de 200 km',''],['Autre','Je précise par message']],pick:1,p:{f:{'Kilométrage':'100 à 200 km par véhicule et par jour'}}},
 {who:'out',time:'08:44',text:'Environ 150 km. Les livreurs partent du dépôt de Marcory à 7 h, on peut recharger au dépôt la nuit.',p:{f:{'Kilométrage':'≈ 150 km par véhicule et par jour','Recharge':'Au dépôt de Marcory, la nuit'}}},
 {who:'in',time:'08:44',text:"<strong>3/3</strong> · Comment envisagez-vous l'achat ?",btn:'Choisir',title:"Mode d'achat",opts:[['Comptant',''],['Financement bancaire',''],['Achat progressif, par lots',''],['Autre','Je précise par message']],pick:1,
  p:{st:1,score:'Grand compte',hot:1,f:{'Financement':'Bancaire, via la banque partenaire','Potentiel':'8 Bingo Plus ≈ 119 200 000 FCFA (prix indicatif, avant conditions flotte)'}}},
 {who:'in',time:'08:45',text:"Merci, votre besoin est clair. Pour une flotte, notre conseiller entreprises vous présente une offre dédiée : prix flotte, financement et recharge au dépôt. Quand pouvez-vous le recevoir, 30 minutes ?",btn:'Voir les disponibilités',title:'Rendez-vous conseiller entreprises',opts:[['Mardi 8/12 · 15 h','En visio'],['Mercredi 9/12 · 10 h','À votre dépôt de Marcory'],['Jeudi 10/12 · 9 h','Au showroom Cocody ENA'],['Autre','Je propose un moment']],pick:1,
  p:{f:{'Rendez-vous':'Mer. 9/12 · 10 h · dépôt de Marcory · conseiller entreprises'},extra:[['Mer. 9/12 · 10 h · RDV conseiller entreprises','Lagune Express Livraison · Marcory']]}},
 {who:'in',time:'08:45',text:"Rendez-vous confirmé ✅<br><strong>Mercredi 9 décembre à 10 h</strong>, à votre dépôt de Marcory, avec notre conseiller entreprises. Il regardera aussi votre installation électrique pour la recharge de nuit."},
 {who:'in',time:'08:46',text:"Pour que vos livreurs jugent sur le terrain, nous proposons une <strong>journée d'essai sur site</strong> : 2 Bingo Plus livrées à votre dépôt pour une vraie journée de tournées. On la prévoit ?",btn:'Choisir',title:"Journée d'essai sur site",opts:[['Oui, jeudi 17/12',''],['Oui, à une autre date',''],['Plus tard, après le rendez-vous',''],['Autre','Je précise par message']],pick:0,
  p:{st:2,f:{"Journée d'essai":'Jeu. 17/12 · 7 h à 18 h · VE1 et VE2 au dépôt de Marcory'},extra:[['Mer. 9/12 · 10 h · RDV conseiller entreprises','Lagune Express Livraison · Marcory'],["Jeu. 17/12 · 7 h à 18 h · Journée d'essai sur site",'VE1 + VE2 · semaine suivante']]}},
 {who:'in',time:'08:46',text:"C'est noté : <strong>jeudi 17 décembre, de 7 h à 18 h</strong>, 2 Bingo Plus chargées à votre dépôt. Prévoyez le permis des livreurs qui conduiront. Vous recevrez un rappel la veille.",
  p:{next:'<b>Prochaine action</b> · le conseiller entreprises prépare l\'offre flotte (8 véhicules, financement, recharge au dépôt) avant mercredi 9/12.'}},
 {who:'out',time:'08:47',text:'Très bien, merci. À mercredi.'}
 ]}
};

var cur=+(Q.get('s')||1);if(!SCEN[cur])cur=1;
[].forEach.call(document.querySelectorAll('.scen button[data-s]'),function(b){b.addEventListener('click',function(){cur=+b.dataset.s;play(cur)})});
$('#replay').addEventListener('click',function(){play(cur)});
play(cur);
})();
