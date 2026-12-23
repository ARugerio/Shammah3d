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

  // ---------- Pagos a meses ----------
  var pmOcupado=false;
  function pmEstado(ocupado){pmOcupado=ocupado;document.querySelectorAll('#pmTabla button').forEach(function(b){b.disabled=ocupado})}
  function pmError(d){
    var e=d&&d.error;
    if(e==='clave'){dropClave();setAuth(false);return}
    toast(e==='terminado'?'Este plan ya está pagado':e==='sin_plan'?'No se encontró ese plan':e==='sin_cuotas'?'No hay cuotas del taller que deshacer':
      e==='sin_hoja'?'Falta la hoja de pagos a meses':e==='en_proceso'?'Se está guardando. Espera unos segundos y revisa antes de repetir.':
      e==='bloqueado'?'Demasiados intentos fallidos. Revisa la clave e inténtalo de nuevo.':'No se pudo guardar. Inténtalo de nuevo.');
  }
  function pmAccion(body,msg){
    if(pmOcupado)return;
    var clave=getClave();if(!clave)return;
    pmEstado(true);
    api(Object.assign({clave:clave},body)).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);toast(msg(d));cargarSalidas()}
      else pmError(d);
    }).catch(function(){toast('No se pudo guardar. Revisa tu conexión.')})
      .then(function(){pmEstado(false)});
  }
  function cargarPagos(){
    var box=$('pmBox'),clave=getClave();if(!clave)return;
    api({accion:'pagosMeses',clave:clave}).then(function(d){
      if(!S.auth())return;
      if(!(d&&d.exito&&Array.isArray(d.planes))){
        box.hidden=true;
        if(d&&d.error==='clave'){dropClave();setAuth(false)}
        return;
      }
      var t=$('pmTabla');t.textContent='';
      if(!d.planes.length){box.hidden=true;return}
      var h=document.createElement('tr');
      ['Compra','Total','Cuota','Pagadas','Saldo','Interés'].forEach(function(x,i){h.appendChild(celda('th',i?'n':'',x))});
      t.appendChild(h);
      d.planes.forEach(function(p){
        var fin=p.estado==='Terminado'||!(p.siguiente>0),r=document.createElement('tr');
        r.appendChild(celda('td','',p.nombre));
        r.appendChild(celda('td','n',money(p.total)));
        r.appendChild(celda('td','n',fin?'—':money(p.cuota)));
        r.appendChild(celda('td','n',p.pagadas+' de '+p.cuotas));
        r.appendChild(celda('td','n',money(p.saldo)));
        r.appendChild(celda('td','n','0%'));
        t.appendChild(r);
        var a=document.createElement('tr');a.className='acc';
        var c=document.createElement('td');c.colSpan=6;
        if(p.ilegible){c.appendChild(celda('span','pm-aviso','Revisa este plan en la hoja'))}
        else{
          if(fin)c.appendChild(celda('span','pm-ok','Pagado'));
          else c.appendChild(boton('Registrar cuota de este mes','',function(){
            if(!confirm('Registrar la cuota '+p.siguiente+' de '+p.cuotas+' por '+money(p.cuota)+'?'))return;
            pmAccion({accion:'cuotaPagar',folio:p.folio,cuota:p.siguiente},function(x){return 'Cuota registrada: '+(x.concepto||x.cuota)});
          }));
          c.appendChild(boton('Deshacer última cuota','danger',function(){
            if(!confirm('¿Deshacer la última cuota de '+p.nombre+'?\nLa salida se anula y se regresa el dinero a su apartado.'))return;
            pmAccion({accion:'cuotaDeshacer',folio:p.folio},function(){return 'Cuota deshecha'});
          }));
        }
        a.appendChild(c);t.appendChild(a);
      });
      pmEstado(pmOcupado);
      box.hidden=false;
    }).catch(function(){});
  }

  function cargarSalidas(){
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL)return;
    var clave=getClave();if(!clave)return;
    api({accion:'salidas',clave:clave}).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){
        keepClave(clave);
        if(d.rubros&&S.rubrosListos)S.rubrosListos();
        if(d.metodos&&S.rubrosListos)S.rubrosListos('metodos');
        if(d.apartados){separados=d.apartados.indexOf('IVA')>=0;ajustarRubro()}
        if(d.apartados&&d.apartados.indexOf('De ahorros')>=0){$('sAp5').hidden=false;$('sAp5').nextElementSibling.hidden=false}
        cargarPagos();
        $('sMes').textContent=d.mes>0?'Este mes han salido '+money(d.mes)+'.':'Este mes no ha salido dinero.';
        var ul=$('sLista');ul.textContent='';
        if(!d.salidas.length){var e=celda('li','empty','Todavía no hay salidas registradas.');e.style.borderBottom='0';ul.appendChild(e);return}
        d.salidas.forEach(function(x){
          var li=document.createElement('li');
          li.appendChild(celda('span','c',x.concepto));
          li.appendChild(celda('span','m',money(x.monto)));
          li.appendChild(celda('span','meta',[S.formas&&x.rubro==='Crochet'&&x.apartado!=='De ahorros'?'':x.apartado,x.rubro&&(NOMBRE_RUBRO[x.rubro]||x.rubro),x.metodo,fechaCorta(x.fecha)].filter(Boolean).join(' · ')+' · '+x.folio));
          li.appendChild(boton('Anular','danger',function(){
            if(!confirm('¿Anular la salida '+x.folio+' ('+x.concepto+' por '+money(x.monto)+')?\nSe regresa el dinero a su apartado.'))return;
            api({accion:'anularSalida',clave:clave,folio:x.folio}).then(function(r){
              if(r&&r.exito){toast('Salida anulada');cargarSalidas()}else toast('No se pudo anular');
            }).catch(function(){toast('Sin conexión.')});
          }));
          ul.appendChild(li);
        });
      }else if(d&&d.error==='clave'){dropClave();setAuth(false)}
      else if(d&&d.error==='Acción no reconocida'){$('sMes').textContent='El servidor todavía no tiene las salidas. Pega el Codigo.gs nuevo y haz Deploy.'}
      else{$('sMes').textContent='No se pudieron cargar las salidas.'}
    }).catch(function(){$('sMes').textContent='No se pudo cargar. Revisa tu conexión.'});
  }

  $('sGuardar').addEventListener('click',guardarSalida);
  document.querySelectorAll('input[name=sAp],input[name=sRub]').forEach(function(r){r.addEventListener('change',ajustarRubro)});

  S.sal={cargar:cargarSalidas};
})();
