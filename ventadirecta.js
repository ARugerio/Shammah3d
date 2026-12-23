/* Pestana Venta directa: registrar algo vendido sin cotizar (movida de index.html sin cambios de logica).
   Usa las ayudas compartidas de la pagina por medio de window.SHAMMAH. */
(function(){
  var S=window.SHAMMAH;
  if(!S||S.v!==1)return; // si la página y este archivo son de versiones distintas, no se registra (y la página avisa que recargues)
  var $=function(id){return document.getElementById(id)};
  var api=S.api,cargarClientes=S.cargarClientes,dropClave=S.dropClave,getClave=S.getClave,keepClave=S.keepClave,toast=S.toast;

  // ---------- Venta directa ----------
  function negocioSel(){var r=document.querySelector('input[name=dNegocio]:checked');return r?r.value:'3D'}
  function sinGramos(){var n=negocioSel();return n==='Crochet'||n==='Laser'}
  function ajustarNegocio(){$('dGramosBox').hidden=sinGramos()}
  Array.prototype.forEach.call(document.querySelectorAll('input[name=dNegocio]'),function(r){r.addEventListener('change',ajustarNegocio)});
  ajustarNegocio();
  function guardarDirecta(){
    var desc=$('dDesc').value.trim(),monto=parseFloat($('dMonto').value),
        piezas=Number($('dPiezas').value===''?1:$('dPiezas').value),gramos=$('dGramos').value===''?0:Number($('dGramos').value);
    if(sinGramos()){gramos=0}
    if(!(piezas>=1)||piezas>10000||piezas!==Math.floor(piezas)){toast('Las piezas deben ser un número entero, de 1 a 10,000');$('dPiezas').focus();return}
    if(!(gramos>=0)||gramos>100000){toast('Los gramos van de 0 a 100,000');$('dGramos').focus();return}
    if(!desc){toast('Escribe qué se vendió');$('dDesc').focus();return}
    if(!(monto>0)){toast('Escribe el monto cobrado');$('dMonto').focus();return}
    var cliDir=$('dCliente').value.trim().replace(/\s+/g,' ');
    if(!$('dPagado').checked&&(!cliDir||/^cliente mostrador$/i.test(cliDir))){toast('Escribe el nombre de quien compró');$('dCliente').focus();return}
    var met=document.querySelector('input[name=dMetodo]:checked');
    if($('dPagado').checked&&!met){toast('Elige la forma de pago');$('dEfectivo').focus();return}
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL){toast('El registro no está conectado todavía');return}
    var clave=getClave();if(!clave)return;
    var btn=$('dGuardar');btn.disabled=true;btn.textContent='Guardando…';
    api({accion:'ventaDirecta',clave:clave,cliente:$('dCliente').value.trim()||'Cliente mostrador',descripcion:desc,piezas:piezas,monto:monto,gramos:gramos,
      negocio:negocioSel(),metodo:met?met.value:'',pagado:$('dPagado').checked,entregado:$('dEntregado').checked}).then(function(d){
      if(d&&d.exito){
        keepClave(clave);
        ['dCliente','dDesc','dMonto','dGramos'].forEach(function(id){$(id).value=''});
        $('dPiezas').value=1;if(met)met.checked=false;$('dPagado').checked=true;$('dEntregado').checked=true;cargarVentas();
        toast('Venta '+d.folio+' registrada');cargarClientes();
      }else if(d&&d.error==='clave'){dropClave();toast('Clave incorrecta. Inténtalo de nuevo.')}
      else if(d&&d.error==='bloqueado'){toast('Demasiados intentos fallidos. Revisa la clave e inténtalo de nuevo.')}
      else if(d&&d.error==='interno'){toast('Google falló y la venta no se guardó. Inténtalo de nuevo.')}
      else if(d&&d.error==='sin_hoja'){toast('Falta una pestaña en la hoja. Corre prepararHojas.')}
      else if(d&&d.error==='piezas_invalidas'){toast('Las piezas deben ser un número entero, de 1 a 10,000')}
      else if(d&&d.error==='gramos_invalidos'){toast('Los gramos van de 0 a 100,000')}
      else if(d&&d.error==='sin_nombre'){toast('Escribe el nombre de quien compró')}
      else{toast('No se pudo registrar la venta')}
    }).catch(function(){toast('No se pudo registrar. Revisa tu conexión.')})
      .then(function(){btn.disabled=false;btn.textContent='Registrar venta'});
  }

  // Últimas ventas: solo aparece si el servidor ya sabe anularlas.
  function cargarVentas(){
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL)return;
    var clave=getClave();if(!clave)return;
    api({accion:'ventas',clave:clave}).then(function(d){
      if(!S.auth()||!d||!d.exito)return;
      var ul=$('dLista');ul.textContent='';
      d.ventas.forEach(function(x){
        var li=document.createElement('li');
        li.appendChild(S.celda('span','c',x.cliente+' · '+x.detalle));
        li.appendChild(S.celda('span','m',S.money(x.total)));
        li.appendChild(S.celda('span','meta',[x.negocio==='Laser'?'Láser':x.negocio,x.metodo||'Sin pagar',S.fechaCorta(x.fecha),x.folio].filter(Boolean).join(' · ')));
        li.appendChild(S.boton('Anular','danger',function(){
          if(!confirm('¿Anular la venta '+x.folio+' de '+x.cliente+' por '+S.money(x.total)+'?\nSale de todas las cuentas.'))return;
          api({accion:'anularVenta',clave:clave,folio:x.folio}).then(function(r){
            if(r&&r.exito){toast('Venta anulada');cargarVentas()}
            else if(r&&r.error==='clave'){dropClave();toast('Clave incorrecta. Inténtalo de nuevo.')}
            else toast(r&&r.error==='con_cobro'?'Primero anula el pago en Cobranza.':'No se pudo anular');
          }).catch(function(){toast('Sin conexión.')});
        }));
        ul.appendChild(li);
      });
      $('dUltimas').hidden=!d.ventas.length;
    }).catch(function(){});
  }

  $('dGuardar').addEventListener('click',guardarDirecta);
  S.dir={cargar:cargarVentas};
})();
