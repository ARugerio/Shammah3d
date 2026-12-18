/* Pestana Resumen: como va el mes, la meta y las graficas (movida de index.html sin cambios de logica).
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

  function dibujarSemanas(sem){
    var host=$('gSem');host.textContent='';
    var W=640,H=250,L=46,R=8,T=18,B=34,pw=W-L-R,ph=H-T-B;
    var max=Math.max.apply(null,sem.map(function(x){return x.total}).concat([1])),step=niceStep(max),top=Math.ceil(max/step)*step;
    var svg=sv('svg',{viewBox:'0 0 '+W+' '+H,role:'img','aria-label':'Ventas por semana, últimas 8 semanas'});
    for(var v=0;v<=top;v+=step){
      var y=T+ph-ph*v/top;
      svg.appendChild(sv('line',{x1:L,x2:W-R,y1:y,y2:y,stroke:v===0?'#C3BDCC':'#E3DFEA','stroke-width':1}));
      svg.appendChild(sv('text',{x:L-8,y:y+4,'text-anchor':'end'},compact(v)));
    }
    var slot=pw/sem.length,bw=Math.min(24,slot*.55),maxI=0;
    sem.forEach(function(x,i){if(x.total>sem[maxI].total)maxI=i});
    sem.forEach(function(x,i){
      var cx=L+slot*i+slot/2,h=ph*x.total/top,actual=i===sem.length-1;
      if(x.total>0)svg.appendChild(sv('path',{d:barPath(cx-bw/2,T+ph-h,bw,h,4),fill:actual?'#D12C6B':'#C9C2D1'}));
      if(x.total>0&&(actual||i===maxI))svg.appendChild(sv('text',{x:cx,y:T+ph-h-6,'text-anchor':'middle',class:'v'},money0(x.total)));
      svg.appendChild(sv('text',{x:cx,y:H-12,'text-anchor':'middle'},diaMes(x.inicio)));
      var hit=sv('rect',{x:L+slot*i,y:T,width:slot,height:ph+B,class:'hit',tabindex:0,role:'img',
        'aria-label':'Semana del '+diaMes(x.inicio)+': '+money(x.total)+', '+x.pedidos+(x.pedidos===1?' pedido':' pedidos'),
        'data-tip':'Semana del '+diaMes(x.inicio)+'|'+money(x.total)+' · '+x.pedidos+(x.pedidos===1?' pedido':' pedidos')});
      svg.appendChild(hit);
    });
    host.appendChild(svg);
    tabla($('tSem'),['Semana del','Vendido','Pedidos'],sem.map(function(x){return[diaMes(x.inicio),money(x.total),String(x.pedidos)]}));
  }

  function moneyS(n){return(n<0?'-':'')+money(Math.abs(n))}
  var SEGS=[['costos','Material y refacciones','var(--c-costos)','#fff'],['impuestosRedes','Impuestos y redes','var(--c-imp)','#0b0b0b'],
            ['crecimiento','Crecimiento','var(--c-crec)','#fff'],['libre','Libre','var(--c-libre)','#fff']];
  function dibujarApartados(a,sal){
    var host=$('gAp');host.textContent='';
    var tot=SEGS.reduce(function(s,g){return s+a[g[0]]},0);
    if(tot<=0){host.appendChild(celda('p','empty','Todavía no hay ventas que repartir.'));tabla($('tAp'),['Apartado','Entró','Salió','Queda'],[]);return}
    var bar=document.createElement('div');bar.className='stack';bar.setAttribute('role','img');bar.setAttribute('aria-label','Reparto de lo vendido');
    var ul=document.createElement('ul');ul.className='leg';
    var cab=document.createElement('li');cab.className='h';
    cab.appendChild(celda('span',''));cab.appendChild(celda('span','','Apartado'));
    ['Entró','Salió','Queda'].forEach(function(t){cab.appendChild(celda('span','n',t))});
    ul.appendChild(cab);
    var filas=[];
    SEGS.forEach(function(g){
      var v=a[g[0]],sv=sal[g[0]]||0,queda=v-sv,pct=v/tot*100,txt=Math.round(pct)+'%';
      var seg=document.createElement('b');seg.style.flex=Math.max(v,tot*.004)+' 1 0';seg.style.background=g[2];seg.style.color=g[3];
      seg.tabIndex=0;seg.setAttribute('data-tip',g[1]+'|Entró '+money(v)+' ('+txt+') · Salió '+money(sv)+' · Queda '+moneyS(queda));
      seg.setAttribute('aria-label',g[1]+': entró '+money(v)+', salió '+money(sv)+', queda '+moneyS(queda));
      if(pct>=11)seg.textContent=txt;
      bar.appendChild(seg);
      var li=document.createElement('li'),i=document.createElement('i');i.style.background=g[2];
      li.appendChild(i);li.appendChild(celda('span','',g[1]));
      li.appendChild(celda('span','n',money0(v)));li.appendChild(celda('span','n s',sv?money0(sv):'—'));li.appendChild(celda('span','n q',(queda<0?'-':'')+money0(Math.abs(queda))));
      ul.appendChild(li);
      filas.push([g[1],money(v),money(sv),moneyS(queda)]);
    });
    host.appendChild(bar);host.appendChild(ul);
    tabla($('tAp'),['Apartado','Entró','Salió','Queda'],filas);
  }

  function barrasH(host,items,hiFn,tipFn){
    host.textContent='';
    var max=Math.max.apply(null,items.map(function(x){return x.v}).concat([1]));
    items.forEach(function(x){
      var row=document.createElement('div');row.className='hrow';
      var l=celda('div','l',x.l);l.title=x.l;row.appendChild(l);
      var hb=document.createElement('div');hb.className='hb'+(hiFn(x)?' hi':'');hb.tabIndex=0;
      hb.setAttribute('data-tip',tipFn(x));hb.setAttribute('aria-label',x.l+': '+x.t);
      var i=document.createElement('i');i.style.width=Math.max(1,x.v/max*78)+'%';
      hb.appendChild(i);hb.appendChild(celda('span','',x.t));row.appendChild(hb);host.appendChild(row);
    });
  }
  function dibujarClientes(cl){
    var host=$('gCli');
    if(!cl.length){host.textContent='';host.appendChild(celda('p','empty','Todavía no hay clientes.'));tabla($('tCli'),['Cliente','Total'],[]);return}
    barrasH(host,cl.map(function(x){return{l:x.cliente,v:x.total,t:money0(x.total)}}),function(x){return x===undefined?false:x.v===cl[0].total},function(x){return x.l+'|'+money(x.v)});
    tabla($('tCli'),['Cliente','Total'],cl.map(function(x){return[x.cliente,money(x.total)]}));
  }
  function dibujarCotizaciones(c){
    var host=$('gCot');
    if(!c.hechas){host.textContent='';host.appendChild(celda('p','empty','Todavía no has hecho cotizaciones.'));tabla($('tCot'),['Estado','Cantidad'],[]);return}
    var it=[['Hechas',c.hechas],['Se volvieron pedido',c.aceptadas],['Siguen abiertas',c.abiertas],['Descartadas',c.descartadas]].map(function(x){return{l:x[0],v:x[1],t:String(x[1])}});
    barrasH(host,it,function(x){return x.l==='Se volvieron pedido'},function(x){return x.l+'|'+x.v+(c.hechas?' · '+Math.round(x.v/c.hechas*100)+'% de las hechas':'')});
    tabla($('tCot'),['Estado','Cantidad','% de las hechas'],it.map(function(x){return[x.l,x.t,Math.round(x.v/c.hechas*100)+'%']}));
  }

  var RUBS=[['3D','3D','var(--c-costos)'],['Crochet','Crochet','var(--c-imp)'],['Laser','Láser','var(--c-recu)']];
  function dibujarRubros(r){
    var sec=$('pnRub');
    if(!r||typeof r!=='object'){sec.hidden=true;return}
    var host=$('gRub');host.textContent='';
    function v(k,c){var x=r[k]&&Number(r[k][c]);return isFinite(x)?x:0}
    var tot=RUBS.reduce(function(s,g){return s+v(g[0],'vendido')},0);
    var bar=document.createElement('div');bar.className='stack';bar.setAttribute('role','img');bar.setAttribute('aria-label','Proporción de lo vendido por negocio');
    var conGasto=!!(r.total&&r.total.gastado!==undefined&&r.total.gastado!==null);
    var ul=document.createElement('ul');ul.className='leg rub'+(conGasto?' gas':'');
    function dejaTxt(n){return n<0?'-'+money0(Math.abs(n)):money0(n)}
    function celdaDeja(n){var c=celda('span','n'+(n<0?' delta down':''),dejaTxt(n));return c}
    var cab=document.createElement('li');cab.className='h';
    cab.appendChild(celda('span',''));cab.appendChild(celda('span','','Negocio'));
    ['Vendido','Cobrado','Por cobrar'].concat(conGasto?['Gastado','Deja']:[]).forEach(function(t){cab.appendChild(celda('span','n',t))});
    ul.appendChild(cab);
    var filas=[];
    RUBS.forEach(function(g){
      var vend=v(g[0],'vendido'),cob=v(g[0],'cobrado'),por=v(g[0],'porCobrar'),gas=v(g[0],'gastado'),deja=cob-gas;
      if(r[g[0]]&&r[g[0]].deja!==undefined&&isFinite(Number(r[g[0]].deja)))deja=Number(r[g[0]].deja);
      if(tot>0&&vend>0){
        var pct=vend/tot*100,seg=document.createElement('b');seg.style.flex=vend+' 1 0';seg.style.background=g[2];seg.style.color='#fff';
        seg.tabIndex=0;seg.setAttribute('data-tip',g[1]+'|Vendido '+money(vend)+' ('+Math.round(pct)+'%)');
        seg.setAttribute('aria-label',g[1]+': vendido '+money(vend)+', '+Math.round(pct)+'%');
        if(pct>=11)seg.textContent=Math.round(pct)+'%';
        bar.appendChild(seg);
      }
      var li=document.createElement('li'),i=document.createElement('i');i.style.background=g[2];
      li.appendChild(i);li.appendChild(celda('span','',g[1]));
      li.appendChild(celda('span','n',money0(vend)));li.appendChild(celda('span','n',money0(cob)));li.appendChild(celda('span','n',money0(por)));
      var fila=[g[1],money(vend),money(cob),money(por)];
      if(conGasto){li.appendChild(celda('span','n',money0(gas)));li.appendChild(celdaDeja(deja));fila.push(money(gas),moneyS(deja))}
      ul.appendChild(li);
      filas.push(fila);
    });
    var gv=v('total','vendido'),gc=v('total','cobrado'),gp=v('total','porCobrar'),gg=v('total','gastado'),gd=gc-gg;
    if(conGasto){
      var sg=r.sinRubro&&Number(r.sinRubro.gastado);
      if(isFinite(sg)&&sg!==null&&r.sinRubro){
        var ls=document.createElement('li');
        ls.appendChild(celda('span',''));ls.appendChild(celda('span','','Sin rubro'));
        ['—','—','—'].forEach(function(t){ls.appendChild(celda('span','n',t))});
        ls.appendChild(celda('span','n',money0(sg)));ls.appendChild(celda('span','n','—'));
        ul.appendChild(ls);
        filas.push(['Sin rubro','—','—','—',money(sg),'—']);
      }
      if(r.total.deja!==undefined&&isFinite(Number(r.total.deja)))gd=Number(r.total.deja);
    }
    var lt=document.createElement('li');lt.className='tot';
    lt.appendChild(celda('span',''));lt.appendChild(celda('span','','Gran total'));
    lt.appendChild(celda('span','n',money0(gv)));lt.appendChild(celda('span','n',money0(gc)));lt.appendChild(celda('span','n',money0(gp)));
    var ft=['Gran total',money(gv),money(gc),money(gp)];
    if(conGasto){lt.appendChild(celda('span','n',money0(gg)));lt.appendChild(celdaDeja(gd));ft.push(money(gg),moneyS(gd))}
    ul.appendChild(lt);
    filas.push(ft);
    if(tot>0)host.appendChild(bar);
    host.appendChild(ul);
    tabla($('tRub'),['Negocio','Vendido','Cobrado','Por cobrar'].concat(conGasto?['Gastado','Deja']:[]),filas);
    sec.hidden=false;
  }

  function dibujarDiezmo(z){
    var el=$('rbDiezmo');
    if(!z||!z.enCurso){el.hidden=true;el.textContent='';return}
    el.textContent='Diezmo del mes (10%): '+money(Number(z.enCurso.monto)||0);el.hidden=false;
  }
  function renderPanel(d){
    if(d.rubros&&S.rubrosListos)S.rubrosListos();
    dibujarRubros(d.rubros);dibujarDiezmo(d.diezmo);
    if(S.dz)S.dz.pintar(d.diezmo);
    $('crPor').textContent=money(d.crochet.porCobrar);$('crElla').textContent=money(d.crochet.cobrado);
    var fondo=d.apartados.crecimiento-d.salidas.crecimiento;
    var pct=Math.max(0,Math.min(100,fondo/d.meta*100));
    $('hRec').textContent=(fondo<0?'-':'')+money0(Math.abs(fondo));
    $('hMeta').textContent='de '+money0(d.meta)+' del '+String(d.metaNombre||'fondo').toLowerCase();
    $('hMeterFill').style.width=pct+'%';
    $('hMeter').setAttribute('aria-valuenow',String(Math.round(pct)));
    $('hTxt').textContent=Math.round(pct)+'% de la meta. Faltan '+money0(Math.max(0,d.meta-fondo))+'.';
    $('kVend').textContent=money0(d.mes.vendido);
    var de=$('kDelta');
    if(d.mes.anterior>0){
      var ch=Math.round((d.mes.vendido-d.mes.anterior)/d.mes.anterior*100);
      de.className='delta '+(ch>0?'up':ch<0?'down':'eq');
      de.textContent=(ch>0?'▲ +':ch<0?'▼ ':'= ')+ch+'% frente al mes pasado';
    }else{de.className='delta eq';de.textContent=d.mes.vendido>0?'El mes pasado no hubo ventas':''}
    $('kCob').textContent=money0(d.mes.cobrado);
    $('kPor').textContent=money0(d.porCobrar);
    $('kPed').textContent=String(d.mes.pedidos);
    $('kSal').textContent=money0(d.mes.salidas||0);
    dibujarSemanas(d.semanas);dibujarApartados(d.apartados,d.salidas);dibujarClientes(d.clientes);dibujarCotizaciones(d.cotizaciones);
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

  $('pnRef').addEventListener('click',function(){cargarPanel(true)});
  $('pnTabla').addEventListener('click',function(){
    var on=document.body.classList.toggle('tabla');
    this.textContent=on?'Ver gráficas':'Ver como tabla';this.setAttribute('aria-pressed',on?'true':'false');
  });

  S.pan={cargar:cargarPanel};
})();
