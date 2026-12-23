/* Pestana Resumen: como va el mes y las graficas (movida de index.html sin cambios de logica).
   Usa las ayudas compartidas de la pagina por medio de window.SHAMMAH. */
(function(){
  var S=window.SHAMMAH;
  if(!S||S.v!==1)return; // si la página y este archivo son de versiones distintas, no se registra (y la página avisa que recargues)
  var $=function(id){return document.getElementById(id)};
  var api=S.api,celda=S.celda,dropClave=S.dropClave,getClave=S.getClave,keepClave=S.keepClave,money=S.money;

  // ---------- Panel ----------
  var NS='http://www.w3.org/2000/svg';
  function sv(tag,attrs,txt){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(txt!==undefined)e.textContent=txt;return e}
  function money0(n){return(n<0?'-':'')+'$'+Math.abs(Math.round(n)).toLocaleString('es-MX')}
  function compact(n){return n>=1000?(Math.round(n/100)/10).toString().replace(/\.0$/,'')+'K':String(n)}
  function niceStep(max){var st=[50,100,200,250,500,1000,2000,2500,5000,10000,20000,50000,100000];for(var i=0;i<st.length;i++)if(max/st[i]<=4)return st[i];return 100000}
  function diaMes(iso){var d=new Date(iso+'T12:00:00');return d.toLocaleDateString('es-MX',{day:'numeric',month:'short'}).replace('.','')}

  var tip=$('tip');
  function mostrarTip(el,ev){
    var t=el.getAttribute('data-tip');if(!t)return;
    var partes=t.split('|');tip.textContent='';
    var b=document.createElement('b');b.textContent=partes[0];tip.appendChild(b);
    if(partes[1])tip.appendChild(document.createTextNode(partes[1]));
    tip.classList.add('on');
    var r=el.getBoundingClientRect(),x=ev&&ev.clientX?ev.clientX:r.left+r.width/2,y=ev&&ev.clientY?ev.clientY:r.top;
    var w=tip.offsetWidth,h=tip.offsetHeight;
    tip.style.left=Math.max(8,Math.min(innerWidth-w-8,x-w/2))+'px';
    tip.style.top=Math.max(8,y-h-14)+'px';
  }
  document.addEventListener('pointerover',function(e){var el=e.target.closest&&e.target.closest('[data-tip]');if(el)mostrarTip(el,e)});
  document.addEventListener('pointermove',function(e){var el=e.target.closest&&e.target.closest('[data-tip]');if(el&&tip.classList.contains('on'))mostrarTip(el,e)});
  document.addEventListener('pointerout',function(e){if(e.target.closest&&e.target.closest('[data-tip]'))tip.classList.remove('on')});
  document.addEventListener('focusin',function(e){var el=e.target.closest&&e.target.closest('[data-tip]');if(el)mostrarTip(el)});
  document.addEventListener('focusout',function(){tip.classList.remove('on')});

  function tabla(host,cols,filas){
    host.textContent='';
    var t=document.createElement('table'),th=document.createElement('thead'),tr=document.createElement('tr');
    cols.forEach(function(c,i){tr.appendChild(celda('th',i>0?'n':'',c))});
    th.appendChild(tr);t.appendChild(th);
    var tb=document.createElement('tbody');
    filas.forEach(function(f){var r=document.createElement('tr');f.forEach(function(v,i){r.appendChild(celda('td',i>0?'n':'',v))});tb.appendChild(r)});
    t.appendChild(tb);host.appendChild(t);
  }

  function barPath(x,y,w,h,r){r=Math.min(r,w/2,h);return'M'+x+','+(y+h)+'V'+(y+r)+'Q'+x+','+y+' '+(x+r)+','+y+'H'+(x+w-r)+'Q'+(x+w)+','+y+' '+(x+w)+','+(y+r)+'V'+(y+h)+'Z'}

  var semUlt=null,semAncho=0;
  function lecturaSemanas(sem){
    var act=sem.length?sem[sem.length-1].total:0,prev=sem.length>1?sem[sem.length-2].total:0;
    if(!act&&!prev)return'Todavía no hay ventas en estas semanas.';
    if(!prev)return'Esta semana llevas '+money0(act)+'.';
    return'Esta semana llevas '+money0(act)+'; la semana pasada fueron '+money0(prev)+'.';
  }
  function dibujarSemanas(sem){
    semUlt=sem;
    var host=$('gSem');host.textContent='';
    semAncho=host.clientWidth;
    var W=Math.max(300,Math.round(semAncho||360)),H=Math.round(Math.max(190,Math.min(250,W*.46))),L=36,R=6,T=22,B=30,pw=W-L-R,ph=H-T-B;
    host.appendChild(celda('p','lectura',lecturaSemanas(sem)));
    var max=Math.max.apply(null,sem.map(function(x){return x.total}).concat([1])),step=niceStep(max),top=Math.ceil(max/step)*step;
    var svg=sv('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Ventas por semana, últimas '+sem.length+' semanas. '+lecturaSemanas(sem)});
    for(var v=0;v<=top;v+=step){
      var y=T+ph-ph*v/top;
      svg.appendChild(sv('line',{x1:L,x2:W-R,y1:y,y2:y,'class':v===0?'z':'g','stroke-width':1}));
      svg.appendChild(sv('text',{x:L-6,y:y+4,'text-anchor':'end'},compact(v)));
    }
    var n=sem.length,slot=pw/n,bw=Math.max(10,Math.min(26,slot*.58)),maxI=0,corto=slot<56;
    sem.forEach(function(x,i){if(x.total>sem[maxI].total)maxI=i});
    sem.forEach(function(x,i){
      var cx=L+slot*i+slot/2,h=ph*x.total/top,actual=i===n-1;
      if(x.total>0)svg.appendChild(sv('path',{d:barPath(cx-bw/2,T+ph-h,bw,Math.max(h,2),4),class:actual?'b cur':'b'}));
      if(x.total>0&&(actual||i===maxI)){
        var et=corto?'$'+compact(Math.round(x.total)):money0(x.total),mw=et.length*7.4/2,lx=Math.max(L+mw-4,Math.min(W-mw-2,cx));
        svg.appendChild(sv('text',{x:lx,y:T+ph-h-6,'text-anchor':'middle',class:'v'},et));
      }
      if(!corto||(n-1-i)%2===0)svg.appendChild(sv('text',{x:cx,y:H-9,'text-anchor':'middle',class:actual?'cur':''},diaMes(x.inicio)));
      svg.appendChild(sv('rect',{x:L+slot*i,y:T-6,width:slot,height:ph+B+6,class:'hit',tabindex:0,role:'img',
        'aria-label':'Semana del '+diaMes(x.inicio)+(actual?' (en curso)':'')+': '+money(x.total)+', '+x.pedidos+(x.pedidos===1?' pedido':' pedidos'),
        'data-tip':'Semana del '+diaMes(x.inicio)+(actual?' (en curso)':'')+'|'+money(x.total)+' · '+x.pedidos+(x.pedidos===1?' pedido':' pedidos')}));
    });
    host.appendChild(svg);
    tabla($('tSem'),['Semana del','Vendido','Pedidos'],sem.map(function(x){return[diaMes(x.inicio),money(x.total),String(x.pedidos)]}));
  }
  if(window.ResizeObserver)new ResizeObserver(function(){var h=$('gSem');if(semUlt&&Math.abs(h.clientWidth-semAncho)>2)dibujarSemanas(semUlt)}).observe($('gSem'));

  function moneyS(n){return(n<0?'-':'')+money(Math.abs(n))}
  function moneyS0(n){return(n<0?'-':'')+money0(Math.abs(n))}
  var SEGS=[['costos','Material y refacciones','var(--c-costos)','#fff'],['impuestosRedes','Impuestos y redes','var(--c-imp)','#0b0b0b'],
            ['crecimiento','Crecimiento','var(--c-crec)','#fff'],['libre','Libre','var(--c-libre)','#fff']];
  function dibujarApartados(a,sal){
    var host=$('gAp');host.textContent='';sal=sal||{};
    // Desde el arranque el servidor separa impuestos; lo pagado sin separar solo aparece si existe.
    var segs=SEGS;
    if(a.iva!==undefined){
      segs=[SEGS[0],['iva','IVA','var(--c-imp)'],['isr','ISR','var(--c-recu)'],['redes','Redes','var(--gris)']]
        .concat(sal.impuestosRedes>0?[['impuestosRedes','Impuestos y redes, sin separar','var(--ink-2)']]:[])
        .concat(SEGS.slice(2));
    }
    var tot=segs.reduce(function(s,g){return s+(a[g[0]]||0)},0);
    if(tot<=0&&!segs.some(function(g){return sal[g[0]]>0})){host.appendChild(celda('p','empty','Todavía no hay ventas que repartir.'));tabla($('tAp'),['Apartado','Entró','Salió','Queda'],[]);return}
    var filas=[],neg=[],quedaTot=0;
    segs.forEach(function(g){var q=(a[g[0]]||0)-(sal[g[0]]||0);quedaTot+=q;if(q<0)neg.push(g[1])});
    host.appendChild(celda('p','lectura',neg.length?'Ojo: '+neg.join(', ')+(neg.length===1?' va':' van')+' en negativo.':'Te quedan '+money0(quedaTot)+' de '+money0(tot)+' que entraron.'));
    var cont=document.createElement('div');cont.className='aps';cont.setAttribute('role','group');cont.setAttribute('aria-label','Por apartado: cuánto entró, cuánto salió y cuánto queda');
    segs.forEach(function(g){
      var v=a[g[0]]||0,s=sal[g[0]]||0,queda=v-s,pct=tot>0?Math.round(v/tot*100):0,mal=queda<0,esc=Math.max(0,s-v),base=Math.max(v,s);
      var fila=document.createElement('div');fila.className='ap'+(mal?' mal':'');fila.style.setProperty('--c',g[2]);
      fila.tabIndex=0;fila.setAttribute('role','img');
      fila.setAttribute('data-tip',g[1]+'|Entró '+money(v)+' ('+pct+'% del total) · Salió '+money(s)+' · Queda '+moneyS(queda));
      fila.setAttribute('aria-label',g[1]+': entró '+money(v)+', salió '+money(s)+', queda '+moneyS(queda)+(mal?'. Se pasó de lo que entró.':''));
      var cab=document.createElement('div');cab.className='ap-cab';
      var i=document.createElement('i');cab.appendChild(i);cab.appendChild(celda('span','ap-n',g[1]));
      cab.appendChild(celda('span','ap-q',(mal?'Queda ':'Queda ')+moneyS0(queda)));
      fila.appendChild(cab);
      var pista=document.createElement('div');pista.className='ap-bar';pista.setAttribute('aria-hidden','true');
      if(base>0){
        var dentro=Math.min(s,v);
        if(dentro>0){var d1=document.createElement('span');d1.className='sal';d1.style.flex=dentro+' 0 0';pista.appendChild(d1)}
        if(queda>0){var d2=document.createElement('span');d2.className='qda';d2.style.flex=queda+' 0 0';pista.appendChild(d2)}
        if(esc>0){var d3=document.createElement('span');d3.className='exc';d3.style.flex=esc+' 0 0';pista.appendChild(d3)}
      }
      fila.appendChild(pista);
      fila.appendChild(celda('div','ap-pie','Entró '+money0(v)+' · Salió '+money0(s)+(mal?' · Se pasó '+money0(esc):'')));
      cont.appendChild(fila);
      filas.push([g[1],money(v),money(s),moneyS(queda)]);
    });
    host.appendChild(cont);
    var cl=document.createElement('p');cl.className='ap-clave';
    [['sal','Salió'],['qda','Queda'],['exc','Se pasó']].forEach(function(k){var sp=document.createElement('span'),m=document.createElement('i');m.className='k '+k[0];sp.appendChild(m);sp.appendChild(document.createTextNode(k[1]));cl.appendChild(sp)});
    cl.appendChild(document.createTextNode('Cada barra mide lo que entró en ese apartado.'));
    host.appendChild(cl);
    tabla($('tAp'),['Apartado','Entró','Salió','Queda'],filas);
  }


  var RUBS=[['3D','3D','var(--c-costos)'],['Crochet','Crochet','var(--c-imp)'],['Laser','Láser','var(--c-recu)']];
  function celdaDeja(n){return celda('span','n'+(n<0?' delta down':''),moneyS0(n))}
  function num(x){x=Number(x);return isFinite(x)?x:null}
  // Las cuatro cifras de arriba. Con backend viejo (sin rubros) usa los campos viejos del panel.
  function dibujarCifras(d){
    var t=d.rubros&&typeof d.rubros==='object'?d.rubros.total:null,cob,gas,deja,por;
    if(t){
      cob=num(t.cobrado)||0;gas=num(t.gastado);if(gas===null)gas=num(d.mes&&d.mes.salidas)||0;
      deja=num(t.deja);if(deja===null)deja=cob-gas;
      por=num(t.porCobrar);if(por===null)por=num(d.porCobrar)||0;
    }else{
      cob=num(d.mes&&d.mes.cobrado)||0;gas=num(d.mes&&d.mes.salidas)||0;deja=cob-gas;por=num(d.porCobrar)||0;
    }
    $('cCob').textContent=money0(cob);$('cGas').textContent=money0(gas);$('cPor').textContent=money0(por);
    var dd=$('cDeja');dd.textContent=moneyS0(deja);dd.className=deja<0?'delta down':'';
  }
  function dibujarRubros(r){
    var sec=$('pnRub');
    if(!r||typeof r!=='object'||!(r.total&&r.total.gastado!==undefined&&r.total.gastado!==null)){sec.hidden=true;return}
    var host=$('gRub');host.textContent='';
    function v(k,c){var x=r[k]&&Number(r[k][c]);return isFinite(x)?x:0}
    var ul=document.createElement('ul');ul.className='leg rub gas';
    var cab=document.createElement('li');cab.className='h';
    cab.appendChild(celda('span',''));cab.appendChild(celda('span','','Negocio'));
    ['Cobrado','Gastado','Deja'].forEach(function(t){cab.appendChild(celda('span','n',t))});
    ul.appendChild(cab);
    var filas=[];
    RUBS.forEach(function(g){
      var vend=v(g[0],'vendido'),cob=v(g[0],'cobrado'),por=v(g[0],'porCobrar'),gas=v(g[0],'gastado'),deja=cob-gas;
      if(r[g[0]]&&r[g[0]].deja!==undefined&&isFinite(Number(r[g[0]].deja)))deja=Number(r[g[0]].deja);
      var li=document.createElement('li'),i=document.createElement('i');i.style.background=g[2];
      li.appendChild(i);li.appendChild(celda('span','',g[1]));
      li.appendChild(celda('span','n',money0(cob)));li.appendChild(celda('span','n',money0(gas)));li.appendChild(celdaDeja(deja));
      ul.appendChild(li);
      filas.push([g[1],money(vend),money(cob),money(por),money(gas),moneyS(deja)]);
    });
    var gv=v('total','vendido'),gc=v('total','cobrado'),gp=v('total','porCobrar'),gg=v('total','gastado'),gd=gc-gg;
    var sg=r.sinRubro&&Number(r.sinRubro.gastado);
    if(r.sinRubro&&isFinite(sg)){
      var ls=document.createElement('li');
      ls.appendChild(celda('span',''));ls.appendChild(celda('span','','Sin rubro'));
      ls.appendChild(celda('span','n','—'));ls.appendChild(celda('span','n',money0(sg)));ls.appendChild(celda('span','n','—'));
      ul.appendChild(ls);
      filas.push(['Sin rubro','—','—','—',money(sg),'—']);
    }
    if(r.total.deja!==undefined&&isFinite(Number(r.total.deja)))gd=Number(r.total.deja);
    var lt=document.createElement('li');lt.className='tot';
    lt.appendChild(celda('span',''));lt.appendChild(celda('span','','Total'));
    lt.appendChild(celda('span','n',money0(gc)));lt.appendChild(celda('span','n',money0(gg)));lt.appendChild(celdaDeja(gd));
    ul.appendChild(lt);
    filas.push(['Gran total',money(gv),money(gc),money(gp),money(gg),moneyS(gd)]);
    host.appendChild(ul);
    tabla($('tRub'),['Negocio','Vendido','Cobrado','Por cobrar','Gastado','Deja'],filas);
    sec.hidden=false;
  }

  function dibujarFormas(f){
    var sec=$('pnForma');
    if(!f||!f.entro||!f.salio){sec.hidden=true;return} // servidor viejo
    var host=$('gForma');host.textContent='';
    function v(o,k){return num(o[k])||0}
    var ul=document.createElement('ul');ul.className='leg rub gas';
    function fila(clase,nombre,vals){
      var li=document.createElement('li');if(clase)li.className=clase;
      li.appendChild(celda('span',''));li.appendChild(celda('span','',nombre));
      vals.forEach(function(x){li.appendChild(x)});ul.appendChild(li);
    }
    function c(t){return celda('span','n',t)}
    fila('h','',[c('Efectivo'),c('Banco'),c('Total')]);
    var e=f.entro,s=f.salio,de=v(e,'efectivo')-v(s,'efectivo'),db=v(e,'banco')-v(s,'banco');
    fila('','Te pagaron',[c(money0(v(e,'efectivo'))),c(money0(v(e,'banco'))),c(money0(v(e,'efectivo')+v(e,'banco')))]);
    fila('','Gastaste',[c(money0(v(s,'efectivo'))),c(money0(v(s,'banco'))),c(money0(v(s,'efectivo')+v(s,'banco')))]);
    fila('tot','Quedó',[celdaDeja(de),celdaDeja(db),celdaDeja(de+db)]);
    host.appendChild(ul);
    var notas=['Solo cuenta este mes, no lo que ya tenías. Banco incluye tarjeta de débito.'];
    if(v(s,'credito'))notas.push('Además gastaste '+money(v(s,'credito'))+' con tarjeta de crédito.');
    var sin=v(e,'sin')+v(s,'sin');
    if(sin)notas.push('Hay '+money(sin)+' sin forma de pago.');
    notas.forEach(function(t){host.appendChild(celda('p','ap-clave',t))});
    sec.hidden=false;
  }

  // Desde el arranque: dónde cayó el dinero, Crochet aparte y el detalle para la factura.
  function dibujarArranque(a){
    var box=$('facBox'),cro=$('gCro');
    if(!a){box.hidden=true;cro.hidden=true;return}
    var sec=$('pnForma'),host=$('gForma');host.textContent='';
    $('hForma').textContent=(a.prueba?'Diciembre · ':'')+'Dónde cayó el dinero, este mes';
    var t=document.createElement('table');
    function fila(nombre,monto,fuerte){
      var r=document.createElement('tr');r.appendChild(celda(fuerte?'th':'td','',nombre));r.appendChild(celda(fuerte?'th':'td','n',monto));t.appendChild(r);
    }
    var ef=num(a.efectivo.entro)||0,efs=num(a.efectivo.salio)||0,total=ef;
    fila('Efectivo cobrado',money(ef));fila('Gastado en efectivo',money(efs));fila('Queda en efectivo',moneyS(ef-efs),true);
    a.transferencias.forEach(function(p){total+=num(p.monto)||0;fila('Transferencia a '+p.nombre,money(num(p.monto)||0))});
    if(num(a.sinIndicar)){total+=a.sinIndicar;fila('Transferencia sin indicar',money(a.sinIndicar))}
    fila('Total cobrado',money(total),true);
    var v=document.createElement('div');v.className='viz-tabla';v.appendChild(t);host.appendChild(v);
    sec.hidden=false;

    $('facTit').textContent='Transferencias a '+a.transferencias[0].nombre;
    var sel=$('facMes'),elegido=sel.value;sel.textContent='';
    a.factura.forEach(function(f){var o=document.createElement('option');o.value=f.mes;o.textContent=mesLargo(f.mes);sel.appendChild(o)});
    if(a.factura.some(function(f){return f.mes===elegido}))sel.value=elegido;
    function lista(){
      var f=a.factura.filter(function(x){return x.mes===sel.value})[0],h=$('facLista');h.textContent='';
      if(!f||!f.items.length){h.appendChild(celda('p','empty','Sin transferencias en este mes.'));return}
      var res=document.createElement('div'),det=document.createElement('div');h.appendChild(res);h.appendChild(det);
      if(f.isr!==undefined){
        tabla(res,['Para tu declaración','Monto'],[['Transferido a ti',money(f.total)],['Base sin IVA',money(f.base)],['ISR a apartar ('+f.tasaIsr+'%)',money(f.isr)],['IVA incluido',money(f.iva)]]);
        res.appendChild(celda('p','sub','Estimado sobre estas transferencias. Confírmalo con tu contador.'));
      }
      tabla(det,['Fecha y cliente','Monto'],f.items.map(function(x){return[diaMes(fechaLocal(x.fecha))+' · '+x.cliente,money(x.monto)]}).concat([['Total',money(f.total)]]));
    }
    sel.onchange=lista;lista();box.hidden=!a.factura.length;

    cro.textContent='';
    var c=a.crochet||{},en=num(c.entro)||0,sa=num(c.salio)||0;
    cro.appendChild(celda('p','lectura','Crochet, aparte: entró '+money(en)+' · salió '+money(sa)+' · queda '+moneyS(en-sa)+'.'));
    cro.hidden=false;
  }
  function mesLargo(m){return new Date(m+'-15T12:00:00').toLocaleDateString('es-MX',{month:'long',year:'numeric'})}
  function fechaLocal(iso){return new Date(iso).toLocaleDateString('en-CA',{timeZone:'America/Mexico_City'})}

  function dibujarDiezmo(z){
    var el=$('rbDiezmo');
    if(!z||!z.enCurso){el.hidden=true;el.textContent='';return}
    el.textContent='';
    el.appendChild(celda('span','','Diezmo de este mes (10%)'));
    el.appendChild(celda('b','',money(Number(z.enCurso.monto)||0)));
    el.hidden=false;
  }
  function renderPanel(d){
    if(d.rubros&&S.rubrosListos)S.rubrosListos();
    dibujarCifras(d);dibujarFormas(d.arranque?null:d.formas);dibujarArranque(d.arranque);
    if(d.arranque)$('apSub').textContent=(d.arranque.prueba?'Diciembre. ':'')+'Lo cobrado de 3D y Láser desde el '+new Date(d.arranque.desde+'T12:00:00').toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'})+'.';dibujarRubros(d.rubros);dibujarDiezmo(d.diezmo);
    if(S.dz)S.dz.pintar(d.diezmo);
    var de=$('kDelta');
    if(d.mes.anterior>0){
      var ch=Math.round((d.mes.vendido-d.mes.anterior)/d.mes.anterior*100);
      de.className='sub delta '+(ch>0?'up':ch<0?'down':'eq');
      de.textContent='Ventas de pedidos 3D: '+(ch>0?'▲ +':ch<0?'▼ ':'= ')+ch+'% frente al mes pasado';
    }else{de.className='sub delta eq';de.textContent=d.mes.vendido>0?'Ventas de pedidos 3D: el mes pasado no hubo ventas':''}
    dibujarSemanas(d.semanas);dibujarApartados(d.apartados,d.salidas);
    $('pnBody').hidden=false;
  }

  function cargarPanel(manual){
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL){$('pnMsg').textContent='El panel no está conectado todavía.';return}
    var clave=getClave();
    if(!clave){$('pnMsg').textContent='Necesitas tu clave para ver el panel. Aprieta Actualizar para escribirla.';return}
    if(manual||$('pnBody').hidden)$('pnMsg').textContent='Cargando…';
    api({accion:'panel',clave:clave}).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);renderPanel(d);$('pnMsg').textContent='';
        $('pnHora').textContent='Actualizado a las '+new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})}
      else if(d&&d.error==='clave'){dropClave();$('pnMsg').textContent='Clave incorrecta. Aprieta Actualizar para intentar de nuevo.'}
      else if(d&&d.error==='Acción no reconocida'){$('pnMsg').textContent='El servidor todavía no tiene el panel. Pega el Codigo.gs nuevo y haz Deploy.'}
      else{$('pnMsg').textContent='No se pudo cargar el panel.'}
    }).catch(function(){$('pnMsg').textContent='No se pudo cargar. Revisa tu conexión.'});
  }

  var antes=null;

  // Pantalla ancha (>=1100px): los bloques de la derecha van abiertos y no se pliegan.
  // Se conservan como <details> para que en celular sigan siendo plegables.
  var ancho=window.matchMedia('(min-width:1100px)');
  var dets=[].slice.call(document.querySelectorAll('.pn-det'));
  function plegado(){
    var w=ancho.matches,tabla=document.body.classList.contains('tabla');
    dets.forEach(function(d){
      var s=d.querySelector('summary');
      d.classList.toggle('fija',w);
      if(w){d.open=true;s.tabIndex=-1;s.setAttribute('aria-disabled','true')}
      else{d.open=tabla;s.removeAttribute('tabindex');s.removeAttribute('aria-disabled')}
    });
    if(!tabla)antes=null;
  }
  dets.forEach(function(d){
    var s=d.querySelector('summary');
    s.addEventListener('click',function(e){if(ancho.matches)e.preventDefault()});
    s.addEventListener('keydown',function(e){if(ancho.matches&&(e.key==='Enter'||e.key===' '))e.preventDefault()});
    d.addEventListener('toggle',function(){if(ancho.matches&&!d.open)d.open=true});
  });
  if(ancho.addEventListener)ancho.addEventListener('change',plegado);else ancho.addListener(plegado);
  plegado();

  $('pnRef').addEventListener('click',function(){cargarPanel(true)});
  $('pnTabla').addEventListener('click',function(){
    var on=document.body.classList.toggle('tabla');
    // En modo tabla se abren todos los bloques plegables; al volver se restauran como estaban.
    // En pantalla ancha ya están abiertos siempre, así que no hay nada que guardar ni restaurar.
    var ds=document.querySelectorAll('.pn-det');
    if(!ancho.matches){
      if(on){antes=[].map.call(ds,function(x){return x.open});[].forEach.call(ds,function(x){x.open=true})}
      else{[].forEach.call(ds,function(x,i){x.open=antes?!!antes[i]:false});antes=null}
    }else antes=null;
    this.textContent=on?'Ver gráficas':'Ver como tabla';this.setAttribute('aria-pressed',on?'true':'false');
  });

  S.pan={cargar:cargarPanel};
})();
