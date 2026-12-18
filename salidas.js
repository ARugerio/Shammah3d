/* Pestana Salidas: dinero que sale y de que apartado (movida de index.html sin cambios de logica).
   Usa las ayudas compartidas de la pagina por medio de window.SHAMMAH. */
(function(){
  var S=window.SHAMMAH;
  if(!S||S.v!==1)return; // si la página y este archivo son de versiones distintas, no se registra (y la página avisa que recargues)
  var $=function(id){return document.getElementById(id)};
  var api=S.api,boton=S.boton,celda=S.celda,dropClave=S.dropClave,fechaCorta=S.fechaCorta,getClave=S.getClave,keepClave=S.keepClave,money=S.money,setAuth=S.setAuth,toast=S.toast;

  // ---------- Salidas ----------
  var AYUDA_AP={'Material y refacciones':'Filamento, boquillas, placas y repuestos.','Impuestos y redes':'Pagos de impuestos, comisiones y publicidad.',
                'Crecimiento':'Equipo, herramientas y la segunda impresora.','Libre':'Retiros personales.'};
  var NOMBRE_RUBRO={'Laser':'Láser'};
  // Si el selector sigue oculto (servidor viejo), no se manda rubro.
  function rubroSel(){var r=$('sRubBox').hidden?null:document.querySelector('input[name=sRub]:checked');return r?r.value:'General'}
  function guardarSalida(){
    var concepto=$('sConcepto').value.trim(),monto=parseFloat($('sMonto').value);
    if(!concepto){toast('Escribe qué se pagó');$('sConcepto').focus();return}
    if(!(monto>0)){toast('Escribe el monto');$('sMonto').focus();return}
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL){toast('El registro no está conectado todavía');return}
    var clave=getClave();if(!clave)return;
    var btn=$('sGuardar');btn.disabled=true;btn.textContent='Guardando…';
    api({accion:'salida',clave:clave,concepto:concepto,monto:monto,
      apartado:document.querySelector('input[name=sAp]:checked').value,metodo:document.querySelector('input[name=sMet]:checked').value,
      rubro:rubroSel()}).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);$('sConcepto').value='';$('sMonto').value='';toast('Salida '+d.folio+' registrada');cargarSalidas()}
      else if(d&&d.error==='clave'){dropClave();setAuth(false)}
      else if(d&&d.error==='bloqueado'){toast('Demasiados intentos fallidos. Revisa la clave e inténtalo de nuevo.')}
      else if(d&&d.error==='rubro_invalido'){toast('Elige un rubro de la lista')}
      else if(d&&d.error==='sin_hoja'){toast('Falta la pestaña de salidas. Corre prepararHojas.')}
      else if(d&&d.error==='Acción no reconocida'){toast('El servidor todavía no tiene las salidas. Pega el Codigo.gs nuevo.')}
      else{toast('No se pudo registrar la salida')}
    }).catch(function(){toast('No se pudo registrar. Revisa tu conexión.')})
      .then(function(){btn.disabled=false;btn.textContent='Registrar salida'});
  }

  function cargarSalidas(){
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL)return;
    var clave=getClave();if(!clave)return;
    api({accion:'salidas',clave:clave}).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){
        keepClave(clave);
        if(d.rubros&&S.rubrosListos)S.rubrosListos();
        $('sMes').textContent=d.mes>0?'Este mes han salido '+money(d.mes)+'.':'Este mes no ha salido dinero.';
        var ul=$('sLista');ul.textContent='';
        if(!d.salidas.length){var e=celda('li','empty','Todavía no hay salidas registradas.');e.style.borderBottom='0';ul.appendChild(e);return}
        d.salidas.forEach(function(x){
          var li=document.createElement('li');
          li.appendChild(celda('span','c',x.concepto));
          li.appendChild(celda('span','m',money(x.monto)));
          li.appendChild(celda('span','meta',[x.apartado,x.rubro&&(NOMBRE_RUBRO[x.rubro]||x.rubro),x.metodo,fechaCorta(x.fecha)].filter(Boolean).join(' · ')+' · '+x.folio));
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
  document.querySelectorAll('input[name=sAp]').forEach(function(r){r.addEventListener('change',function(){$('sApHint').textContent=AYUDA_AP[this.value]||''})});

  S.sal={cargar:cargarSalidas};
})();
