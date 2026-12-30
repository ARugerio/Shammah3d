/* Pestana Salidas: dinero que sale y de que apartado (movida de index.html sin cambios de logica).
   Usa las ayudas compartidas de la pagina por medio de window.SHAMMAH. */
(function(){
  var S=window.SHAMMAH;
  if(!S||S.v!==1)return; // si la página y este archivo son de versiones distintas, no se registra (y la página avisa que recargues)
  var $=function(id){return document.getElementById(id)};
  var api=S.api,boton=S.boton,celda=S.celda,dropClave=S.dropClave,fechaCorta=S.fechaCorta,getClave=S.getClave,keepClave=S.keepClave,money=S.money,setAuth=S.setAuth,toast=S.toast;

  // ---------- Salidas ----------
  var AYUDA_AP={'Material y refacciones':'Filamento, boquillas, placas y repuestos.','Impuestos y redes':'Pagos de impuestos, comisiones y publicidad.',
                'Crecimiento':'Equipo y herramientas.','Libre':'Retiros personales.',
                'De ahorros':'Lo pagaste con ahorros: no se descuenta de ningún apartado.',
                'IVA':'Pagos de IVA.','ISR':'Pagos de ISR.','Redes':'Publicidad y comisiones.'};
  var separados=false;
  var NOMBRE_RUBRO={'Laser':'Láser'};
  // Si el selector sigue oculto (servidor viejo), no se manda rubro.
  function rubroSel(){var r=$('sRubBox').hidden?null:document.querySelector('input[name=sRub]:checked');return r?r.value:($('sRubBox').hidden?'General':'')}
  // Desde el arranque (el servidor manda las formas de cobro) Crochet va aparte: no se elige apartado.
  function esCrochet(){return !!S.formas&&rubroSel()==='Crochet'}
  function ajustarRubro(){
    var cro=esCrochet();
    var sep=separados&&!!S.formas;
    [1,2,3,4,6,7,8].forEach(function(n){
      var i=$('sAp'+n),no=cro||(n===2&&sep)||(n>5&&!sep);
      i.hidden=no;i.nextElementSibling.hidden=no;if(no)i.checked=false;
    });
    var a=document.querySelector('input[name=sAp]:checked');
    $('sApHint').textContent=a?AYUDA_AP[a.value]||'':(cro?'Se descuenta de Crochet. Marca «De ahorros» solo si no salió del negocio.':'');
  }
  function guardarSalida(){
    var concepto=$('sConcepto').value.trim(),monto=parseFloat($('sMonto').value);
    if(!concepto){toast('Escribe qué se pagó');$('sConcepto').focus();return}
    if(!(monto>0)){toast('Escribe el monto');$('sMonto').focus();return}
    var met=document.querySelector('input[name=sMet]:checked');
    if(!met){toast('Elige cómo se pagó');$('sMet1').focus();return}
    var rubro=rubroSel(),ap=document.querySelector('input[name=sAp]:checked');
    if(!rubro){toast('Elige para qué negocio fue');$('sRub1').focus();return}
    if(!ap&&!esCrochet()){toast('Elige de qué apartado sale');$('sAp1').focus();return}
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL){toast('El registro no está conectado todavía');return}
    var clave=getClave();if(!clave)return;
    var btn=$('sGuardar');btn.disabled=true;btn.textContent='Guardando…';
    api({accion:'salida',clave:clave,concepto:concepto,monto:monto,
      apartado:ap?ap.value:'Libre',metodo:met.value,
      rubro:rubro}).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);$('sConcepto').value='';$('sMonto').value='';met.checked=false;document.querySelectorAll('input[name=sAp],input[name=sRub]').forEach(function(i){i.checked=false});ajustarRubro();toast('Salida '+d.folio+' registrada');cargarSalidas()}
      else if(d&&d.error==='clave'){dropClave();setAuth(false)}
      else if(d&&d.error==='bloqueado'){toast('Demasiados intentos fallidos. Revisa la clave e inténtalo de nuevo.')}
      else if(d&&d.error==='rubro_invalido'){toast('Elige un rubro de la lista')}
      else if(d&&d.error==='sin_hoja'){toast('Falta la pestaña de salidas. Corre prepararHojas.')}
      else if(d&&d.error==='Acción no reconocida'){toast('El servidor todavía no tiene las salidas. Pega el Codigo.gs nuevo.')}
      else{toast('No se pudo registrar la salida')}
    }).catch(function(){toast('No se pudo registrar. Revisa tu conexión.')})
      .then(function(){btn.disabled=false;btn.textContent='Registrar salida'});
  }

  // ---------- Saldos y movimientos ----------
  var verMes='',datos=null;
  var MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  function mesTxt(m){var p=String(m).split('-'),n=Number(p[1]);return n>=1&&n<=12?MESES[n-1]+' '+p[0]:String(m)}
  function pesos(n){return(n<0?'−':'')+money(Math.abs(n))}
  function dibujarSaldos(sal){
    var box=$('sSaldos');box.hidden=!sal;if(!sal)return;
    var c=$('sCards');c.textContent='';
    sal.lista.forEach(function(a){
      var d=celda('div','sal-card'+(a.queda<0?' mal':''));
      d.appendChild(celda('span','n',a.nombre));
      d.appendChild(celda('b','',pesos(a.queda)));
      d.appendChild(celda('span','s',a.queda<0?'Te pasaste':a.mes>0?'Este mes: '+money(a.mes):'Sin gastos este mes'));
      c.appendChild(d);
    });
    var cr=sal.crochet||{entro:0,salio:0};
    $('sCroch').textContent=cr.entro||cr.salio?'Crochet va aparte: entró '+money(cr.entro)+' y salió '+money(cr.salio)+'.':'';
  }
  function fila(x){
    var li=document.createElement('li');
    li.appendChild(celda('span','c',x.concepto));
    li.appendChild(celda('span','m',money(x.monto)));
    li.appendChild(celda('span','meta',[S.formas&&x.rubro==='Crochet'&&x.apartado!=='De ahorros'?'':x.apartado,x.rubro&&(NOMBRE_RUBRO[x.rubro]||x.rubro),x.metodo,fechaCorta(x.fecha),
      x.aparte?'no suma al total':''].filter(Boolean).join(' · ')+' · '+x.folio));
    li.appendChild(boton('Anular','danger',function(){
      if(!confirm('¿Anular la salida '+x.folio+' ('+x.concepto+' por '+money(x.monto)+')?\nSe regresa el dinero a su apartado.'))return;
      var clave=getClave();if(!clave)return;
      api({accion:'anularSalida',clave:clave,folio:x.folio}).then(function(r){
        if(r&&r.exito){toast('Salida anulada');cargarSalidas()}else toast('No se pudo anular');
      }).catch(function(){toast('Sin conexión.')});
    }));
    return li;
  }
  function dibujarLista(){
    var d=datos;if(!d)return;
    var nuevo=Array.isArray(d.lista),neg=$('sNegSel').value;
    $('sFiltros').hidden=!nuevo;
    var lista=nuevo?d.lista.filter(function(x){return!neg||x.rubro===neg}):d.salidas;
    if(nuevo){
      var total=lista.reduce(function(a,x){return a+(x.aparte?0:x.monto)},0);
      $('sMes').textContent=total>0?'En '+mesTxt(d.ver)+' gastaste '+money(total)+'.':'En '+mesTxt(d.ver)+' no hay gastos'+(neg?' de ese negocio':'')+'.';
    }else $('sMes').textContent=d.mes>0?'Este mes han salido '+money(d.mes)+'.':'Este mes no ha salido dinero.';
    var ul=$('sLista');ul.textContent='';
    lista.forEach(function(x){ul.appendChild(fila(x))});
  }
  function dibujarMeses(d){
    var sel=$('sMesSel');sel.textContent='';
    var meses=(d.meses||[]).slice();
    if(!meses.some(function(m){return m.mes===d.ver}))meses.unshift({mes:d.ver,total:0});
    meses.sort(function(a,b){return a.mes<b.mes?1:-1});
    meses.forEach(function(m){var o=celda('option','',mesTxt(m.mes)+' · '+money(m.total));o.value=m.mes;o.selected=m.mes===d.ver;sel.appendChild(o)});
  }

  function cargarSalidas(){
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL)return;
    var clave=getClave();if(!clave)return;
    var pide={accion:'salidas',clave:clave};if(verMes)pide.ver=verMes;
    api(pide).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){
        keepClave(clave);
        if(d.rubros&&S.rubrosListos)S.rubrosListos();
        if(d.metodos&&S.rubrosListos)S.rubrosListos('metodos');
        if(d.apartados){separados=d.apartados.indexOf('IVA')>=0;ajustarRubro()}
        if(d.apartados&&d.apartados.indexOf('De ahorros')>=0){$('sAp5').hidden=false;$('sAp5').nextElementSibling.hidden=false}
        datos=d;
        dibujarSaldos(d.saldos);
        if(d.ver)dibujarMeses(d);
        dibujarLista();
        if(S.com)S.com.cargar(d);
      }else if(d&&d.error==='clave'){dropClave();setAuth(false)}
      else if(d&&d.error==='Acción no reconocida'){$('sMes').textContent='El servidor todavía no tiene las salidas. Pega el Codigo.gs nuevo y haz Deploy.'}
      else{$('sMes').textContent='No se pudieron cargar las salidas.'}
    }).catch(function(){$('sMes').textContent='No se pudo cargar. Revisa tu conexión.'});
  }

  function vista(v){
    $('sGastos').hidden=v!=='gastos';$('sCom').hidden=v!=='com';
    $(v==='com'?'sVista2':'sVista1').checked=true;
  }
  $('sGuardar').addEventListener('click',guardarSalida);
  document.querySelectorAll('input[name=sAp],input[name=sRub]').forEach(function(r){r.addEventListener('change',ajustarRubro)});
  document.querySelectorAll('input[name=sVista]').forEach(function(r){r.addEventListener('change',function(){vista(this.value)})});
  $('sAbrir').addEventListener('click',function(){
    var on=$('sFormBox').classList.toggle('abierto');this.setAttribute('aria-expanded',on?'true':'false');
    this.textContent=on?'Cerrar el registro':'Registrar un gasto';
  });
  $('sMesSel').addEventListener('change',function(){verMes=this.value;cargarSalidas()});
  $('sNegSel').addEventListener('change',dibujarLista);

  S.sal={cargar:cargarSalidas,vista:vista};
})();
