document.head.insertAdjacentHTML('beforeend','<style>.moitie{background:#ffd59a}</style>');
const MOITIE=PRIX/2;
const trouver=(mid,vid)=>cotis.find(c=>c.membre_id===mid&&c.mariage_id===vid);
const verse=(mid,vid)=>{const c=trouver(mid,vid);return c?Number(c.montant??PRIX):0;};

async function poser(mid,vid,x){
  if(trouver(mid,vid)&&!await ecrire(rest('fu_cotisations',{method:'DELETE',query:'?membre_id=eq.'+mid+'&mariage_id=eq.'+vid})))return false;
  if(x)return ecrire(rest('fu_cotisations',{method:'POST',body:{membre_id:mid,mariage_id:vid,montant:x}}));
  return true;
}

function actions(mid,vid){
  const v=verse(mid,vid);
  const badge=v>=PRIX?'<span class="badge paye">Payé</span>':v>0?'<span class="badge moitie">Moitié ('+fr(v)+' F)</span>':'<span class="badge attente">Pas payé</span>';
  if(!admin)return badge;
  const b=(x,t)=>'<button class="mini" data-pm="'+mid+'" data-pv="'+vid+'" data-x="'+x+'">'+t+'</button>';
  return badge+(v>=PRIX?b(0,'Annuler'):v>0?b(PRIX,'Solde payé')+b(0,'Annuler'):b(PRIX,'Payé')+b(MOITIE,'Moitié'));
}

bloc=function(mar,ouvert){
  const cot=membres.filter(m=>m.id!==mar.membre_id);
  const total=cot.reduce((t,m)=>t+verse(m.id,mar.id),0);
  const nbP=cot.filter(m=>verse(m.id,mar.id)>=PRIX).length;
  const nbM=cot.filter(m=>{const v=verse(m.id,mar.id);return v>0&&v<PRIX;}).length;
  const marie=membres.find(m=>m.id===mar.membre_id);
  const phrase=marie?esc(nettoyer(marie.nom))+' '+(estPasse(mar)?'a reçu':'a reçu à ce jour')+' '+fr(total)+' F CFA':'Total collecté : '+fr(total)+' F CFA';
  const entete=marie?'<div class="member"><span><b>Marié :</b> '+esc(marie.nom)+'</span><span class="badge prog">Ne cotise pas</span></div>':'';
  const lignes=cot.map(m=>'<div class="member'+(m.nom===userActuel?' moi':'')+'"><span>'+esc(m.nom)+'</span><span>'+actions(m.id,mar.id)+'</span></div>').join('');
  const sup=admin?'<p><button class="mini danger" data-delmar="'+mar.id+'">Supprimer ce mariage</button></p>':'';
  return '<details class="mar" data-id="'+mar.id+'"'+(ouvert?' open':'')+'><summary><span class="ttl">'+esc(mar.nom)+' - '+jour(mar.date_mariage)+' <small>('+nbP+'/'+cot.length+' payés'+(nbM?', '+nbM+' à moitié':'')+')</small></span><span class="gros">'+phrase+'</span></summary>'+entete+lignes+sup+'</details>';
};

const ancienAfficher=afficher;
afficher=function(){
  ancienAfficher();
  let paye=0,du=0,nbP=0,nbM=0,nbA=0;
  mariages.filter(m=>!estPasse(m)).forEach(mar=>membres.forEach(m=>{
    if(m.id===mar.membre_id)return;
    const v=verse(m.id,mar.id);
    paye+=v;du+=Math.max(0,PRIX-v);
    if(v>=PRIX)nbP++;else{nbA++;if(v>0)nbM++;}
  }));
  $('totalPaye').textContent=fr(paye);$('totalAttente').textContent=fr(du);
  $('nbPaye').textContent=nbP+(nbM?' + '+nbM+' à moitié':'');$('nbAttente').textContent=nbA;
  const passes=mariages.filter(estPasse);
  if(!passes.length)return;
  const dettes=membres.map(m=>{
    const liste=passes.filter(mar=>mar.membre_id!==m.id&&verse(m.id,mar.id)<PRIX);
    return {m,liste,reste:liste.reduce((t,mar)=>t+PRIX-verse(m.id,mar.id),0)};
  }).filter(x=>x.liste.length).sort((a,b)=>b.reste-a.reste);
  $('totalCredit').textContent=fr(dettes.reduce((t,x)=>t+x.reste,0));
  $('nbCredit').textContent=dettes.length;
  $('nbAJour').textContent=membres.length-dettes.length;
  $('credits').innerHTML=dettes.length?dettes.map(x=>'<details class="mar" data-id="c'+x.m.id+'"'+(ouverts.has('c'+x.m.id)?' open':'')+'><summary><span class="ttl">'+esc(x.m.nom)+'</span><span class="gros" style="color:#a3200d;font-size:18px">Reste à payer : '+fr(x.reste)+' F CFA</span></summary>'+x.liste.map(mar=>'<div class="member"><span>'+esc(mar.nom)+' - '+jour(mar.date_mariage)+'</span><span>'+actions(x.m.id,mar.id)+'</span></div>').join('')+'</details>').join(''):'<p class="vide">Tout le monde est à jour pour les mariages passés.</p>';
};

enregistrerCotisation=async function(){
  const m=+$('selectMembre').value,v=+$('selectMariage').value;
  if(!m||!v)return alert('Choisis un membre et un mariage');
  if(mariages.find(x=>x.id===v)?.membre_id===m)return alert('Le marié ne cotise pas pour son propre mariage.');
  if(verse(m,v)>=PRIX)return alert('Déjà enregistré !');
  if(await poser(m,v,PRIX))alert('Cotisation enregistrée : 10 000 F');
};

document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-pm]');
  if(b)poser(+b.dataset.pm,+b.dataset.pv,+b.dataset.x);
});
afficher();
