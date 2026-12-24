/* Pestana Cobranza: quien debe, que pidio y que ha pagado (movida de index.html sin cambios de logica).
   Usa las ayudas compartidas de la pagina por medio de window.SHAMMAH. */
(function(){
  var S=window.SHAMMAH;
  if(!S||S.v!==1)return; // si la página y este archivo son de versiones distintas, no se registra (y la página avisa que recargues)
  var $=function(id){return document.getElementById(id)};
  var api=S.api,boton=S.boton,celda=S.celda,money=S.money,fechaCorta=S.fechaCorta,cargarClientes=S.cargarClientes,
      dropClave=S.dropClave,getClave=S.getClave,keepClave=S.keepClave,setAuth=S.setAuth,toast=S.toast;

  // ---------- Cobranza ----------
  var COB_PRE='';
  function cobError(d){
    if(d&&d.error==='clave'){dropClave();setAuth(false)}
    else if(d&&d.error==='sin_hoja')toast('Falta una pestaña en la hoja (Cobranza o Abonos). Corre prepararHojas.');
    else if(d&&d.error==='anulacion_incompleta'){toast('No se pudo anular todo el pago; una parte ya se regresó. Vuelve a anularlo, es seguro repetirlo.');cargarCobranza()}
    else if(d&&d.error==='pagado')toast('Ese pedido ya tiene pagos. Anula primero el pago.');
    else if(d&&d.error==='interno'){toast('Google falló a la mitad; no se guardó nada. Intenta de nuevo.');cargarCobranza()}
    else if(d&&d.error==='sin_deuda')toast('Esa persona no tiene nada que pagar.');
    else if(d&&d.error==='excede')toast('Esa persona solo debe '+money(d.saldo)+'.');
    else if(d&&d.error==='cobrado')toast('Ya tiene cobros. Anula primero el pago.');
    else if(d&&d.error==='menor_abonado')toast('Ese precio queda por debajo de lo ya cobrado ('+money(d.abonado)+').');
    else if(d&&d.error==='asignado')toast('Ya asignaste '+money(d.asignado)+' en Cobranza a ese pedido; quítalo primero.');
    else if(d&&d.error==='cerrado')toast('Ese pedido ya está entregado y pagado; no se edita.');
    else if(d&&d.error==='nombre_invalido')toast('Escribe un nombre válido: no puede quedar vacío ni ser "Cliente mostrador".');
    else if(d&&d.error==='no_existe')toast('Ese nombre ya no existe. Toca Actualizar.');
    else if(d&&d.error==='multilinea')toast('Ese pedido tiene varias partidas; edítalo desde Pedidos.');
    else if(d&&d.error==='Acción no reconocida')toast('El servidor todavía no tiene la cobranza. Pega el Codigo.gs nuevo y haz Deploy.');
    else toast('No se pudo hacer el cambio.');
  }
  function accionCobranza(body,msg){
    var clave=getClave();if(!clave)return;
    api(Object.assign({clave:clave},body)).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);if(msg)toast(msg);cargarCobranza()}
      else cobError(d);
    }).catch(function(){toast('Sin conexión.')});
  }
  function abrirFormCobranza(){
    $('cobForm').hidden=false;
    $('cbPersona').focus();
  }
  function guardarCargo(){
    var persona=$('cbPersona').value.trim(),concepto=$('cbConcepto').value.trim(),monto=parseFloat($('cbMonto').value);
    if(!persona){toast('Escribe quién debe');$('cbPersona').focus();return}
    if(!concepto){toast('Escribe por qué');$('cbConcepto').focus();return}
    if(!(monto>0)){toast('Escribe cuánto debe');$('cbMonto').focus();return}
    var clave=getClave();if(!clave)return;
    var btn=$('cbGuardar');btn.disabled=true;
    api({accion:'cargo',clave:clave,persona:persona,concepto:concepto,monto:monto}).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);toast('Anotado: '+d.persona+' debe '+money(monto));
        ['cbPersona','cbConcepto','cbMonto'].forEach(function(id){$(id).value=''});$('cobForm').hidden=true;cargarCobranza();cargarClientes()}
      else cobError(d);
    }).catch(function(){toast('Sin conexión.')}).then(function(){btn.disabled=false});
  }
  function formPago(o,host){
    host.textContent='';host.className='abono-form';
    var m=document.createElement('input');m.type='number';m.step='0.01';m.min='0';m.inputMode='decimal';m.value=o.debe;
    var quien=document.createElement('input');quien.type='text';quien.placeholder='¿Quién pagó? (si es otra persona)';quien.setAttribute('list','listaClientes');quien.autocomplete='off';quien.className='quien';
    var sel=document.createElement('select');[['','¿Cómo pagó?']].concat((S.formas||[{v:'Efectivo',t:'Efectivo'},{v:'Transferencia',t:'Transferencia'}]).map(function(f){return[f.v,f.t]})).forEach(function(t){var op=document.createElement('option');op.value=t[0];op.textContent=t[1];sel.appendChild(op)});
    host.appendChild(celda('span','lbl','¿Cuánto pagó?'));host.appendChild(m);host.appendChild(sel);host.appendChild(quien);
    host.appendChild(boton('Todo ('+money(o.debe)+')','',function(){m.value=o.debe}));
    host.appendChild(boton('Guardar pago','main',function(){
      var v=parseFloat(m.value);
      if(!(v>0)){toast('Escribe cuánto pagó.');return}
      if(v>o.debe+0.005){toast('Solo debe '+money(o.debe)+'.');return}
      if(!sel.value){toast('Elige cómo pagó.');sel.focus();return}
      accionCobranza({accion:'cobrar',persona:o.persona,monto:v,metodo:sel.value,quien:quien.value.trim(),negocio:o.negocio||''},'Pago de '+o.persona+' guardado');
    }));
    host.hidden=false;m.focus();m.select();
  }
  function formEditar(it,host){
    host.textContent='';host.className='cob-edit';
    var pz=Math.max(1,it.piezas||1),conPrecio=it.negocio==='3D';
    var d=document.createElement('input');d.type='text';d.maxLength=200;d.value=it.descEditable||'';
    var m=document.createElement('input');m.type='number';m.step='0.01';m.min='0';m.inputMode='decimal';m.value=Math.round(it.total/pz*100)/100;
    var res=celda('span','lbl','');
    var act=function(){var v=parseFloat(m.value);res.textContent=v>0?'Total nuevo: '+money(Math.round(v*pz*100)/100)+' (antes '+money(it.total)+')':''};
    m.addEventListener('input',act);act();
    host.appendChild(celda('span','lbl','Qué se vendió:'));host.appendChild(d);
    if(conPrecio){host.appendChild(celda('span','lbl','Precio por pieza ('+pz+(pz===1?' pieza':' piezas')+'):'));host.appendChild(m);host.appendChild(res)}
    var gb=boton('Guardar cambios','main',function(){
      var nd=d.value.trim(),np=conPrecio?parseFloat(m.value):NaN;
      if(!nd){toast('Escribe qué se vendió.');return}
      if(conPrecio&&!(np>0)){toast('Escribe el precio por pieza.');return}
      var cambiaD=nd!==(it.descEditable||''),cambiaP=conPrecio&&Math.abs(np-it.total/pz)>0.004;
      if(!cambiaD&&!cambiaP){host.hidden=true;return}
      var nuevo=cambiaP?Math.round(np*pz*100)/100:it.total;
      if(!confirm('¿Guardar los cambios del pedido '+it.folio+'?'+(cambiaP?'\nEl total pasa de '+money(it.total)+' a '+money(nuevo)+'.':'')))return;
      var clave=getClave();if(!clave)return;
      gb.disabled=true;
      var p=cambiaD?api({accion:'editarDescripcion',clave:clave,folio:it.folio,descripcion:nd}):Promise.resolve({exito:true});
      p.then(function(r){
        if(!r||!r.exito||!cambiaP)return r;
        return api({accion:'cambiarPrecio',clave:clave,folio:it.folio,precio:np});
      }).then(function(r){
        gb.disabled=false;if(!S.auth())return;
        if(r&&r.exito){keepClave(clave);toast('Pedido '+it.folio+' actualizado');cargarCobranza()}
        else{cobError(r);if(cambiaD)cargarCobranza()}
      }).catch(function(){gb.disabled=false;toast('Sin conexión. Revisa el pedido antes de repetir.')});
    });
    host.appendChild(gb);
    host.hidden=false;d.focus();
  }
  // Mensaje listo para pegar en WhatsApp: solo lo que debe. Los datos de pago vienen del servidor (privados), no de esta pagina.
  function copiarTexto(t){
    if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);
    return new Promise(function(ok,no){
      var a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;opacity:0';
      document.body.appendChild(a);a.select();
      var r=false;try{r=document.execCommand('copy')}catch(e){}
      document.body.removeChild(a);r?ok():no();
    });
  }
  // Para el cliente solo va "N pz · Pieza": sin filamento, gramos ni tiempo (eso es interno).
  function sinInterno(l){
    var m=String(l).match(/^(.*?) \((?:[^()]|\([^()]*\))*\) · (?:sin gramos ni tiempo|[\d.,]+ g · [^—]*|[\d.]+ placas? · [^—]*)(?: — .*)?$/);
    return m?m[1]:String(l);
  }
  function nombrePedido(it){
    return (it.lineas&&it.lineas.length>1?it.lineas:[it.detalle]).map(sinInterno).join(' + ');
  }
  // De que negocio es cada pedido. Las deudas sueltas no lo guardan, por eso no llevan etiqueta.
  function etiqueta(it){
    if(it.tipo!=='pedido')return'';
    return it.negocio==='Laser'?'Láser':it.negocio==='Crochet'?'Crochet':'3D';
  }
  function textoCuenta(o,datosPago){
    var nombre=String(o.persona).trim().split(/\s+/)[0];
    var L=['Hola '+nombre+', te comparto tu cuenta con SHAMMAH CREA 3D:',''];
    o.items.forEach(function(it){
      if(!(it.saldo>0.005))return;
      var f=fechaCorta(it.fecha);
      var neg=etiqueta(it);
      L.push('• '+(f?f+' · ':'')+(neg?neg+' · ':'')+nombrePedido(it)+' · '+money(it.saldo));
    });
    L.push('','Total por pagar: '+money(o.debe));
    if(datosPago)L.push('','Datos para transferencia:',datosPago);
    return L.join('\n');
  }
  function copiarCuenta(o){
    var dp=COB_DATA&&COB_DATA.datosPago?COB_DATA.datosPago:'';
    copiarTexto(textoCuenta(o,dp)).then(function(){
      toast(dp?'Copiado. Pégalo en WhatsApp.':'Copiado, pero sin datos bancarios: faltan en Apps Script (DATOS_PAGO).');
    }).catch(function(){toast('No se pudo copiar. Inténtalo otra vez.')});
  }
  function formRenombrar(o,host){
    host.textContent='';host.className='cob-edit';
    var n=document.createElement('input');n.type='text';n.maxLength=80;n.value=o.persona;n.setAttribute('list','listaClientes');n.autocomplete='off';
    host.appendChild(celda('span','lbl','Nombre correcto:'));host.appendChild(n);
    host.appendChild(celda('span','lbl','Se cambia en todos sus pedidos, pagos y cotizaciones. Si ese nombre ya existe, las dos personas se unen en una.'));
    var gb=boton('Guardar nombre','main',function(){
      var nuevo=n.value.trim();
      if(!nuevo){toast('Escribe el nombre.');return}
      if(nuevo===o.persona){host.hidden=true;return}
      var kn=normBusca(nuevo),ko=normBusca(o.persona),existe=false;
      if(kn!==ko){
        ((COB_DATA&&COB_DATA.personas)||[]).forEach(function(p){if(normBusca(p.persona)===kn)existe=true});
        [].forEach.call($('listaClientes').options,function(op){if(normBusca(op.value)===kn)existe=true});
      }
      if(!confirm(existe?'"'+nuevo+'" ya existe. ¿Unir a "'+o.persona+'" con esa persona? Sus deudas y pagos quedarán juntos.':'¿Cambiar "'+o.persona+'" por "'+nuevo+'" en todo el sistema?'))return;
      var clave=getClave();if(!clave)return;
      gb.disabled=true;
      api({accion:'renombrarPersona',clave:clave,de:o.persona,a:nuevo}).then(function(d){
        gb.disabled=false;if(!S.auth())return;
        if(d&&d.exito){keepClave(clave);toast(d.unidas?'Listo: se unieron en "'+d.nombre+'"':'Listo: ahora es "'+d.nombre+'"');$('cobBuscar').value=d.nombre;cargarCobranza();cargarClientes()}
        else cobError(d);
      }).catch(function(){gb.disabled=false;toast('Sin conexión. Toca Actualizar y revisa antes de repetir.')});
    });
    host.appendChild(gb);
    host.hidden=false;n.focus();n.select();
  }
  function historial(o,host){
    host.textContent='';host.className='cob-hist';
    host.appendChild(celda('h3','','Lo que debe'));
    var u1=document.createElement('ul');
    if(!o.items.length)u1.appendChild(celda('li','empty','No debe nada.'));
    o.items.forEach(function(it){
      var li=document.createElement('li');
      var t=celda('span','');
      if(it.tipo==='pedido'){
        t.appendChild(celda('b','','Pedido '+it.folio));
        t.appendChild(document.createTextNode(' · '+etiqueta(it)));
        var varias=it.lineas&&it.lineas.length>1;
        t.appendChild(document.createTextNode(' · '+(varias?it.lineas.length+' partidas':it.detalle)+' · total '+money(it.total)+' · '+fechaCorta(it.fecha)));
        if(varias){
          var pl=document.createElement('ul');pl.className='cob-partidas';
          it.lineas.forEach(function(x){pl.appendChild(celda('li','',x))});
          t.appendChild(pl);
        }
      }else{
        t.appendChild(celda('b','',it.detalle));
        t.appendChild(document.createTextNode(' · '+money(it.total)+' · '+fechaCorta(it.fecha)+' · deuda suelta'));
      }
      li.appendChild(t);
      li.appendChild(celda('span','chip2 warn','Falta '+money(it.saldo)));
      if(it.tipo==='pedido'&&it.descEditable!==null&&it.descEditable!==undefined){
        var eh=document.createElement('div');eh.hidden=true;
        li.appendChild(boton('Editar','',function(){if(eh.hidden)formEditar(it,eh);else eh.hidden=true}));
        li.appendChild(eh);
      }
      // Una venta o pedido que se capturó de más: se descarta igual que desde Pedidos. Solo si no tiene pagos
      // (si ya pagó algo, primero se anula ese pago abajo, en "Lo que ha pagado").
      if(it.tipo==='pedido'&&(Number(it.total)||0)-it.saldo<=0.005)li.appendChild(boton('Quitar','danger',function(){
        if(confirm('¿Seguro que quieres quitar el pedido '+it.folio+' ('+(it.lineas&&it.lineas.length>1?it.lineas.length+' partidas':it.detalle)+', '+money(it.total)+') de '+o.persona+'?\n\nSale de Pedidos y de las cuentas. Si te equivocas, se restaura en la hoja cambiando su Estado.'))accionCobranza({accion:'actualizar',folio:it.folio,campo:'estado',valor:'Descartado'},'Pedido quitado');
      }));
      if(it.tipo==='suelta'&&it.cobrado<=0.005)li.appendChild(boton('Quitar','danger',function(){
        if(confirm('¿Quitar "'+it.detalle+'" ('+money(it.total)+') de la cuenta de '+o.persona+'?'))accionCobranza({accion:'anularCargo',folio:it.folio},'Quitado');
      }));
      u1.appendChild(li);
    });
    host.appendChild(u1);
    host.appendChild(celda('h3','','Lo que ha pagado'));
    var u2=document.createElement('ul');
    if(!o.pagos.length)u2.appendChild(celda('li','empty','Todavía no ha pagado nada.'));
    o.pagos.forEach(function(g){
      var li=document.createElement('li');
      li.appendChild(celda('span','',money(g.monto)+' · '+g.metodo+' · '+fechaCorta(g.fecha)));
      li.appendChild(boton('Anular pago','danger',function(){
        if(confirm('¿Anular el pago de '+money(g.monto)+' de '+o.persona+'? La deuda vuelve a subir.'))accionCobranza({accion:'anularPago',folio:g.folio},'Pago anulado');
      }));
      u2.appendChild(li);
    });
    host.appendChild(u2);
  }
  var COB_NEG='Todo',COB_DATA=null;
  function renderCobranza(d){ COB_DATA=d; pintarCobranza(); }
  function pintarCobranza(){
    var d=COB_DATA; if(!d)return;
    var lista=[], total=0;
    d.personas.forEach(function(o){
      var its=o.items.filter(function(i){return COB_NEG==='Todo'||i.negocio===COB_NEG});
      if(COB_NEG!=='Todo'&&!its.length)return;
      var debe=Math.round(its.reduce(function(a,i){return a+i.saldo},0)*100)/100;
      total+=Math.max(0,debe);
      lista.push({persona:o.persona,debe:debe,items:its,pagos:o.pagos,negocio:COB_NEG==='Todo'?'':COB_NEG});
    });
    var con=lista.filter(function(o){return o.debe>0.005});
    $('cobTotal').textContent=money(Math.round(total*100)/100);$('cobN').textContent=con.length;
    var q=normBusca($('cobBuscar').value);
    if(q)lista=lista.filter(function(o){return normBusca(o.persona).indexOf(q)>=0});
    var ul=$('cobLista');ul.textContent='';
    var msg=d.personas.length?'':'Todavía no hay nada que cobrar. Los pedidos sin pagar aparecen aquí solos.';
    if(q&&!lista.length)msg='Nadie coincide con "'+$('cobBuscar').value.trim()+'".';
    if(d.viejas)msg=(msg?msg+' ':'')+d.viejas+(d.viejas===1?' deuda vieja necesita revisión.':' deudas viejas necesitan revisión.');
    $('cobMsg').textContent=msg;
    lista.forEach(function(o){
      var li=document.createElement('li');li.className='cob-p'+(o.debe>0.005?'':' al-corriente');
      var top=celda('div','it-top');top.appendChild(celda('b','',o.persona));
      top.appendChild(celda('span','it-m',o.debe>0.005?money(o.debe):'Al corriente'));li.appendChild(top);
      var np=o.items.filter(function(i){return i.tipo==='pedido'}).length, ns=o.items.length-np;
      var resumen=np?np+(np===1?' pedido':' pedidos'):'';
      if(ns)resumen+=(resumen?' y ':'')+ns+(ns===1?' deuda suelta':' deudas sueltas');
      li.appendChild(celda('div','it-meta',o.debe>0.005?'Debe '+resumen+(o.negocio?' ('+(o.negocio==='Laser'?'Láser':o.negocio)+')':'')+'. Lo que pague se reparte del más antiguo al más nuevo.':'No debe nada.'));
      var act=celda('div','it-act');
      var fh=document.createElement('div');fh.hidden=true;
      var rh=document.createElement('div');rh.hidden=true;
      var hh=document.createElement('div');
      if(o.debe>0.005)act.appendChild(boton('Me pagó','main',function(){if(fh.hidden)formPago(o,fh);else fh.hidden=true}));
      if(o.debe>0.005)act.appendChild(boton('Copiar cuenta','',function(){copiarCuenta(o)}));
      act.appendChild(boton('Ver historial','',function(){if(hh.dataset.abierto==='1'){hh.textContent='';hh.dataset.abierto='0'}else{hh.dataset.abierto='1';historial(o,hh)}}));
      if(normBusca(o.persona)!=='cliente mostrador')act.appendChild(boton('Renombrar','',function(){if(rh.hidden)formRenombrar(o,rh);else rh.hidden=true}));
      li.appendChild(act);li.appendChild(fh);li.appendChild(rh);li.appendChild(hh);ul.appendChild(li);
      if(q&&lista.length===1){hh.dataset.abierto='1';historial(o,hh)}
    });
  }
  function normBusca(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
  function cargarCobranza(){
    if(typeof WEB_APP_URL==='undefined'||!WEB_APP_URL)return;
    var clave=getClave();if(!clave)return;
    $('cobMsg').textContent='Cargando…';
    api({accion:'cobranza',clave:clave}).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);renderCobranza(d)}
      else if(d&&d.error==='clave'){dropClave();setAuth(false)}
      else if(d&&d.error==='Acción no reconocida')$('cobMsg').textContent='El servidor todavía no tiene la cobranza. Pega el Codigo.gs nuevo y haz Deploy.';
      else $('cobMsg').textContent='No se pudo cargar la cobranza.';
    }).catch(function(){$('cobMsg').textContent='No se pudo cargar. Revisa tu conexión.'});
  }

  $('cobNuevo').addEventListener('click',function(){var f=$('cobForm');if(f.hidden)abrirFormCobranza();else f.hidden=true});
  document.querySelectorAll('input[name=cobNeg]').forEach(function(r){r.addEventListener('change',function(){COB_NEG=r.value;pintarCobranza()})});
  $('cbCancelar').addEventListener('click',function(){$('cobForm').hidden=true});
  $('cbGuardar').addEventListener('click',guardarCargo);
  $('cobRef').addEventListener('click',cargarCobranza);
  $('cobBuscar').addEventListener('input',pintarCobranza);

  S.cob={cargar:cargarCobranza};
})();
