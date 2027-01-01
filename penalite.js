const PENALITE=1000, DEBUT_PENALITE='2027-01-01';
let pens=[];
document.head.insertAdjacentHTML('beforeend','<style>.pen{background:#f3d6ff}</style>');
$('pageCredits').insertAdjacentHTML('beforeend','<div class="box"><h2>Coffre des pénalités</h2><p class="note" style="margin:0 0 10px">1 000 F si la cotisation n’est pas entièrement payée au plus tard le lendemain du mariage. Cet argent ne va pas au marié.</p><div id="coffre"></div></div>');

const limite=mar=>new Date(Date.parse(mar.date_mariage+'T00:00:00Z')+86400000).toISOString().slice(0,10);
const penPayee=(mid,vid)=>pens.some(p=>p.membre_id===mid&&p.mariage_id===vid);
function enRetard(mid,mar){
  if(!mar||!mar.date_mariage||mar.date_mariage<DEBUT_PENALITE||mar.membre_id===mid)return false;
  const c=trouver(mid,mar.id);
  if(c&&Number(c.montant??PRIX)>=PRIX)return !!c.paye_le&&c.paye_le>limite(mar);
  return aujourdhui()>limite(mar);
}
function ligneP(mid,vid){
  const ok=penPayee(mid,vid);
  const badge='<span class="badge '+(ok?'paye':'pen')+'">Pénalité 1 000 F '+(ok?'payée':'due')+'</span>';
  return badge+(admin?'<button class="mini" data-pen="'+mid+'" data-pv="'+vid+'">'+(ok?'Annuler pénalité':'Pénalité reçue')+'</button>':'');
}

const ancienActions=actions;
actions=function(mid,vid){
  const h=ancienActions(mid,vid);
  return enRetard(mid,mariages.find(x=>x.id===vid))?h+' '+ligneP(mid,vid):h;
};

const afficherAvant=afficher;
afficher=function(){
  afficherAvant();
  const l=[];
  mariages.forEach(mar=>membres.forEach(m=>{if(enRetard(m.id,mar))l.push({m,mar,ok:penPayee(m.id,mar.id)});}));
  const recu=l.filter(x=>x.ok).length*PENALITE, du=l.length*PENALITE-recu;
  $('coffre').innerHTML='<p><b style="font-size:20px">Dans le coffre : '+fr(recu)+' F CFA</b><br>Pénalités à récupérer : '+fr(du)+' F CFA</p>'+l.map(x=>'<div class="member"><span>'+esc(x.m.nom)+'<br><small>'+esc(x.mar.nom)+'</small></span><span>'+ligneP(x.m.id,x.mar.id)+'</span></div>').join('');
};

async function chargerPen(){
  const r=await rest('fu_penalites',{query:'?select=*'});
  if(r.error)return erreur('Pénalités : '+r.error.message);
  pens=r.data||[];afficher();
}
const ancienCharger=charger;
charger=async function(){await ancienCharger();await chargerPen();};

document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-pen]');if(!b)return;
  const mid=+b.dataset.pen,vid=+b.dataset.pv;
  ecrire(penPayee(mid,vid)?rest('fu_penalites',{method:'DELETE',query:'?membre_id=eq.'+mid+'&mariage_id=eq.'+vid}):rest('fu_penalites',{method:'POST',body:{membre_id:mid,mariage_id:vid}}));
});
chargerPen();
