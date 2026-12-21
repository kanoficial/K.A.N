
(function(){
'use strict';
const KAN_THREATS=[["O Diabo",400,"Relíquia","Médio","o-diabo"],["Aberração de Carne",40,"Criatura","Grande","aberracao-de-carne"],["Aniquilação",380,"Criatura","Colossal","aniquilacao"],["Carente",300,"Criatura","Grande","carente"],["Dama de Sangue",60,"Criatura","Enorme","dama-de-sangue"],["Enpap-X",180,"Criatura","Grande","enpap-x"],["Kerberos",340,"Criatura","Enorme","kerberos"],["Minotauro",280,"Criatura","Grande","minotauro"],["Mulher Afogada",140,"Criatura","Grande","mulher-afogada"],["Titã de Sangue",220,"Criatura","Colossal","tita-de-sangue"],["Zumbi de Sangue",20,"Criatura","Médio","zumbi-de-sangue"],["Zumbi de Sangue Bestial",100,"Criatura","Grande","zumbi-de-sangue-bestial"],["O Deus da Morte",400,"Relíquia","Grande","o-deus-da-morte"],["Aracnasita",80,"Criatura","Grande","aracnasita"],["Carniçal Preto da Morte",200,"Criatura","Médio","carnical-preto-da-morte"],["Ceifador Espiral",380,"Criatura","Grande","ceifador-espiral"],["Enraizado",120,"Criatura","Médio","enraizado"],["Escutado",160,"Criatura","Médio","escutado"],["Esqueleto de Lodo",20,"Criatura","Médio","esqueleto-de-lodo"],["Marionete",280,"Criatura","Médio","marionete"],["Múmia Xipófaga",240,"Criatura","Médio","mumia-xipofaga"],["Nidere",320,"Criatura","Grande","nidere"],["Sempiternal",360,"Criatura","Médio","sempiternal"],["Succ",40,"Criatura","Médio","succ"],["Máscara do Desespero",400,"Relíquia","Minúsculo","mascara-do-desespero"],["Anjo",380,"Criatura","Enorme","anjo"],["Bicho-Papão",300,"Criatura","Grande","bicho-papao"],["Espreitador",220,"Criatura","Médio","espreitador"],["Estrangeiro",340,"Criatura","Grande","estrangeiro"],["Existido",20,"Criatura","Médio","existido"],["Lembrado",100,"Criatura","Médio","lembrado"],["Ocioso",260,"Criatura","Grande","ocioso"],["Parasita de Culpa",60,"Criatura","Médio","parasita-de-culpa"],["Rastejador Sombrio",180,"Criatura","Médio","rastejador-sombrio"],["Silhueta",360,"Criatura","Médio","silhueta"],["Vulto",40,"Criatura","Médio","vulto"],["Anfitrião",413,"Relíquia","Médio","anfitriao"],["Anárquico",20,"Criatura","Médio","anarquico"],["Anárquico Descontrolado",120,"Criatura","Médio","anarquico-descontrolado"],["Anomalia",380,"Criatura","Médio","anomalia"],["Anomiático",240,"Criatura","Médio","anomiatico"],["Ciborgue",80,"Criatura","Grande","ciborgue"],["Empecilho",20,"Criatura","Enorme","empecilho"],["Infecticídio",280,"Criatura","Enorme","infecticidio"],["Perturbado de Energia",40,"Criatura","Médio","perturbado-de-energia"],["Sukkalgir",160,"Criatura","Médio","sukkalgir"],["Telopsia",340,"Criatura","Médio","telopsia"],["Tempestuoso",360,"Criatura","Médio","tempestuoso"],["Viajante",200,"Criatura","Médio","viajante"],["Degolificada",320,"Criatura","Médio","degolificada"],["Bandido",10,"Pessoa","Médio","bandido"],["Capanga",20,"Pessoa","Médio","capanga"],["Soldado de Aluguel",40,"Pessoa","Médio","soldado-de-aluguel"],["Assassino",80,"Pessoa","Médio","assassino"],["Comandante Mercenário",120,"Pessoa","Médio","comandante-mercenario"],["Iniciado",20,"Pessoa","Médio","iniciado"],["Investido",40,"Pessoa","Médio","investido"],["Líder do culto",140,"Pessoa","Médio","lider-do-culto"],["Policial",20,"Pessoa","Médio","policial"],["Policial de Elite",60,"Pessoa","Médio","policial-de-elite"],["Chefe de polícia",100,"Pessoa","Médio","chefe-de-policia"],["Cão de guarda",10,"Animal","Médio","cao-de-guarda"],["Enxame de abelhas",10,"Animal (enxame)","Médio","enxame-de-abelhas"],["Enxame de ratos",10,"Animal (enxame)","Médio","enxame-de-ratos"],["Jacaré",40,"Animal","Grande","jacare"],["Javaporco",20,"Animal","Médio","javaporco"],["Onça-pintada",40,"Animal","Médio","onca-pintada"],["Sucuri",40,"Animal","Grande","sucuri"]].map(function(x,i){return {id:i+1,nome:x[0],vd:x[1],tipo:x[2],tamanho:x[3],slug:x[4]};});
function threatIllustration(t){
 var seed=t.id||1, palettes=['#a82b43','#7d496d','#9b6a38','#4f8190','#826a9d','#a14e35','#557d5a','#9a344c'];
 var accent=palettes[(seed*7)%palettes.length], shape=seed%4, kind=String(t.tipo||'').toLowerCase();
 var figure=kind.indexOf('pessoa')>=0
  ? '<path d="M112 186 Q116 135 145 126 L145 108 Q126 96 130 70 Q134 42 160 42 Q186 42 190 70 Q194 96 175 108 L175 126 Q204 135 208 186Z"/>'
  : kind.indexOf('animal')>=0
  ? '<path d="M58 150 Q72 112 119 112 L145 88 L173 112 Q221 103 254 143 L239 158 L222 151 L215 190 L196 190 L190 154 L117 154 L108 190 L89 190 L91 153 L68 166Z"/><path d="M239 142 Q270 119 277 91" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>'
  : shape===0
  ? '<path d="M91 184 Q73 147 98 118 L111 82 L139 93 L160 54 L181 93 L209 82 L222 118 Q247 147 229 184Z"/>'
  : shape===1
  ? '<path d="M82 185 Q64 139 105 113 L112 76 L142 89 L160 48 L178 89 L208 76 L215 113 Q256 139 238 185Z"/>'
  : shape===2
  ? '<path d="M92 186 Q79 146 104 121 Q92 90 126 84 L140 54 L160 80 L180 54 L194 84 Q228 90 216 121 Q241 146 228 186Z"/>'
  : '<path d="M86 185 Q73 146 106 120 L99 89 L135 99 L160 52 L185 99 L221 89 L214 120 Q247 146 234 185Z"/>';
 var horns=kind.indexOf('pessoa')>=0?'':'<path d="M128 79 L108 38 L145 67 M192 79 L212 38 L175 67" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>';
 var tentacles=kind.indexOf('animal')>=0||kind.indexOf('pessoa')>=0?'':'<path d="M105 157 Q62 172 78 198 M215 157 Q258 172 242 198 M139 177 Q121 204 130 211 M181 177 Q199 204 190 211" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>';
 var eyes=kind.indexOf('pessoa')>=0?'<path d="M143 78 L153 81 M167 81 L177 78" stroke="'+accent+'" stroke-width="5" stroke-linecap="round"/>':'<ellipse cx="143" cy="105" rx="7" ry="11" fill="'+accent+'"/><ellipse cx="177" cy="105" rx="7" ry="11" fill="'+accent+'"/>';
 return '<svg viewBox="0 0 320 220" role="img" aria-label="Ilustração original de '+esc(t.nome)+'" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="bg'+seed+'" cx="50%" cy="35%" r="75%"><stop stop-color="'+accent+'" stop-opacity=".48"/><stop offset="1" stop-color="#100d12"/></radialGradient><filter id="glow'+seed+'"><feGaussianBlur stdDeviation="7"/></filter></defs><rect width="320" height="220" rx="12" fill="url(#bg'+seed+')"/><circle cx="160" cy="111" r="82" fill="'+accent+'" opacity=".16" filter="url(#glow'+seed+')"/><g fill="#09090c" stroke="#d7c7cd" stroke-opacity=".26" stroke-width="2">'+figure+horns+tentacles+'</g><g>'+eyes+'</g><path d="M28 196 H292" stroke="'+accent+'" stroke-opacity=".65"/><text x="160" y="211" text-anchor="middle" fill="#e6dce0" font-size="8" letter-spacing="2" opacity=".75">K.A.N · ARQUIVO DE AMEAÇAS</text></svg>';
}
function img(t){return 'https://crisordemparanormal.com/img/creatures/'+t.slug+'-profile.webp';}
function threatArt(t,detail){
 var cls=detail?'threat-detail-art':'threat-card-art';
 return '<div class="'+cls+' threat-photo"><img src="'+img(t)+'" alt="'+safe(t.nome)+'" loading="lazy" data-kan-error="remove-unavailable-image"></div>';
}
function safe(v){return esc(String(v));}
function threatElements(t){
 if(t.id===43)return ['Energia'];
 var sheet=KAN_THREAT_SHEETS[t.id];
 if(sheet&&Array.isArray(sheet.elementos)&&sheet.elementos.length)return sheet.elementos;
 if(t.tipo!=='Criatura')return ['Mundanas'];
 return ['A classificar'];
}
function threatCard(t){
 return '<button class="threat-card" type="button" data-id="'+t.id+'">'+threatArt(t,false)+'<span class="threat-card-name">'+safe(t.nome)+'</span></button>';
}
var selectedThreatElement='';
window.renderThreatCatalog=function(){
 var h=document.getElementById('v-threats');if(!h)return;
 h.innerHTML='<section class="kan-intro threats-intro"><div class="eyebrow">ARQUIVO DE AMEAÇAS</div><h2>Ameaças por elemento</h2><p>Escolha um elemento para ver somente as ameaças dessa categoria.</p></section><section class="panel"><nav class="threat-element-tabs" aria-label="Filtrar ameaças por elemento"><button type="button" class="threat-element-tab" data-element="Medo" aria-pressed="false">Medo</button><button type="button" class="threat-element-tab" data-element="Conhecimento" aria-pressed="false">Conhecimento</button><button type="button" class="threat-element-tab" data-element="Sangue" aria-pressed="false">Sangue</button><button type="button" class="threat-element-tab" data-element="Morte" aria-pressed="false">Morte</button><button type="button" class="threat-element-tab" data-element="Energia" aria-pressed="false">Energia</button><button type="button" class="threat-element-tab" data-element="Mundanas" aria-pressed="false">Mundano</button></nav><div class="threats-tools"><input id="threatSearch" type="search" placeholder="Pesquisar ameaça pelo nome" aria-label="Pesquisar ameaça"><span class="hint">'+KAN_THREATS.length+' registros</span></div><div id="threatGroups"><div class="empty">Selecione um elemento para listar as ameaças.</div></div></section>';
 h.querySelectorAll('.threat-element-tab').forEach(function(b){b.addEventListener('click',function(){selectedThreatElement=b.dataset.element;window.filterThreatCatalog();});});
 document.getElementById('threatSearch').addEventListener('input',window.filterThreatCatalog);
 selectedThreatElement='';
};
window.filterThreatCatalog=function(){
 var root=document.getElementById('threatGroups');if(!root)return;
 var q=(document.getElementById('threatSearch').value||'').trim().toLocaleLowerCase('pt-BR');
 document.querySelectorAll('.threat-element-tab').forEach(function(b){var active=b.dataset.element===selectedThreatElement;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active?'true':'false');});
 if(!selectedThreatElement){root.innerHTML='<div class="empty">Selecione um elemento para listar as ameaças.</div>';return;}
 var items=KAN_THREATS.filter(function(t){return threatElements(t).includes(selectedThreatElement)&&t.nome.toLocaleLowerCase('pt-BR').includes(q);});
 root.innerHTML=items.length?'<section class="threat-element-group"><h3 class="threat-element-heading" data-element="'+safe(selectedThreatElement)+'">'+(selectedThreatElement==='Mundanas'?'Mundano':safe(selectedThreatElement))+'</h3><div class="threats-grid">'+items.map(threatCard).join('')+'</div></section>':'<div class="empty">Nenhuma ameaça encontrada nessa categoria.</div>';
 root.querySelectorAll('[data-id]').forEach(function(b){b.addEventListener('click',function(){window.previewThreat(Number(b.dataset.id));});});
};
window.previewThreat=function(id){
 var t=KAN_THREATS.find(function(x){return x.id===Number(id);});if(!t)return;
 openModal('<div class="row" style="justify-content:space-between;align-items:center"><span class="eyebrow">AMEAÇA CATALOGADA</span><button class="btn sm ghost" data-kan-action="modal-close">Fechar ×</button></div>'+threatArt(t,true)+'<h2 style="margin:14px 0 10px">'+safe(t.nome)+'</h2><div class="threat-meta"><span>VD '+t.vd+'</span><span>'+safe(t.tipo)+'</span><span>'+safe(t.tamanho)+'</span>'+threatElements(t).map(function(element){return '<span class="threat-element-chip" data-element="'+safe(element)+'">'+safe(element)+'</span>';}).join('')+'</div><button class="btn primary block" data-kan-action="threat-open-sheet" data-kan-id="'+t.id+'">Acessar ficha</button>',true);
};
var KAN_THREAT_SHEETS={
 1:{
  elementos:["Sangue"],atributos:{AGI:6,FOR:6,INT:6,PRE:6,VIG:6},
  defesa:66,pv:1666,pvMachucado:833,deslocamento:"18m / 12q",
  pericias:[["Percepção","6d20+25"],["Iniciativa","6d20+35"],["Fortitude","6d20+35"],["Reflexos","6d20+35"],["Vontade","6d20+35"]],
  sentidos:["Percepção às cegas"],imunidades:["Condições de atordoamento e paralisia","Dano e efeitos de Sangue"],
  resistencias:[["Balístico",20],["Impacto",20],["Perfuração",20]],vulnerabilidades:["Morte"],
  presenca:"DT 45 · 10d8 mental",
  habilidades:[
   ["Ardiloso","O Diabo gosta de fazer pactos e ocasionalmente aparece para pessoas normais. Pode escolher não ativar sua Presença Perturbadora quando encontra um personagem."],
   ["Decepar Máscara","A intensidade dos sentimentos do Diabo é a única coisa capaz de romper a calmaria do Equilíbrio e resolver o Enigma de Medo da Máscara do Desespero."],
   ["Potência de Sangue","O Diabo recupera 50 PV no início de cada um de seus turnos. Seu modificador para testes de perícia baseados em Força, Vigor ou Presença é +35; para os demais atributos, +25."],
   ["Explodir em Sangue","Habilidade especial que permite ao Diabo controlar o sangue de seres com os quais tenha contato direto."],
   ["Sangrar","Ao acertar com seu chifre, pode deixá-lo preso no alvo; o chifre cresce novamente no início de seu turno."],
   ["Transportar pelo Sangue","Pode se deslocar através do Sangue exposto ou próximo de alguém machucado ou morrendo."]
  ],
  acoes:[["Arma Sangrenta","Corpo a corpo x2"],["Chifre do Diabo","Corpo a corpo"],["Arma Sangrenta","Distância x2 · alcance médio"]]
 },
 2:{
  elementos:["Sangue"],atributos:{AGI:1,FOR:3,INT:0,PRE:1,VIG:3},defesa:19,pv:70,pvMachucado:35,deslocamento:"9m / 6q",
  pericias:[["Percepção","1d20+5"],["Iniciativa","1d20"],["Fortitude","3d20+10"],["Reflexos","1d20"],["Vontade","1d20"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",5],["Impacto",5],["Perfuração",5],["Sangue",10]],vulnerabilidades:["Morte"],presenca:"DT 15 · 3d6 mental",
  habilidades:[["Agarrão","Ao acertar Pancada, pode tentar agarrar o alvo; mantém até dois personagens agarrados."],["Abocanhar","Pode levar até dois alvos agarrados para sua boca central. O alvo sofre dano enquanto permanecer abocanhado; aliados adjacentes podem tentar libertá-lo."]],
  acoes:[["Pancada","Corpo a corpo x2 · teste 3d20+10 · dano 2d6+6 impacto"]],
  fonte:"Livro de Regras v1.2, pp. 182–183",confirmada:true
 },
 3:{
  elementos:["Sangue"],atributos:{AGI:4,FOR:5,INT:3,PRE:4,VIG:5},defesa:58,pv:1200,pvMachucado:600,deslocamento:"15m / 10q",
  pericias:[["Percepção","4d20+20"],["Iniciativa","4d20+20"],["Fortitude","5d20+30"],["Reflexos","4d20+25"],["Vontade","4d20+20"],["Atletismo","5d20+20"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Dano",50]],vulnerabilidades:["Morte"],presenca:"DT 45 · 9d8 mental",
  habilidades:[["Agarrão","Ao acertar Tentáculos Espinhentos, pode agarrar o alvo; mantém até quatro personagens agarrados."],["Instinto Aniquilador","Quando um personagem em alcance curto se movimenta mais de 3m, a Aniquilação pode atacar com Tentáculos Espinhentos."],["Apertar e Destruir","No início do turno, aperta os personagens agarrados, causando 40 pontos de dano de Sangue."],["Bater as Asas","Afeta personagens em alcance longo com dano mental, empurrão e atordoamento; Fortitude DT 40 reduz o dano e evita os efeitos."],["Estrangulamento Final","Desloca-se até 15m e pode agarrar e asfixiar personagens adjacentes durante o movimento."],["Tempestade de Espinhos","Uma vez por cena, afeta personagens em alcance médio; ao usar, perde Disparo de Espinhos até o fim da cena."],["Enigma de Medo","É desconhecido. Quando resolvido, remove a resistência a dano e Tempestade de Espinhos."]],
  acoes:[["Garras","Corpo a corpo x2 · teste 5d20+40 · dano 4d10+30 Sangue"],["Tentáculos Espinhentos","Corpo a corpo x2 · teste 5d20+40 · dano 2d12+30 Sangue"],["Disparo de Espinhos","Distância x3 · alcance médio · teste 4d20+40 · dano 2d10+20 Sangue"]],
  fonte:"Livro de Regras v1.2, pp. 185–186",confirmada:true
 },
 4:{
  elementos:["Sangue"],atributos:{AGI:4,FOR:4,INT:2,PRE:3,VIG:4},defesa:40,pv:700,pvMachucado:350,deslocamento:"12m / 8q",
  pericias:[["Percepção","3d20+10"],["Iniciativa","4d20+15"],["Fortitude","4d20+25"],["Reflexos","4d20+25"],["Vontade","3d20+15"],["Atletismo","4d20+20"],["Enganação","3d20+15"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",20],["Impacto",20],["Perfuração",20],["Sangue",20]],vulnerabilidades:["Morte"],presenca:"DT 35 · 7d8 mental",
  habilidades:[["Carência","Seres envolvidos na gestação de outro ser recebem +2d20 em ataques contra o Carente, mas o Carente também recebe +2d20 em ataques contra eles."],["Regeneração de Sangue","Possui Cura Acelerada 20; a habilidade deixa de funcionar se ficar inconsciente ou sofrer dano de Energia."],["Forma Infantil","Pode voltar à forma de criança para atravessar espaços pequenos; não consegue abrir a primeira porta para entrar em um local."],["Rasteira de Tentáculo","Uma vez por rodada, quando fica adjacente a dois ou mais seres, pode atacar um deles; se acertar, derruba e empurra o alvo."],["Sugada Mortal","Um alvo atingido pelo Ferrão de Sangue fica debilitado e enjoado até o fim da cena; Fortitude DT 35 evita."],["Você é Minha Mamãe?","Abraça um ser adjacente, que fica paralisado; Reflexos DT 25 evita."]],
  acoes:[["Garras de Sangue","Corpo a corpo x2 · teste 4d20+35 · dano 2d8+20 Sangue"],["Ferrão de Sangue","Corpo a corpo · teste 4d20+35 · dano 2d12+20 Sangue"],["Tentáculo","Corpo a corpo · teste 4d20+35 · dano 2d8+20 Sangue"]],
  fonte:"Livro de Regras v1.2, pp. 187–188",confirmada:true
 },
 5:{
  elementos:["Sangue"],atributos:{AGI:2,FOR:3,INT:1,PRE:2,VIG:2},defesa:20,pv:105,pvMachucado:52,deslocamento:"12m / 8q",
  pericias:[["Percepção","2d20+10"],["Iniciativa","2d20"],["Fortitude","2d20+10"],["Reflexos","2d20+5"],["Vontade","2d20"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",10],["Impacto",10],["Perfuração",10],["Sangue",20]],vulnerabilidades:["Morte"],presenca:"DT 20 · 3d6 mental",
  habilidades:[["Consumir","Precisa consumir sete corpos para desbloquear todas as habilidades; consome um corpo adjacente com uma ação padrão."],["Arremessar (Flor Rosa)","Arremessa um personagem em alcance curto; causa dano de impacto e pode derrubá-lo. A flor murcha com fertilizante."],["Chuva de Ácido (Flor Vermelha)","Afeta personagens em alcance curto; Fortitude DT 15 reduz o dano à metade. A flor murcha com agrotóxico."],["Espinhos (Flor Amarela)","Dispara espinhos contra até três alvos em alcance médio; Reflexos DT 15 reduz o dano à metade. A flor murcha ao sofrer dano de fogo suficiente."],["Grito Devastador (Flor Roxa)","Pode deixar personagens em alcance curto confusos; Vontade DT 15 evita. A flor murcha ao entrar em contato com bulbo de bravo purpulis."],["Miasma Fétido (Flor Azul)","Afeta personagens em alcance curto com enjoo; Fortitude DT 15 reduz a duração. A flor murcha ao sofrer dano de eletricidade ou Energia."],["Prisão de Tentáculos (Flor Verde)","Pode agarrar um personagem em alcance curto com tentáculos; eles possuem 20 PV. A flor murcha ao ser molhada em água corrente."],["Visão Macabra (Flor Laranja)","Afeta personagens em alcance médio com dano mental; Vontade DT 15 reduz à metade. A flor murcha ao sofrer dano de corte suficiente."]],
  acoes:[["Tentáculo","Corpo a corpo x2 · teste 3d20+10 · dano 2d6+5 impacto"]],
  fonte:"Livro de Regras v1.2, pp. 189–191",confirmada:true
 },
 6:{
  elementos:["Sangue"],atributos:{AGI:2,FOR:4,INT:1,PRE:2,VIG:3},defesa:36,pv:360,pvMachucado:180,deslocamento:"12m / 8q",
  pericias:[["Percepção","2d20+10"],["Iniciativa","2d20+10"],["Fortitude","2d20+15"],["Reflexos","2d20+15"],["Vontade","2d20+10"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",10],["Impacto",10],["Perfuração",10],["Sangue",20]],vulnerabilidades:["Morte"],presenca:"DT 25 · 6d6 mental",
  habilidades:[["Acorrentar","Pode prender alvos à distância com suas correntes."],["Forma desencadeada","Um acerto crítico pode derrubar ou deslocar o alvo."],["Crescer","Seus golpes sucessivos aumentam sua força durante o turno."]],
  acoes:[],fonte:"Livro de Regras v1.2, p. 193",confirmada:true
 },
 7:{
  elementos:["Sangue"],atributos:{AGI:4,FOR:5,INT:0,PRE:3,VIG:5},defesa:46,pv:1150,pvMachucado:575,deslocamento:"18m / 12q",
  pericias:[["Percepção","3d20+20"],["Iniciativa","4d20+15"],["Fortitude","5d20+25"],["Reflexos","4d20+20"],["Vontade","3d20+15"],["Atletismo","5d20+25"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",20],["Impacto",20],["Perfuração",20],["Sangue",20]],vulnerabilidades:["Morte"],presenca:"DT 35 · 10d6 mental",
  habilidades:[["Devorar","Uma vez por cena, pode recuperar parte de sua vitalidade ao cumprir uma condição específica contra um alvo já derrotado."],["Derrubar e devorar","Combina uma manobra de derrubar com uma sequência de ataques."],["Ataque flexível","Pode alternar entre diferentes formas de ataque na mesma rodada."]],
  acoes:[],fonte:"Livro de Regras v1.2, p. 193–194"
 },
 8:{
  elementos:["Sangue"],atributos:{AGI:4,FOR:5,INT:1,PRE:3,VIG:5},defesa:44,pv:750,pvMachucado:375,deslocamento:"12m / 8q",
  pericias:[["Percepção","3d20+20"],["Iniciativa","4d20+15"],["Fortitude","5d20+20"],["Reflexos","4d20+15"],["Vontade","3d20+10"],["Atletismo","5d20+20"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",20],["Impacto",20],["Perfuração",20],["Sangue",20]],vulnerabilidades:["Morte"],presenca:"DT 35 · 8d6 mental",
  habilidades:[["Cravar chifres","Uma investida bem-sucedida pode prender o alvo e impor efeitos enquanto ele permanecer preso."]],
  acoes:[],fonte:"Livro de Regras v1.2, p. 194–197"
 },
 9:{
  elementos:["Sangue"],atributos:{AGI:4,FOR:3,INT:2,PRE:2,VIG:3},defesa:28,pv:240,pvMachucado:120,deslocamento:"9m / 6q (forma líquida: 36m / 24q)",
  pericias:[["Percepção","2d20+5"],["Iniciativa","4d20+10"],["Fortitude","3d20+10"],["Reflexos","4d20+10"],["Vontade","2d20+5"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",10],["Energia",10],["Impacto",10],["Perfuração",10],["Sangue",20]],vulnerabilidades:["Morte"],presenca:"DT 25 · 4d8 mental",
  habilidades:[["Forma líquida","Pode se deslocar por encanamentos e espaços estreitos."],["Sugar sangue","Pode recuperar vitalidade ao consumir um corpo elegível."],["Enigma de Medo","A investigação do sistema hidráulico do local revela como limitar sua movimentação e forçar sua manifestação física."]],
  acoes:[],fonte:"Livro de Regras v1.2, p. 198–199; errata v1.2"
 },
 10:{
  elementos:["Sangue"],atributos:{AGI:2,FOR:5,INT:1,PRE:1,VIG:4},defesa:35,pv:550,pvMachucado:275,deslocamento:"12m / 8q",
  pericias:[["Percepção","1d20+15"],["Iniciativa","2d20+10"],["Fortitude","4d20+15"],["Reflexos","2d20+10"],["Vontade","1d20+10"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",20],["Impacto",20],["Perfuração",20],["Sangue",20]],vulnerabilidades:["Morte"],presenca:"DT 30 · 7d6 mental",
  habilidades:[["Sede de Sangue","Seus ataques recebem efeito adicional contra personagens machucados ou sangrando."],["Estraçalhar","Um ataque bem-sucedido pode impor uma condição persistente ao alvo."]],
  acoes:[],fonte:"Livro de Regras v1.2, p. 200–201"
 },
 11:{
  elementos:["Sangue"],atributos:{AGI:2,FOR:2,INT:0,PRE:1,VIG:2},defesa:17,pv:45,pvMachucado:22,deslocamento:"9m / 6q",
  pericias:[["Percepção","1d20+10"],["Iniciativa","2d20+5"],["Fortitude","2d20+5"],["Reflexos","2d20+5"],["Vontade","1d20+5"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",5],["Impacto",5],["Perfuração",5],["Sangue",10]],vulnerabilidades:["Morte"],presenca:"DT 15 · 2d6 mental",
  habilidades:[["Percepção pelo movimento do ar","Detecta presenças próximas pela movimentação do ar, apesar de não enxergar."]],
  acoes:[],fonte:"Livro de Regras v1.2, p. 201–202"
 },
 12:{
  elementos:["Sangue"],atributos:{AGI:2,FOR:3,INT:0,PRE:2,VIG:3},defesa:23,pv:200,pvMachucado:100,deslocamento:"12m / 8q",
  pericias:[["Percepção","2d20+10"],["Iniciativa","2d20+15"],["Fortitude","3d20+10"],["Reflexos","2d20+5"],["Vontade","2d20+5"],["Furtividade","2d20+13"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",5],["Impacto",5],["Perfuração",5],["Sangue",10]],vulnerabilidades:["Morte"],presenca:"DT 20 · 4d6 mental",
  habilidades:[["Furtivo e letal","Recebe vantagem contra alvos desprevenidos."],["Instinto predatório","Move-se com discrição sem perder seu deslocamento normal."]],
  acoes:[],fonte:"Livro de Regras v1.2, p. 202–203"
 },
 13:{
  elementos:["Morte"],atributos:{AGI:6,FOR:6,INT:5,PRE:5,VIG:7},defesa:60,pv:2000,pvMachucado:1000,deslocamento:"15m / 10q",
  pericias:[["Percepção","5d20+30"],["Iniciativa","6d20+30"],["Fortitude","7d20+35"],["Reflexos","6d20+35"],["Vontade","5d20+35"]],
  sentidos:["Percepção às cegas"],imunidades:["Atordoamento","Condições de paralisia","Dano e efeitos de Morte"],resistencias:[["Corte",20],["Impacto",20],["Perfuração",20]],vulnerabilidades:["Energia"],presenca:"DT 45 · 10d8 mental",
  habilidades:[["Ciclo Infinito","Recupera 50 PV no início do turno. Ao chegar a 0 PV, transforma-se em Lodo e pode retornar por outro corpo; o Enigma de Medo impede esse retorno."],["Potência de Morte","Bônus de perícias: +35 em Força, Vigor e Presença; +25 nos demais atributos."],["Senhor do Tempo","Recebe um turno adicional na contagem de iniciativa a cada rodada."],["Controlar Relógio Interno","Encerra até duas condições que o afetem no início do turno."],["Controlar Mortos","Comanda criaturas de Morte próximas para se moverem e atacarem."]],
  acoes:[["Soco Espiral","Corpo a corpo x2 · teste 6d20+45 · dano 5d10+50 Morte"],["Espiral Destrutiva","Área de 12m em alcance longo · 10d10+50 Morte · Fortitude DT 45 reduz à metade"]],
  fonte:"Livro de Regras v1.3, pp. 230–231 (FlipHTML5)",confirmada:true
 },
 14:{
  elementos:["Morte"],atributos:{AGI:3,FOR:2,INT:1,PRE:1,VIG:2},defesa:23,pv:140,pvMachucado:70,deslocamento:"12m / 8q",
  pericias:[["Percepção","1d20+10"],["Iniciativa","3d20+10"],["Fortitude","2d20+5"],["Reflexos","3d20+10"],["Vontade","1d20+5"],["Furtividade","3d20+8"]],
  sentidos:["Percepção às cegas","Percepção tátil pela teia"],imunidades:["Dano, exceto fogo"],resistencias:[],vulnerabilidades:["Energia"],presenca:"DT 20 · 4d6 mental",
  habilidades:[["Percepção Tátil","Percebe tudo que toca sua teia e ignora penalidades de visão para seres em contato com ela."],["Estacar","Ao causar dano com a mordida, pode prender o alvo com Lodo."],["Desovar Aranhas","Quando fica machucada, espalha aranhas menores que criam efeitos progressivos."],["Disparar Teia","Cria uma área de teia que pode agarrar quem entrar nela."],["Enigma de Medo","O fogo afasta o Lodo e remove temporariamente sua imunidade a dano."]],
  acoes:[["Mordida","Corpo a corpo · teste 2d20+15 · dano 2d10+10 perfuração"]],
  fonte:"Livro de Regras v1.3, p. 209 (FlipHTML5)",confirmada:true
 },
 15:{
  elementos:["Morte"],atributos:{AGI:4,FOR:4,INT:3,PRE:3,VIG:3},defesa:38,pv:400,pvMachucado:200,deslocamento:"12m / 8q",
  pericias:[["Percepção","3d20+15"],["Iniciativa","4d20+15"],["Fortitude","3d20+15"],["Reflexos","4d20+15"],["Vontade","3d20+15"],["Atletismo","4d20+15"]],
  sentidos:["Percepção às cegas"],imunidades:["Dano balístico"],resistencias:[["Corte",10],["Impacto",10],["Perfuração",10],["Morte",20]],vulnerabilidades:["Energia"],presenca:"DT 30 · 6d6 mental",
  habilidades:[["Físico Paranormal","Pode saltar o dobro de seu deslocamento normal."],["Instinto Mortal","Quando está machucado, pode usar Hipnose mais facilmente e ampliar sua sequência de ataques."],["Comando","Impõe uma ordem simples a um alvo; Vontade DT 29 evita."],["Hipnose","Pode controlar mentalmente até três seres ao mesmo tempo; o alvo repete o teste de Vontade para se libertar."],["Reanimar Corpos","Uma vez por cena, anima corpos próximos usando a ficha do Esqueleto de Lodo."]],
  acoes:[["Garra da Morte","Corpo a corpo x2 · teste 4d20+25 · dano 4d10+20 Morte"],["Pancada Poderosa","Em um acerto crítico, empurra o alvo e pode causar dano de impacto na colisão"]],
  fonte:"Livro de Regras v1.3, p. 211 (FlipHTML5)",confirmada:true
 },
 16:{
  elementos:["Morte"],atributos:{AGI:5,FOR:5,INT:5,PRE:5,VIG:5},defesa:58,pv:999,pvMachucado:499,deslocamento:"15m / 10q",
  pericias:[["Percepção","5d20+20"],["Iniciativa","5d20+20"],["Fortitude","5d20+25"],["Reflexos","5d20+25"],["Vontade","5d20+25"]],
  sentidos:["Percepção às cegas"],imunidades:["Condições de paralisia","Efeitos e dano de Morte"],resistencias:[["Dano",50]],vulnerabilidades:["Energia"],presenca:"DT 45 · 9d8 mental",
  habilidades:[["Decepar","Seus acertos críticos podem reduzir drasticamente os PV do alvo e fortalecer seus ataques."],["Transporte pelo Pó","Move-se entre pontos dentro de sua área de cinzas."],["Contemplar a Espiral","Afeta seres que conseguem vê-lo com dano mental."],["Cinzas das Terras Desoladas","Cria uma área que causa dano de Morte e dificulta a permanência de outros seres."],["Enigma de Medo","Quando resolvido, remove sua resistência a dano e desfaz a área de Terras Desoladas."]],
  acoes:[["Foice da Morte","Corpo a corpo x2 · teste 5d20+40 · dano 5d10+20 Morte"],["Contemplar a Espiral","Alcance médio · 10d10+30 mental · Vontade DT 43 reduz à metade"]],
  fonte:"Livro de Regras v1.3, pp. 213–214 (FlipHTML5)",confirmada:true
 },
 17:{
  elementos:["Morte"],atributos:{AGI:3,FOR:3,INT:1,PRE:1,VIG:3},defesa:28,pv:140,pvMachucado:70,deslocamento:"9m / 6q",
  pericias:[["Percepção","1d20+10"],["Iniciativa","3d20+10"],["Fortitude","3d20+10"],["Reflexos","3d20+10"],["Vontade","1d20+5"],["Atletismo","3d20+10"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Corte",10],["Impacto",10],["Perfuração",10],["Morte",20]],vulnerabilidades:["Energia"],presenca:"DT 20 · 4d6 mental",
  habilidades:[["Imortalidade","Ao chegar a 0 PV, desfaz-se em Lodo e raízes e retorna após 1d2 rodadas. Fogo ou Energia podem impedir o retorno."],["Enigma de Medo","A origem da manifestação precisa ser destruída para remover sua regeneração."]],
  acoes:[],
  fonte:"Livro de Regras v1.3, p. 214 (FlipHTML5)",confirmada:true
 },
 18:{
  elementos:["Morte"],atributos:{AGI:4,FOR:3,INT:1,PRE:2,VIG:3},defesa:29,pv:290,pvMachucado:145,deslocamento:"12m / 8q",
  pericias:[["Percepção","2d20+10"],["Iniciativa","4d20+10"],["Fortitude","3d20+10"],["Reflexos","4d20+10"],["Vontade","2d20+5"]],
  sentidos:["Percepção às cegas"],imunidades:["Dano"],resistencias:[],vulnerabilidades:[],presenca:"DT 25 · 4d8 mental",
  habilidades:[["Multiplicação Melódica","Enquanto escuta a melodia que o originou, cria cópias que agem junto dele."],["Enigma de Medo","A melodia precisa tocar por quatro rodadas para remover sua imunidade a dano."],["Vomitar Lodo","As cópias podem lançar Lodo contra alvos próximos, causando dano de Morte e lentidão."]],
  acoes:[["Mordida","Corpo a corpo x2 · teste 3d20+20 · dano 3d6+10 perfuração"],["Cabeça Arremessada","Distância x2 · alcance curto · teste 4d20+15 · dano 1d10+10 impacto"]],
  fonte:"Livro de Regras v1.3, p. 216 (FlipHTML5)",confirmada:true
 },
 19:{
  elementos:["Morte"],atributos:{AGI:2,FOR:2,INT:0,PRE:1,VIG:1},defesa:14,pv:40,pvMachucado:20,deslocamento:"6m / 4q",
  pericias:[["Percepção","0"],["Iniciativa","2d20"],["Fortitude","0"],["Reflexos","2d20+5"],["Vontade","0"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Corte",5],["Impacto",5],["Perfuração",5],["Morte",10]],vulnerabilidades:["Energia"],presenca:"DT 14 · 2d4 mental",
  habilidades:[["Imortalidade","Ao chegar a 0 PV, desfaz-se em Lodo e ossos e retorna após 1d3 rodadas. Fogo ou Energia podem impedir o retorno."],["Espiral de Lodo","Transforma-se em uma espiral que percorre uma linha e afeta quem estiver no caminho."]],
  acoes:[["Garras","Corpo a corpo x2 · teste 2d20+5 · dano 2d6+2 corte"],["Espiral de Lodo","Linha de até 9m · 2d10 Morte · Reflexos DT 14 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 218 (FlipHTML5)",confirmada:true
 },
 20:{
  elementos:["Morte"],atributos:{AGI:3,FOR:5,INT:1,PRE:5,VIG:2},defesa:40,pv:700,pvMachucado:350,deslocamento:"6m / 4q",
  pericias:[["Percepção","5d20+15"],["Iniciativa","3d20+15"],["Fortitude","2d20+10"],["Reflexos","3d20+15"],["Vontade","5d20+20"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Corte",20],["Impacto",20],["Perfuração",20],["Morte",20]],vulnerabilidades:["Energia"],presenca:"DT 35 · 8d6 mental",
  habilidades:[["Momento Passivo","Ignora efeitos que dependam de tocar o chão e não pode ter o deslocamento reduzido."],["Reflexos Guiados por Corda","Pode reagir quando um ser se aproxima."],["Enigma de Medo","A ficha não registra um Enigma de Medo específico."]],
  acoes:[["Foice Óssea","Corpo a corpo x2 · teste 5d20+30 · dano 10d8+10 Morte"]],
  fonte:"Livro de Regras v1.3, p. 219 (FlipHTML5)",confirmada:true
 },
 21:{
  elementos:["Morte"],atributos:{AGI:5,FOR:4,INT:2,PRE:3,VIG:4},defesa:35,pv:400,pvMachucado:200,deslocamento:"9m / 6q",
  pericias:[["Percepção","3d20+10"],["Iniciativa","5d20+15"],["Fortitude","4d20+15"],["Reflexos","5d20+15"],["Vontade","3d20+10"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Corte",10],["Impacto",10],["Perfuração",10],["Morte",20]],vulnerabilidades:["Energia","Fogo"],presenca:"DT 30 · 6d8 mental",
  habilidades:[["Faixas da Permanência","Ao chegar a 0 PV, ainda pode agir até o fim do próximo turno."],["Agarrada Mumificadora","Ao agarrar um alvo, causa dano de Morte e recupera PV."],["Amalgamar","Pode se unir a um ser morto ou criatura de Morte e recuperar PV."],["Enigma de Medo","Não há enigma específico indicado na ficha."]],
  acoes:[["Garra Enfaixada","Corpo a corpo x2 · teste 4d20+30 · dano 4d8+30 corte"],["Vomitar Lodo","Distância x2 · alcance curto · teste 5d20+25 · dano 3d6+30 Morte e 3d8 mental"]],
  fonte:"Livro de Regras v1.3, p. 221 (FlipHTML5)",confirmada:true
 },
 22:{
  elementos:["Morte"],atributos:{AGI:5,FOR:5,INT:3,PRE:4,VIG:5},defesa:50,pv:800,pvMachucado:400,deslocamento:"24m / 18q",
  pericias:[["Percepção","6d20+25"],["Iniciativa","5d20+25"],["Fortitude","5d20+25"],["Reflexos","5d20+25"],["Vontade","4d20+15"],["Furtividade","5d20+23"],["Sobrevivência","5d20+20"]],
  sentidos:["Faro"],imunidades:[],resistencias:[["Corte",20],["Impacto",20],["Perfuração",20],["Morte",20]],vulnerabilidades:["Energia"],presenca:"DT 35 · 8d6 mental",
  habilidades:[["Caçador Veloz","Move-se em seu deslocamento normal sem penalidade em Furtividade."],["Regeneração Acelerada","Recupera 50 PV no início do turno; perde a habilidade ao resolver o Enigma de Medo."],["Senso de Direção Perfeito","Nunca se perde e recebe bônus em Percepção e Sobrevivência."],["Reverter","Seus golpes podem deixar o alvo enjoado."],["Rastrear e Abater","Causa dano adicional contra seres desprevenidos."]],
  acoes:[["Garra Invertida","Corpo a corpo x2 · teste 5d20+35 · dano 4d10+40 Morte"],["Mordida Invertida","Corpo a corpo · teste 5d20+35 · dano 4d12+40 Morte"]],
  fonte:"Livro de Regras v1.3, p. 224 (FlipHTML5)",confirmada:true
 },
 23:{
  elementos:["Morte"],atributos:{AGI:5,FOR:5,INT:4,PRE:5,VIG:4},defesa:53,pv:990,pvMachucado:445,deslocamento:"12m / 8q",
  pericias:[["Percepção","5d20+20"],["Iniciativa","5d20+25"],["Fortitude","4d20+20"],["Reflexos","5d20+30"],["Vontade","5d20+25"]],
  sentidos:["Percepção às cegas"],imunidades:["Condições de paralisia","Dano e efeitos de Morte"],resistencias:[["Corte",20],["Impacto",20],["Perfuração",20]],vulnerabilidades:["Energia"],presenca:"DT 40 · 8d8 mental",
  habilidades:[["Toque Acelerador","Seus golpes aceleram o envelhecimento do alvo."],["Correntes de Lodo","Espalha Lodo em uma área ampla; pode infectar alvos e transformar criaturas derrotadas em Enraizados."]],
  acoes:[["Dedos Alongados","Corpo a corpo x4 · teste 5d20+40 · dano 4d10 Morte"],["Correntes de Lodo","Área em alcance médio · 20d6 Morte · Fortitude DT 40 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 226 (FlipHTML5)",confirmada:true
 },
 24:{
  elementos:["Morte"],atributos:{AGI:4,FOR:2,INT:0,PRE:1,VIG:1},defesa:20,pv:65,pvMachucado:32,deslocamento:"12m / 8q",
  pericias:[["Percepção","0"],["Iniciativa","4d20+5"],["Fortitude","0"],["Reflexos","4d20+10"],["Vontade","0"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Corte",5],["Impacto",5],["Perfuração",5],["Morte",10]],vulnerabilidades:["Energia"],presenca:"DT 15 · 3d6 mental",
  habilidades:[["Sucção","Ao acertar a mordida, prende o alvo e tenta retirar seu ar; dano recebido pode fazê-lo soltar."],["Enigma de Medo","Não há enigma específico indicado na ficha."]],
  acoes:[["Mordida","Corpo a corpo · teste 4d20+10 · dano 2d8+2 perfuração"]],
  fonte:"Livro de Regras v1.3, p. 227 (FlipHTML5)",confirmada:true
 },
 25:{
  elementos:["Conhecimento"],atributos:{AGI:4,FOR:4,INT:6,PRE:6,VIG:5},defesa:55,pv:1200,pvMachucado:600,deslocamento:"Voo 12m / 8q",
  pericias:[["Percepção","4d20+25"],["Iniciativa","6d20+35"],["Fortitude","5d20+35"],["Reflexos","4d20+25"],["Vontade","6d20+35"],["Ciências","6d20+35"],["Ocultismo","6d20+35"],["Religião","6d20+35"]],
  sentidos:["Percepção às cegas"],imunidades:["Condições","Dano"],resistencias:[],vulnerabilidades:["Sangue"],presenca:"DT 45 · 10d8 mental",
  habilidades:[["Destronar o Anfitrião","É a única manifestação capaz de resolver o Enigma de Medo do Anfitrião."],["Potência do Conhecimento","Bônus de perícias: +35 em Intelecto, Presença e Vigor; +25 nos demais atributos."],["Conjuração Verdadeira","Conjura um ritual de Conhecimento de qualquer círculo, com custo e execução limitados."],["Onipresença","Desloca-se para qualquer local com sombra e acompanha os acontecimentos da Realidade."],["Reescrever Realidade","Altera objetos e afeta seres com dano de Conhecimento, dano mental e condições."]],
  acoes:[["Conjuração Verdadeira","Um ritual de Conhecimento por turno · DT 45"],["Reescrever Realidade","Alcance médio · 10d6 Conhecimento + 10d6 mental · Vontade DT 45 reduz à metade e evita condição"]],
  fonte:"Livro de Regras v1.3, p. 254 (FlipHTML5)",confirmada:true
 },
 26:{
  elementos:["Conhecimento"],atributos:{AGI:4,FOR:5,INT:5,PRE:5,VIG:5},defesa:57,pv:1111,pvMachucado:555,deslocamento:"Voo 24m / 16q",
  pericias:[["Percepção","5d20+25"],["Iniciativa","4d20+25"],["Fortitude","5d20+25"],["Reflexos","4d20+25"],["Vontade","5d20+30"]],
  sentidos:["Percepção às cegas"],imunidades:["Condições de paralisia","Dano e efeitos de Conhecimento"],resistencias:[["Dano",50]],vulnerabilidades:["Sangue"],presenca:"DT 40 · 10d6 mental",
  habilidades:[["Julgamento","Dano de Conhecimento também afeta a Sanidade; a mente de quem chega a 0 pode colapsar."],["Faixas Detentoras","Pode prender e fascinar um alvo."],["Chamas Reveladoras","Expande um círculo de chamas douradas que marca os alvos."],["Raio Dourado","Projeta um raio em linha reta."],["Enigma de Medo","Quando resolvido, perde resistência, voo e Julgamento."]],
  acoes:[["Chamas Reveladoras","Alcance médio · 10d8 Conhecimento · Vontade DT 43 reduz à metade"],["Raio Dourado","Linha de 3m em alcance longo · 15d8+50 Conhecimento · Reflexos DT 43 reduz à metade"]],
  fonte:"Livro de Regras v1.3, pp. 234–235 (FlipHTML5)",confirmada:true
 },
 27:{
  elementos:["Conhecimento"],atributos:{AGI:5,FOR:4,INT:3,PRE:5,VIG:4},defesa:41,pv:750,pvMachucado:375,deslocamento:"15m / 10q",
  pericias:[["Percepção","5d20+20"],["Iniciativa","5d20+20"],["Fortitude","4d20+15"],["Reflexos","5d20+25"],["Vontade","5d20+20"],["Atletismo","4d20+15"],["Furtividade","5d20+18"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",20],["Corte",20],["Impacto",20],["Conhecimento",20]],vulnerabilidades:["Sangue"],presenca:"DT 35 · 7d8 mental",
  habilidades:[["Tamanho Adaptável","Consegue reduzir o próprio tamanho para se esconder em espaços pequenos."],["Tormento Infantil","Canções infantis podem distraí-lo; choro de criança atrai sua atenção."],["Destruir Mente","Seus golpes contra alvos perturbados também afetam a mente."],["Atormentar","Sussurros causam dano mental; o efeito aumenta se estiver escondido."],["Saltar e Assustar","Surge de um esconderijo e causa forte impacto mental."]],
  acoes:[["Atormentar","Alcance curto · 3d8 mental (ou 6d8 se estiver escondido) · Vontade DT 30 reduz à metade"],["Saltar e Assustar","Alcance curto · 10d8 mental · Vontade DT 35 reduz à metade"]],
  fonte:"Livro de Regras v1.3, pp. 236–237 (FlipHTML5)",confirmada:true
 },
 28:{
  elementos:["Conhecimento"],atributos:{AGI:4,FOR:2,INT:3,PRE:3,VIG:2},defesa:34,pv:500,pvMachucado:250,deslocamento:"12m / 8q",
  pericias:[["Percepção","3d20+15"],["Iniciativa","4d20+15"],["Fortitude","2d20+10"],["Reflexos","4d20+15"],["Vontade","3d20+15"],["Furtividade","4d20+20"]],
  sentidos:["Percepção às cegas"],imunidades:["Dano"],resistencias:[],vulnerabilidades:["Sangue"],presenca:"DT 30 · 7d6 mental",
  habilidades:[["Correr pelas Frestas","Teletransporta-se por aberturas pequenas até alcance longo."],["Espreitar","Afeta mentalmente um alvo adormecido; pode criar uma cópia observada."],["Cópia Observada","Manifesta uma cópia de uma vítima afetada."],["Enigma de Medo","Se for encurralado no esconderijo, perde sua imunidade a dano."],["Sempre à Espreita","Escolhe uma vítima para perseguir e perturbar."]],
  acoes:[["Espreitar","Uma vez por cena, afeta um alvo adormecido com 10d6 mental · Vontade DT 30 reduz à metade"],["Cópia Observada","Cria uma cópia temporária de uma vítima afetada"]],
  fonte:"Livro de Regras v1.3, pp. 238–239 (FlipHTML5)",confirmada:true
 },
 29:{
  elementos:["Conhecimento"],atributos:{AGI:3,FOR:5,INT:5,PRE:5,VIG:3},defesa:50,pv:750,pvMachucado:375,deslocamento:"Voo 15m / 10q",
  pericias:[["Percepção","5d20+25"],["Iniciativa","3d20+20"],["Fortitude","3d20+15"],["Reflexos","3d20+20"],["Vontade","5d20+25"],["Ciência","5d20+20"],["Ocultismo","5d20+20"],["Furtividade","3d20+20"]],
  sentidos:["Percepção às cegas"],imunidades:["Dano"],resistencias:[],vulnerabilidades:["Sangue"],presenca:"DT 40 · 10d6 mental",
  habilidades:[["Comandar","Pode impor ordens mentais a alvos com Intelecto inferior."],["Apagar Memória","Altera ou apaga lembranças de uma vítima."],["Oblívio","Faz o alvo esquecer temporariamente sua presença."],["Incubar","Pode implantar uma manifestação no hospedeiro."],["Enigma de Medo","Investigar os sinais e decifrar suas intenções remove parte de sua imunidade."]],
  acoes:[["Toque Sutil","Corpo a corpo x3 · teste 5d20+35 · dano 4d8+10 Conhecimento"],["Rajada Psíquica","Distância x2 · alcance extremo · teste 5d20+35 · dano 4d10+20 Conhecimento"]],
  fonte:"Livro de Regras v1.3, pp. 240–241 (FlipHTML5)",confirmada:true
 },
 30:{
  elementos:["Conhecimento"],atributos:{AGI:1,FOR:1,INT:4,PRE:2,VIG:2},defesa:13,pv:36,pvMachucado:18,deslocamento:"9m / 6q",
  pericias:[["Percepção","0d20+5"],["Iniciativa","2d20+5"],["Fortitude","2d20"],["Reflexos","0"],["Vontade","2d20+10"],["Ciências","4d20+10"],["Ocultismo","4d20+10"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",5],["Corte",5],["Impacto",5],["Conhecimento",10]],vulnerabilidades:["Sangue"],presenca:"DT 14 · 1d6 mental",
  habilidades:[["Brilho Enlouquecedor","Marcas douradas causam dano mental a quem consegue vê-las."],["Fortalecimento Paranormal","Após afetar mentalmente um alvo, fortalece seus atributos físicos e seus golpes."],["Existência Frágil","Busca permanecer observado e reconhecido."]],
  acoes:[["Brilho Enlouquecedor","Alcance médio · 1d6 mental · Vontade DT 14 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 242 (FlipHTML5)",confirmada:true
 },
 31:{
  elementos:["Conhecimento"],atributos:{AGI:2,FOR:2,INT:4,PRE:2,VIG:2},defesa:22,pv:180,pvMachucado:90,deslocamento:"9m / 6q",
  pericias:[["Percepção","2d20+10"],["Iniciativa","2d20+10"],["Fortitude","2d20+5"],["Reflexos","2d20"],["Vontade","2d20+10"],["Ciências","4d20+10"],["Ocultismo","4d20+10"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",10],["Corte",10],["Impacto",10],["Conhecimento",20]],vulnerabilidades:["Sangue"],presenca:"DT 20 · 4d6 mental",
  habilidades:[["Aura Manifestada","Faces douradas flutuam ao redor e impõem penalidades a seres próximos."],["Expandir Aura","Amplia a aura e causa dano mental em quem estiver perto."],["Memória Persistente","Busca ser lembrado e reconhecido."]],
  acoes:[["Expandir Aura","Alcance curto · 6d6 mental · Vontade DT 20 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 243 (FlipHTML5)",confirmada:true
 },
 32:{
  elementos:["Conhecimento"],atributos:{AGI:1,FOR:5,INT:1,PRE:5,VIG:3},defesa:37,pv:390,pvMachucado:195,deslocamento:"Voo 0m / 0q",
  pericias:[["Percepção","0"],["Iniciativa","5d20+15"],["Fortitude","3d20+15"],["Reflexos","0"],["Vontade","5d20+20"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",20],["Corte",20],["Impacto",20],["Conhecimento",20]],vulnerabilidades:["Sangue"],presenca:"DT 35 · 8d6 mental",
  habilidades:[["Sempre Presente","Escolhe um alvo no começo da cena; apenas esse alvo consegue vê-lo."],["Retaliação","Quando é atacado ou recebe uma habilidade, teletransporta-se até o atacante e reage."],["Permanecer Próximo","Teletransporta-se uma vez por rodada para um ponto no campo de visão do alvo."],["Aterrorizar","Causa dano mental ao alvo quando permanece próximo."]],
  acoes:[["Retaliação","Reação · teste 5d20+30 · dano 4d10+20 impacto não letal"],["Aterrorizar","Se estiver adjacente ao alvo, causa 4d10+10 mental"]],
  fonte:"Livro de Regras v1.3, p. 244 (FlipHTML5)",confirmada:true
 },
 33:{
  elementos:["Conhecimento"],atributos:{AGI:2,FOR:0,INT:4,PRE:4,VIG:1},defesa:15,pv:90,pvMachucado:45,deslocamento:"6m / 4q",
  pericias:[["Percepção","4d20"],["Iniciativa","2d20"],["Fortitude","0d20+10"],["Reflexos","2d20+10"],["Vontade","4d20+10"],["Furtividade","2d20+15"]],
  sentidos:["Percepção às cegas"],imunidades:["Dano, exceto dano causado pelo hospedeiro"],resistencias:[],vulnerabilidades:[],presenca:"DT 20 · 2d6 mental",
  habilidades:[["Devorar Culpa","Alimenta-se da culpa e dos traumas de um hospedeiro; pode criar um sonho compartilhado."],["Fixar","Aproxima-se de alguém dormindo para se prender ao hospedeiro."],["Ilusão","Constrói uma situação mental baseada em lembranças e sentimentos do alvo."],["Enigma de Medo","Cada manifestação pode exigir uma forma própria de resolver a ilusão."]],
  acoes:[["Pancada","Corpo a corpo · teste 0d20 · dano 1d4 impacto"]],
  fonte:"Livro de Regras v1.3, p. 245 (FlipHTML5)",confirmada:true
 },
 34:{
  elementos:["Conhecimento"],atributos:{AGI:4,FOR:3,INT:3,PRE:3,VIG:3},defesa:41,pv:330,pvMachucado:165,deslocamento:"12m / 8q",
  pericias:[["Percepção","3d20+15"],["Iniciativa","4d20+15"],["Fortitude","3d20+15"],["Reflexos","4d20+15"],["Vontade","3d20+10"],["Furtividade","4d20+15"],["Ocultismo","3d20+15"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",10],["Corte",10],["Impacto",10],["Conhecimento",20]],vulnerabilidades:["Sangue"],presenca:"DT 25 · 6d6 mental",
  habilidades:[["Vulnerabilidade à Luz","Luz forte reduz sua Defesa e remove algumas habilidades de sombra."],["Desespero","O toque provoca desespero e efeitos mentais."],["Tentáculos das Sombras","Manipula sombras para alcançar alvos."],["Camuflagem","Esconde-se em áreas escuras e perde vantagem em ambientes muito iluminados."]],
  acoes:[["Toque da Dor","Corpo a corpo x3 · teste 4d20+20 · dano 4d8+5 Conhecimento"]],
  fonte:"Livro de Regras v1.3, pp. 247–248 (FlipHTML5)",confirmada:true
 },
 35:{
  elementos:["Conhecimento"],atributos:{AGI:4,FOR:4,INT:5,PRE:5,VIG:4},defesa:55,pv:500,pvMachucado:250,deslocamento:"12m / 8q",
  pericias:[["Percepção","5d20+25"],["Iniciativa","4d20+20"],["Fortitude","4d20+20"],["Reflexos","4d20+20"],["Vontade","5d20+25"]],
  sentidos:["Percepção às cegas"],imunidades:["Condições de paralisia","Efeitos e dano de Conhecimento","Manobras de combate"],resistencias:[["Dano",30]],vulnerabilidades:["Sangue"],presenca:"DT 40 · 8d8 mental",
  habilidades:[["Aura Tangível","O contato com a silhueta causa dano de Conhecimento."],["Conhecimento Verdadeiro","Possui bônus elevados em testes baseados em Intelecto e Presença."],["Reescrever a Realidade","Altera objetos próximos e modifica o ambiente com sigilos."]],
  acoes:[["Reescrever a Realidade","Pode transformar objetos próximos sem alterar seu tamanho"]],
  fonte:"Livro de Regras v1.3, p. 250 (FlipHTML5)",confirmada:true
 },
 36:{
  elementos:["Conhecimento"],atributos:{AGI:4,FOR:2,INT:2,PRE:2,VIG:1},defesa:19,pv:60,pvMachucado:30,deslocamento:"12m / 8q",
  pericias:[["Percepção","2d20+5"],["Iniciativa","4d20+5"],["Fortitude","0"],["Reflexos","4d20+5"],["Vontade","2d20+5"],["Furtividade","4d20+10"]],
  sentidos:["Percepção às cegas"],imunidades:[],resistencias:[["Balístico",5],["Corte",5],["Perfuração",5],["Conhecimento",10]],vulnerabilidades:["Sangue"],presenca:"DT 15 · 3d6 mental",
  habilidades:[["Aura Tangível","Seus ataques contra alvos sob condição de medo causam dano adicional."],["Plantar Paranoia","Implanta medo e paranoia em seres próximos."],["Manifestação pelo Susto","Surge do medo e da imaginação de quem observa."]],
  acoes:[["Toque Macabro","Corpo a corpo x2 · teste 4d20+10 · dano 2d6 Conhecimento"],["Plantar Paranoia","Alcance médio · Vontade DT 15 evita condições de medo"]],
  fonte:"Livro de Regras v1.3, p. 252 (FlipHTML5)",confirmada:true
 },
 37:{
  elementos:["Energia"],atributos:{AGI:7,FOR:5,INT:6,PRE:6,VIG:5},defesa:59,pv:1413,pvMachucado:706,deslocamento:"12m / 8q",
  pericias:[["Percepção","6d20+25"],["Iniciativa","7d20+35"],["Fortitude","5d20+25"],["Reflexos","7d20+35"],["Vontade","6d20+25"]],
  sentidos:["Visão no escuro"],imunidades:["Condições de paralisia","Dano e efeitos de Energia"],resistencias:[],vulnerabilidades:["Conhecimento"],presenca:"DT 45 · 10d8 mental",
  habilidades:[["Transformar a Morte","É a manifestação capaz de enfrentar a presença temporal do Deus da Morte e resolver seu enigma."],["Potência de Energia","Bônus de perícias: +35 em Agilidade e Intelecto; +25 nos demais atributos."],["Ato 1 — Cinco Facetas","Divide-se em cinco facetas, cada uma com 250 PV e resistência a dano 20."],["Ato 2","Reúne as facetas, recupera seus PV e pode realizar três ações padrão diferentes por rodada."],["Trilha Sonora","No Ato 2, a música afeta mentalmente seres em alcance longo."],["Roleta Maluca","No Ato 2, aplica efeitos aleatórios em seres próximos."],["Enigma de Medo","A proteção do Equilíbrio remove sua imunidade a dano."]],
  acoes:[["Teatro","Teste de Artes DT 35 ou Vontade DT 45 para evitar 10d6 mental"],["Queimar","Cone em alcance médio · 10d6+20 Energia · Reflexos DT 45 reduz à metade"],["Trilha Sonora","No Ato 2, 2d10 mental no início de cada turno em alcance longo"],["Roleta Maluca","Aplica um efeito aleatório no começo do turno"]],
  fonte:"Livro de Regras v1.3, pp. 278–279 (FlipHTML5)",confirmada:true
 },
 38:{
  elementos:["Energia"],atributos:{AGI:3,FOR:2,INT:0,PRE:0,VIG:1},defesa:21,pv:30,pvMachucado:15,deslocamento:"9m / 6q",
  pericias:[["Percepção","-2d20"],["Iniciativa","3d20+5"],["Fortitude","0"],["Reflexos","3d20+10"],["Vontade","-2d20"]],
  sentidos:["Visão no escuro"],imunidades:[],resistencias:[["Energia",5]],vulnerabilidades:["Conhecimento"],presenca:"DT 14 · 2d6 mental",
  habilidades:[["Comportamento Errático","No início do turno, escolhe aleatoriamente um comportamento: investida, luz prismática, explosão de Energia ou ataque imprevisível."],["Luz Prismática","Afeta um alvo à distância com Energia e pode atordoá-lo."],["Explosão de Energia","Libera Energia em uma área curta."]],
  acoes:[["Luz Prismática","Alcance médio · 2d8 Energia · Fortitude DT 14 reduz à metade e evita atordoamento"],["Explosão de Energia","Alcance curto · 2d6 Energia · Reflexos DT 14 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 257 (FlipHTML5)",confirmada:true
 },
 39:{
  elementos:["Energia"],atributos:{AGI:4,FOR:3,INT:2,PRE:2,VIG:3},defesa:28,pv:120,pvMachucado:60,deslocamento:"12m / 8q",
  pericias:[["Percepção","2d20+5"],["Iniciativa","4d20+10"],["Fortitude","3d20+10"],["Reflexos","4d20+10"],["Vontade","2d20+5"]],
  sentidos:["Visão no escuro"],imunidades:[],resistencias:[["Balístico",10],["Corte",10],["Perfuração",10],["Energia",20]],vulnerabilidades:["Conhecimento"],presenca:"DT 21 · 4d6 mental",
  habilidades:[["Aceleração","Quem sofre dano de seu toque pode receber dano adicional ao realizar ações no turno seguinte."],["Autodestruição","Concentra Energia e libera uma explosão em alcance curto, encerrando sua manifestação."]],
  acoes:[["Pancada Energética","Corpo a corpo x2 · teste 4d20+15 · dano 4d12 impacto"],["Autodestruição","Alcance curto · 8d12 Energia · Reflexos DT 25 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 258 (FlipHTML5)",confirmada:true
 },
 40:{
  elementos:["Energia"],atributos:{AGI:null,FOR:null,INT:5,PRE:5,VIG:null},defesa:null,pv:1000,pvMachucado:500,deslocamento:"0m / 0q",
  pericias:[["Percepção","—"],["Iniciativa","—"],["Fortitude","5d20+15"],["Reflexos","5d20+15"],["Vontade","5d20+15"]],
  sentidos:["Visão no escuro"],imunidades:["Dano","Todas as condições"],resistencias:[],vulnerabilidades:["Conhecimento"],presenca:"DT 45 · 9d8 mental",
  habilidades:[["Imaterial","Não realiza testes nem age como uma criatura comum; sua existência é uma impossibilidade."],["Existência Impossível","Manifesta-se dentro de objetos que possam ser abertos e persegue quem a libertou."],["Romper Consciência","Afeta mentalmente um ser visível."],["Manipular Ondas da Existência","Interage com dispositivos próximos e pode sobrecarregá-los."],["Manifestar o Impossível","Invoca outras criaturas de Energia."],["Enigma de Medo","Ao ser resolvido, perde temporariamente imunidade e assume outra forma."]],
  acoes:[["Romper Consciência","10d6 mental · Vontade DT 41 reduz à metade"],["Manipular Ondas da Existência","Pode operar ou sobrecarregar até seis objetos tecnológicos próximos"],["Manifestar o Impossível","Invoca criaturas de Energia com VD total até 240"]],
  fonte:"Livro de Regras v1.3, p. 261 (FlipHTML5)",confirmada:true
 },
 41:{
  elementos:["Energia"],atributos:{AGI:5,FOR:3,INT:1,PRE:4,VIG:3},defesa:41,pv:600,pvMachucado:300,deslocamento:"18m / 12q",
  pericias:[["Percepção","4d20+10"],["Iniciativa","5d20+15"],["Fortitude","3d20+10"],["Reflexos","5d20+20"],["Vontade","4d20+15"]],
  sentidos:["Visão no escuro"],imunidades:[],resistencias:[["Balístico",10],["Corte",10],["Perfuração",10],["Energia",20]],vulnerabilidades:["Conhecimento"],presenca:"DT 30 · 6d8 mental",
  habilidades:[["Comportamento Errático","Executa três comportamentos aleatórios por turno."],["Salto de Energia","Pode avançar rapidamente até um alvo próximo."],["Explosão Corporal","Libera Energia em área e perde parte de seus PV."],["Descarga de Energia","Pode afetar um alvo adjacente com uma grande descarga."]],
  acoes:[["Explosão Corporal","Dano de Energia em área variável conforme a distância"],["Descarga de Energia","Alvo adjacente · 10d12+20 Energia · Fortitude DT 30 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 262 (FlipHTML5)",confirmada:true
 },
 42:{
  elementos:["Energia"],atributos:{AGI:3,FOR:3,INT:2,PRE:2,VIG:3},defesa:25,pv:160,pvMachucado:80,deslocamento:"9m / 6q",
  pericias:[["Percepção","2d20+5"],["Iniciativa","3d20+10"],["Fortitude","3d20+10"],["Reflexos","3d20+5"],["Vontade","2d20"]],
  sentidos:["Visão no escuro"],imunidades:["Condições de paralisia"],resistencias:[["Balístico",10],["Corte",10],["Perfuração",10],["Energia",20]],vulnerabilidades:["Conhecimento"],presenca:"DT 15 · 2d6 mental",
  habilidades:[["Estados de Combate","Alterna entre quatro estados com funções diferentes."],["Regeneração Energética","Recupera 20 PV no início do turno enquanto mantiver estados disponíveis."],["Criar Barreira","Aumenta sua Defesa temporariamente."],["Reiniciar","Encerra uma condição que o afete."],["Desorientar","Seus pulsos energéticos podem deixar o alvo alquebrado ou atordoado."],["Enigma de Medo","Cada estado possui uma fraqueza própria; resolver todas desativa a criatura."]],
  acoes:[["Criar Barreira","Aumenta a Defesa em 5 até o início do próximo turno"],["Reiniciar","Encerra uma condição que esteja afetando o ciborgue"]],
  fonte:"Livro de Regras v1.3, p. 264 (FlipHTML5)",confirmada:true
 },
 44:{
  elementos:["Energia"],atributos:{AGI:3,FOR:5,INT:1,PRE:1,VIG:5},defesa:25,pv:600,pvMachucado:300,deslocamento:"9m / 6q",
  pericias:[["Percepção","0d20+10"],["Iniciativa","3d20+15"],["Fortitude","5d20+20"],["Reflexos","3d20+15"],["Vontade","0d20+15"]],
  sentidos:["Visão no escuro"],imunidades:[],resistencias:[["Balístico",20],["Corte",20],["Perfuração",20],["Energia",20]],vulnerabilidades:["Conhecimento"],presenca:"DT 35 · 8d6 mental",
  habilidades:[["Horda","Recebe metade do dano de efeitos que atingem apenas um ser e sofre o dobro de efeitos de área."],["Infecção","Seus golpes podem transmitir a manifestação viral."],["Consumação Insidiosa","Ao reduzir um alvo a 0 PV, recupera 50 PV."],["Atropelar","Percorre o dobro do deslocamento e afeta os seres no caminho."]],
  acoes:[["Pancadas Infectadas","Corpo a corpo x3 · teste 5d20+30 · dano 4d12+20 Energia"],["Atropelar","Percorre até o dobro do deslocamento e faz um ataque contra cada ser no caminho"]],
  fonte:"Livro de Regras v1.3, pp. 267–268 (FlipHTML5)",confirmada:true
 },
 45:{
  elementos:["Energia"],atributos:{AGI:4,FOR:1,INT:0,PRE:0,VIG:0},defesa:19,pv:60,pvMachucado:30,deslocamento:"9m / 6q",
  pericias:[["Percepção","-2d20"],["Iniciativa","4d20+10"],["Fortitude","-2d20"],["Reflexos","4d20+10"],["Vontade","-2d20"]],
  sentidos:["Visão no escuro"],imunidades:[],resistencias:[["Balístico",5],["Corte",5],["Perfuração",5],["Energia",10]],vulnerabilidades:["Conhecimento"],presenca:"DT 15 · 2d8 mental",
  habilidades:[["Implantar Confusão","Depois de acertar um alvo, tenta prendê-lo em experiências traumáticas e causa dano mental."],["Forma Plasmática","Seu corpo instável é formado por Energia paranormal."]],
  acoes:[["Toque Plasmático","Corpo a corpo x2 · teste 4d20+10 · dano 2d12 Energia"],["Implantar Confusão","Causa 2d8 mental e vulnerabilidade a Energia até o fim da cena"]],
  fonte:"Livro de Regras v1.3, p. 268 (FlipHTML5)",confirmada:true
 },
 46:{
  elementos:["Energia"],atributos:{AGI:3,FOR:2,INT:3,PRE:3,VIG:2},defesa:34,pv:220,pvMachucado:110,deslocamento:"Voo 18m / 12q",
  pericias:[["Percepção","3d20+10"],["Iniciativa","3d20+10"],["Fortitude","2d20+5"],["Reflexos","3d20+10"],["Vontade","3d20+15"]],
  sentidos:["Visão no escuro"],imunidades:["Dano balístico","Dano de corte","Dano de perfuração"],resistencias:[["Impacto",10],["Energia",10]],vulnerabilidades:["Conhecimento"],presenca:"DT 25 · 4d8 mental",
  habilidades:[["Aura Desesperada","Seres próximos sofrem dano mental no começo do turno."],["Espírito Plasmático","É parcialmente intangível e atravessa obstáculos sólidos."],["Agarrão","Pode prender um alvo após acertá-lo."],["Grito de Desespero","Emite um grito que afeta mentalmente seres em alcance médio."]],
  acoes:[["Mordida do Outro Lado","Corpo a corpo x2 · teste 3d20+15 · dano 2d12 mental"],["Grito de Desespero","Alcance médio · 3d12 mental · Vontade DT 20 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 270 (FlipHTML5)",confirmada:true
 },
 47:{
  elementos:["Energia"],atributos:{AGI:4,FOR:2,INT:3,PRE:5,VIG:2},defesa:48,pv:560,pvMachucado:280,deslocamento:"12m / 8q",
  pericias:[["Percepção","4d20+20"],["Iniciativa","5d20+25"],["Fortitude","2d20+15"],["Reflexos","4d20+20"],["Vontade","5d20+25"],["Furtividade","4d20+20"]],
  sentidos:["Visão no escuro"],imunidades:["Condições de paralisia"],resistencias:[["Balístico",20],["Corte",20],["Perfuração",20],["Energia",20]],vulnerabilidades:["Conhecimento"],presenca:"DT 40 · 10d6 mental",
  habilidades:[["Viajar pela Tela","Desmaterializa-se e reaparece em outra tela ou visor próximo."],["Tela Zumbificadora","Projeta imagens que causam dano mental e confusão."],["Prender na Tela","Aprisiona temporariamente um ser em sua tela."],["Enigma de Medo","Destruir a fita que originou a manifestação encerra a criatura."]],
  acoes:[["Tela Zumbificadora","Alcance médio · 6d6 mental · Vontade DT 30 reduz à metade e evita confusão"],["Prender na Tela","Alcance curto · Fortitude DT 30 evita; o alvo sofre 2d12 mental por turno"]],
  fonte:"Livro de Regras v1.3, p. 271 (FlipHTML5)",confirmada:true
 },
 48:{
  elementos:["Energia"],atributos:{AGI:5,FOR:4,INT:2,PRE:5,VIG:4},defesa:56,pv:950,pvMachucado:475,deslocamento:"24m / 12q",
  pericias:[["Percepção","5d20+20"],["Iniciativa","5d20+25"],["Fortitude","4d20+20"],["Reflexos","5d20+30"],["Vontade","5d20+25"]],
  sentidos:["Visão no escuro"],imunidades:["Condições de paralisia"],resistencias:[["Balístico",20],["Corte",20],["Perfuração",20],["Energia",20]],vulnerabilidades:["Conhecimento"],presenca:"DT 40 · 8d8 mental",
  habilidades:[["Aura Radioativa","Seres próximos sofrem dano de Energia no início do turno."],["Espectro Radioativo","Seus ataques corporais alcançam alvos em alcance curto."],["Raio de Energia Radioativa","Ao acertar dois golpes no mesmo alvo, pode projetar energia contra outro."],["Expandir em Radiação","Libera uma grande onda de Energia e perde PV ao fazê-lo."]],
  acoes:[["Expandir em Radiação","Alcance longo · 10d20+20 Energia · Reflexos DT 40 reduz à metade"]],
  fonte:"Livro de Regras v1.3, p. 273 (FlipHTML5)",confirmada:true
 },
 49:{
  elementos:["Energia"],atributos:{AGI:4,FOR:2,INT:3,PRE:4,VIG:2},defesa:34,pv:360,pvMachucado:180,deslocamento:"9m / 6q; escalada 9m / 6q",
  pericias:[["Percepção","4d20+15"],["Iniciativa","4d20+15"],["Fortitude","2d20+10"],["Reflexos","4d20+15"],["Vontade","4d20+15"],["Furtividade","+15 adicional"]],
  sentidos:["Visão no escuro"],imunidades:[],resistencias:[["Balístico",10],["Corte",10],["Perfuração",10],["Energia",20]],vulnerabilidades:["Conhecimento"],presenca:"DT 20 · 6d6 mental",
  habilidades:[["Invisibilidade Permanente","Recebe camuflagem total e bônus de Furtividade; alvos que não o veem ficam desprevenidos."],["Agarrão","Pode agarrar um alvo após acertá-lo."],["Devorar Memória","Afeta a mente de um alvo agarrado e pode fazê-lo esquecer uma pessoa."]],
  acoes:[["Devorar Memória","Alvo agarrado · 4d12 mental · Vontade DT 29 reduz à metade e evita o efeito"]],
  fonte:"Livro de Regras v1.3, pp. 274–275 (FlipHTML5)",confirmada:true
 },
 50:{
  elementos:["Medo"],atributos:{AGI:3,FOR:5,INT:3,PRE:4,VIG:4},defesa:45,pv:850,pvMachucado:425,deslocamento:"6m / 4q",
  pericias:[["Percepção","3d20"],["Iniciativa","4d20+15"],["Fortitude","4d20+20"],["Reflexos","3d20+15"],["Vontade","4d20+25"]],
  sentidos:["Percepção às cegas"],imunidades:["Dano até resolver seu Enigma de Medo"],resistencias:[],vulnerabilidades:[],presenca:"DT 40 · 9d6 mental",
  habilidades:[["Criatura de Medo","É imune a dano até que a origem de sua manifestação seja descoberta."],["Enigma de Medo","Precisa ser confrontada com a causa de sua morte; ao resolver, perde a imunidade."],["Agarrar e Estrangular","Pode prender até dois alvos."],["Grito Rasgado","Emite um grito que afeta seres em alcance médio."],["Metamorfose","Pode assumir formas ligadas a elementos diferentes conforme as condições da cena."]],
  acoes:[["Grito Rasgado","Alcance médio · 4d10+10 dano; resistência conforme a ficha"]],
  fonte:"Livro de Regras v1.3, pp. 282–283 (FlipHTML5)",confirmada:true
 },
 61:{
  elementos:["Mundanas"],atributos:{AGI:3,FOR:2,INT:1,PRE:1,VIG:2},defesa:15,pv:25,pvMachucado:12,deslocamento:"12m / 8q",
  pericias:[["Percepção","3d20+5"],["Iniciativa","3d20+5"],["Fortitude","2d20+5"],["Reflexos","3d20+5"],["Furtividade","3d20+5"]],
  sentidos:["Faro e audição aguçados"],imunidades:[],resistencias:[],vulnerabilidades:[],presenca:"—",
  habilidades:[["Guarda treinado","Recebe vantagem narrativa para perceber intrusos próximos ao local que protege."],["Mordida de contenção","Quando acerta uma investida, pode tentar derrubar ou imobilizar o alvo."]],
  acoes:[["Mordida","Corpo a corpo"],["Investida","Movimento e ataque corpo a corpo"]],
  confirmada:false,fonte:"Adaptação original do K.A.N. (não oficial)"
 },
 62:{
  elementos:["Mundanas"],atributos:{AGI:4,FOR:0,INT:0,PRE:1,VIG:1},defesa:16,pv:18,pvMachucado:9,deslocamento:"3m / 2q; voo 9m / 6q",
  pericias:[["Percepção","4d20+5"],["Iniciativa","4d20+5"],["Reflexos","4d20+5"]],
  sentidos:["Percepção por vibração e movimento"],imunidades:["Efeitos que afetem apenas um indivíduo"],resistencias:[],vulnerabilidades:["Fumaça e ambientes fechados (a critério do mestre)"],presenca:"—",
  habilidades:[["Enxame","Ocupa espaço compartilhado e pode atravessar frestas; não realiza manobras que exijam força individual."],["Ataque coletivo","A pressão do enxame aumenta quando envolve completamente um alvo."]],
  acoes:[["Ferroadas","Área corpo a corpo"],["Dispersar","Move-se para longe e dificulta ser alcançado"]],
  confirmada:false,fonte:"Adaptação original do K.A.N. (não oficial)"
 },
 63:{
  elementos:["Mundanas"],atributos:{AGI:3,FOR:1,INT:1,PRE:1,VIG:2},defesa:14,pv:22,pvMachucado:11,deslocamento:"9m / 6q",
  pericias:[["Percepção","3d20+5"],["Iniciativa","3d20+5"],["Furtividade","3d20+5"],["Reflexos","3d20+5"]],
  sentidos:["Faro e audição aguçados"],imunidades:["Efeitos que afetem apenas um indivíduo"],resistencias:[],vulnerabilidades:[],presenca:"—",
  habilidades:[["Enxame","Age como um grupo; pode passar por aberturas estreitas e cercar criaturas."],["Roer","Consegue danificar objetos frágeis e espalhar-se por espaços pequenos."]],
  acoes:[["Mordidas","Área corpo a corpo"],["Cercar","Movimento; pressiona quem estiver na área ocupada"]],
  confirmada:false,fonte:"Adaptação original do K.A.N. (não oficial)"
 },
 64:{
  elementos:["Mundanas"],atributos:{AGI:2,FOR:4,INT:1,PRE:1,VIG:4},defesa:18,pv:75,pvMachucado:37,deslocamento:"6m / 4q; natação 12m / 8q",
  pericias:[["Percepção","2d20+5"],["Iniciativa","2d20+5"],["Fortitude","4d20+10"],["Furtividade","2d20+5"]],
  sentidos:["Percepção aguçada dentro d'água"],imunidades:[],resistencias:[["Dano físico",5]],vulnerabilidades:[],presenca:"—",
  habilidades:[["Predador de emboscada","Em água turva ou cobertura, pode surpreender quem se aproxima da margem."],["Arrancada aquática","Desloca-se rapidamente na água para alcançar uma presa ou recuar."]],
  acoes:[["Mordida","Corpo a corpo"],["Giro de contenção","Corpo a corpo; tenta restringir o alvo"]],
  confirmada:false,fonte:"Adaptação original do K.A.N. (não oficial)"
 },
 65:{
  elementos:["Mundanas"],atributos:{AGI:2,FOR:3,INT:1,PRE:1,VIG:3},defesa:16,pv:45,pvMachucado:22,deslocamento:"9m / 6q",
  pericias:[["Percepção","2d20+5"],["Iniciativa","2d20+5"],["Fortitude","3d20+5"],["Reflexos","2d20+5"]],
  sentidos:["Faro aguçado"],imunidades:[],resistencias:[],vulnerabilidades:[],presenca:"—",
  habilidades:[["Investida bruta","Se tiver espaço para correr, avança com força e pode derrubar o alvo."],["Resistente","É difícil fazê-lo abandonar uma área quando está acuado."]],
  acoes:[["Presas","Corpo a corpo"],["Investida","Movimento e ataque corpo a corpo"]],
  confirmada:false,fonte:"Adaptação original do K.A.N. (não oficial)"
 },
 66:{
  elementos:["Mundanas"],atributos:{AGI:4,FOR:4,INT:2,PRE:2,VIG:3},defesa:20,pv:70,pvMachucado:35,deslocamento:"12m / 8q; escalada 6m / 4q",
  pericias:[["Percepção","4d20+10"],["Iniciativa","4d20+10"],["Furtividade","4d20+10"],["Reflexos","4d20+10"],["Fortitude","3d20+5"]],
  sentidos:["Faro e visão aguçados"],imunidades:[],resistencias:[],vulnerabilidades:[],presenca:"—",
  habilidades:[["Caçadora furtiva","Pode se aproximar usando vegetação e cobertura para preparar uma emboscada."],["Salto predatório","Alcança rapidamente um alvo próximo e tenta derrubá-lo."]],
  acoes:[["Mordida","Corpo a corpo"],["Garras","Corpo a corpo"]],
  confirmada:false,fonte:"Adaptação original do K.A.N. (não oficial)"
 },
 67:{
  elementos:["Mundanas"],atributos:{AGI:2,FOR:4,INT:1,PRE:1,VIG:4},defesa:18,pv:75,pvMachucado:37,deslocamento:"6m / 4q; natação 9m / 6q",
  pericias:[["Percepção","2d20+5"],["Iniciativa","2d20+5"],["Fortitude","4d20+10"],["Furtividade","2d20+5"]],
  sentidos:["Percepção aguçada na água"],imunidades:[],resistencias:[["Dano físico",5]],vulnerabilidades:[],presenca:"—",
  habilidades:[["Camuflagem aquática","É difícil percebê-la quando permanece imóvel em água ou vegetação."],["Constrição","Ao agarrar uma criatura, tenta restringir seus movimentos." ]],
  acoes:[["Mordida","Corpo a corpo"],["Constrição","Corpo a corpo; exige alvo agarrado"]],
  confirmada:false,fonte:"Adaptação original do K.A.N. (não oficial)"
 }
};
function threatRows(items){return items.map(function(x){return '<div class="threat-data-row"><span>'+safe(x[0])+'</span><b>'+safe(x[1])+'</b></div>';}).join('');}
function threatList(items){return items.map(function(x){return '<li>'+safe(x)+'</li>';}).join('');}
window.openThreatSheet=function(id){
 var t=KAN_THREATS.find(function(x){return x.id===Number(id);});if(!t)return;
 var d=KAN_THREAT_SHEETS[t.id];
 var head='<div class="row" style="justify-content:space-between;align-items:center"><span class="eyebrow">FICHA DA AMEAÇA</span><button class="btn sm ghost" data-kan-action="threat-preview" data-kan-id="'+t.id+'">Voltar</button></div><h2 style="margin:14px 0 6px">'+safe(t.nome)+'</h2><div class="threat-meta"><span>VD '+t.vd+'</span><span>'+safe(t.tipo)+'</span><span>'+safe(t.tamanho)+'</span></div>';
 if(!d){openModal(head+'<section class="panel"><h3>Ficha em preparação</h3><p class="hint" style="margin-top:8px">Esta ameaça já está catalogada. Os atributos, perícias, sentidos, imunidades, resistências, vulnerabilidades e habilidades serão exibidos aqui assim que forem conferidos em uma fonte confiável.</p></section>',true);return;}
 var attrs=Object.keys(d.atributos).map(function(k){return '<div class="threat-attribute"><b>'+k+'</b><strong>'+d.atributos[k]+'</strong></div>';}).join('');
 var skills=threatRows(d.pericias),res=threatRows(d.resistencias);
 var abilities=d.habilidades.map(function(x){return '<article class="threat-ability"><b>'+safe(x[0])+'</b><p>'+safe(x[1])+'</p></article>';}).join('');
 var actions=d.acoes.map(function(x){return '<div class="threat-action"><b>'+safe(x[0])+'</b><span>'+safe(x[1])+'</span></div>';}).join('');
 var html=head+'<div class="threat-section-title">STATUS</div><section class="threat-attributes">'+attrs+'</section><section class="threat-status-grid"><div><small>DEFESA</small><strong>'+d.defesa+'</strong></div><div><small>PONTOS DE VIDA</small><strong>'+d.pv+'</strong><span>'+d.pvMachucado+' machucado</span></div><div><small>DESLOCAMENTO</small><strong>'+safe(d.deslocamento)+'</strong></div><div><small>PRESENÇA PERTURBADORA</small><strong>'+safe(d.presenca)+'</strong></div></section><div class="threat-section-title">COMBATE</div><section class="panel"><h3>Perícias</h3>'+skills+'</section>'+(actions?'<section class="panel"><h3>Ações</h3>'+actions+'</section>':'')+'<div class="threat-section-title">DESCRIÇÃO E CARACTERÍSTICAS</div><section class="panel"><h3>Elementos</h3><div class="threat-meta">'+d.elementos.map(function(x){return '<span class="threat-element-chip" data-element="'+safe(x)+'">'+safe(x)+'</span>';}).join('')+'</div><h3>Sentidos</h3><ul>'+threatList(d.sentidos)+'</ul><h3>Imunidades</h3><ul>'+threatList(d.imunidades)+'</ul><h3>Resistências</h3>'+res+'<h3>Vulnerabilidades</h3><ul>'+threatList(d.vulnerabilidades)+'</ul></section><div class="threat-section-title">HABILIDADES</div><section class="panel">'+abilities+'</section><p class="hint">'+(d.confirmada?'Fonte conferida: '+safe(d.fonte)+'.':'Ficha em revisão: os dados exibidos ainda não foram validados integralmente e não devem ser tratados como oficiais.')+' Resumos escritos com palavras próprias.</p>';
 openModal(html,true);
};
})();
