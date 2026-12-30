/* Salidas, vista Compromisos: licencias y pagos a meses, con el aviso de lo que vence pronto.
   Usa las ayudas compartidas de la pagina por medio de window.SHAMMAH. */
(function(){
  var S=window.SHAMMAH;
  if(!S||S.v!==1)return; // si la página y este archivo son de versiones distintas, no se registra (y la página avisa que recargues)
  var $=function(id){return document.getElementById(id)};
  var api=S.api,boton=S.boton,celda=S.celda,dropClave=S.dropClave,getClave=S.getClave,keepClave=S.keepClave,money=S.money,setAuth=S.setAuth,toast=S.toast;

  var lics=null,planes=[],candidatas=[],hoy='',opciones={apartados:[],rubros:[],metodos:[]},ocupado=false,abierto='';
  var NOMBRE_RUBRO={'Laser':'Láser'};
  var ERRORES={licencia_invalida:'Revisa el nombre, la fecha y el apartado.',monto_invalido:'Escribe un costo válido.',vence_invalida:'La fecha de vencimiento debe ser después de la contratación.',
    salida_no_disponible:'Esa salida ya no se puede ligar.',sin_licencia:'No se encontró esa licencia.',ya_renovada:'Ya estaba renovada. Revisa la fecha.',no_se_renueva:'Es de un solo pago.',
    falta_apartado:'Elige de qué apartado sale.',plan_invalido:'Revisa los datos del plan.',sin_plan:'No se encontró ese plan.',terminado:'Este plan ya está pagado.',cancelado:'Este plan está cancelado.',
    sin_cuotas:'No hay cuotas del taller que deshacer.',sin_hoja:'Falta una hoja en el archivo.',en_proceso:'Se está guardando. Espera unos segundos y revisa antes de repetir.',
    bloqueado:'Demasiados intentos fallidos. Revisa la clave e inténtalo de nuevo.'};

  function fecha(iso){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));return m?new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'}):''}
  function dias(iso){return Math.round((Date.parse(iso+'T12:00:00Z')-Date.parse(hoy+'T12:00:00Z'))/86400000)}
  function cuando(n){return n<0?'venció hace '+(-n)+(n===-1?' día':' días'):n===0?'vence hoy':'vence en '+n+(n===1?' día':' días')}

  // ---------- guardar ----------
  function enviar(body,msg,listo){
    if(ocupado)return;
    var clave=getClave();if(!clave)return;
    ocupado=true;$('sCom').classList.add('ocupado');
    api(Object.assign({clave:clave},body)).then(function(d){
      if(!S.auth())return;
      if(d&&d.exito){keepClave(clave);if(listo)listo(d);toast(msg);S.sal.cargar()}
      else if(d&&d.error==='clave'){dropClave();setAuth(false)}
      else toast((d&&ERRORES[d.error])||'No se pudo guardar. Inténtalo de nuevo.');
    }).catch(function(){toast('No se pudo guardar. Revisa tu conexión.')})
      .then(function(){ocupado=false;$('sCom').classList.remove('ocupado')});
  }

  // ---------- calendario ----------
  // Archivo .ics con aviso 30 y 7 días antes (las mensuales solo 7): se abre en el calendario del teléfono o la computadora.
  function alCalendario(l){
    var txt=function(t){return String(t).replace(/\\/g,'\\\\').replace(/([,;])/g,'\\$1').replace(/\r?\n/g,'\\n')};
    var dia=l.vence.replace(/-/g,''),titulo=txt((l.auto?'Se cobra: ':'Vence: ')+l.nombre);
    var alarma=function(n){return['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+titulo,'TRIGGER:-P'+n+'D','END:VALARM']};
    var lineas=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//taller//licencias//ES','BEGIN:VEVENT','UID:'+l.folio+'-'+dia+'@licencias',
      'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''),'DTSTART;VALUE=DATE:'+dia,'SUMMARY:'+titulo]
      .concat(l.periodo==='Mensual'?[]:alarma(30),alarma(7),['END:VEVENT','END:VCALENDAR']);
    var url=URL.createObjectURL(new Blob([lineas.join('\r\n')],{type:'text/calendar'}));
    var a=document.createElement('a');a.href=url;a.download='vence-'+l.folio+'.ics';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url)},10000);
  }

  // ---------- piezas de formulario ----------
  function llenar(sel,lista,valor){
    sel.textContent='';
    lista.forEach(function(v){var o=celda('option','',NOMBRE_RUBRO[v]||v);o.value=v;sel.appendChild(o)});
    if(valor&&lista.indexOf(valor)>=0)sel.value=valor;
  }
  function apartadosUsables(){
    return opciones.apartados.filter(function(a){return a!=='De ahorros'&&!(a==='Impuestos y redes'&&opciones.apartados.indexOf('IVA')>=0)});
  }
  function campo(texto,control){var l=celda('label','f',texto);l.appendChild(control);return l}
  function entrada(tipo,valor){var i=document.createElement('input');i.type=tipo;if(valor!==undefined)i.value=valor;return i}

  // ---------- lista ----------
  function cargosProximos(){
    var t=0;
    (lics||[]).forEach(function(l){if(l.auto&&l.dias!==null&&l.dias>=0&&l.dias<=30)t+=l.costo});
    planes.forEach(function(p){if(p.toca&&dias(p.toca)<=30)t+=p.cuota});
    return t;
  }
  function dibujar(){
    if(!hoy)return;
    var ul=$('cLista');ul.textContent='';
    var filas=(lics||[]).map(function(l){return{orden:l.vence||'9999',li:filaLic(l)}})
      .concat(planes.map(function(p){return{orden:p.toca||(p.siguiente?'9998':'9999'),li:filaPlan(p)}}));
    filas.sort(function(a,b){return a.orden<b.orden?-1:a.orden>b.orden?1:0});
    filas.forEach(function(f){ul.appendChild(f.li)});
    if(!filas.length)ul.appendChild(celda('li','empty','Todavía no hay licencias ni pagos a meses.'));
    var t=cargosProximos();
    $('cTotal').textContent=t>0?'En los próximos 30 días se te cobran '+money(t)+'.':'En los próximos 30 días no hay cobros.';
    var n=(lics||[]).filter(function(l){return l.avisa}).length;
    $('sVista2Txt').textContent='Compromisos'+(n?' · '+n+' por vencer':'');
  }
  function base(titulo,monto,meta,aviso){
    var li=document.createElement('li');
    li.appendChild(celda('span','c',titulo));
    li.appendChild(celda('span','m',monto));
    li.appendChild(celda('span','meta',meta));
    if(aviso)li.appendChild(celda('span','aviso',aviso));
    var acc=celda('div','acc');li.appendChild(acc);
    return{li:li,acc:acc};
  }
  function filaLic(l){
    var meta=[l.periodo==='Única'?'Un solo pago':l.periodo,l.vence?'vence '+fecha(l.vence):'',l.alMes&&l.periodo!=='Mensual'?money(l.alMes)+' al mes':'',l.auto?'se renueva sola':''].filter(Boolean).join(' · ');
    var aviso=l.sinPago?'Su pago se anuló en Salidas.':l.avisa?cuando(l.dias).replace(/^./,function(c){return c.toUpperCase()}):'';
    var b=base(l.nombre,l.costo?money(l.costo):'—',meta,aviso);
    var caja=celda('div','com-extra');
    function abrir(que,llenaCaja){
      var clave=l.folio+que,estaba=caja.dataset.q===clave;
      caja.textContent='';caja.dataset.q=estaba?'':clave;abierto=caja.dataset.q;
      if(!estaba)llenaCaja(caja);
    }
    function detalle(c){
      c.appendChild(celda('p','',l.detalle||'Sin detalle todavía.'));
      c.appendChild(celda('p','meta',['Contratada '+fecha(l.desde),l.apartado,NOMBRE_RUBRO[l.rubro]||l.rubro,l.metodo,l.folio].filter(Boolean).join(' · ')));
    }
    function renovar(c){
      var monto=entrada('number',l.costo||'');monto.step='0.01';monto.min='0';
      // Si ya se cobró solo, el pago se propone con la fecha en que vencía, para que caiga en su mes.
      var f=entrada('date',l.auto&&l.vence&&l.vence<hoy?l.vence:hoy);f.max=hoy;
      var pago=document.createElement('select');
      [['nuevo','Registrarlo en Salidas'],['ninguno','Se pagó aparte: no cuenta como gasto']].forEach(function(o){var x=celda('option','',o[1]);x.value=o[0];pago.appendChild(x)});
      var ap=document.createElement('select');llenar(ap,apartadosUsables(),l.apartado);
      var met=document.createElement('select');llenar(met,opciones.metodos,l.metodo);
      var apL=campo('De qué apartado sale',ap),metL=campo('Cómo se pagó',met);
      pago.addEventListener('change',function(){apL.hidden=metL.hidden=pago.value!=='nuevo'});
      [campo('Cuánto costó esta vez',monto),campo('Qué día se pagó',f),campo('El gasto',pago),apL,metL].forEach(function(e){c.appendChild(e)});
      c.appendChild(boton('Guardar renovación','main',function(){
        enviar({accion:'licenciaRenovar',folio:l.folio,monto:parseFloat(monto.value),fecha:f.value,pago:pago.value,apartado:ap.value,metodo:met.value,vence:l.vence},'Licencia renovada');
      }));
    }
    function editar(c){
      var nom=entrada('text',l.nombre);nom.maxLength=80;
      var v=entrada('date',l.vence);
      var det=document.createElement('textarea');det.maxLength=300;det.rows=3;det.value=l.detalle;
      var auto=entrada('checkbox');auto.checked=l.auto;
      var autoL=celda('label','chk');autoL.appendChild(auto);autoL.appendChild(document.createTextNode(' Se renueva sola'));
      c.appendChild(campo('Nombre',nom));
      if(l.periodo!=='Única')c.appendChild(campo('Vence',v));
      c.appendChild(autoL);c.appendChild(campo('Detalle, sin contraseñas',det));
      c.appendChild(boton('Guardar cambios','main',function(){
        var body={accion:'licenciaEditar',folio:l.folio,nombre:nom.value.trim(),detalle:det.value,auto:auto.checked};
        if(l.periodo!=='Única'&&v.value&&v.value!==l.vence)body.vence=v.value;
        enviar(body,'Cambios guardados');
      }));
    }
    b.acc.appendChild(boton('Detalle','',function(){abrir('d',detalle)}));
    if(l.periodo!=='Única')b.acc.appendChild(boton('Renovar',l.avisa?'main':'',function(){abrir('r',renovar)}));
    if(l.vence)b.acc.appendChild(boton('Al calendario','',function(){alCalendario(l)}));
    b.acc.appendChild(boton('Editar','',function(){abrir('e',editar)}));
    b.acc.appendChild(boton('Quitar','danger',function(){
      if(!confirm('¿Quitar la licencia '+l.nombre+'?\nLo que ya pagaste se queda en Salidas.'))return;
      enviar({accion:'licenciaCancelar',folio:l.folio},'Licencia quitada');
    }));
    b.li.appendChild(caja);
    return b.li;
  }
  function filaPlan(p){
    var fin=p.estado==='Terminado'||!(p.siguiente>0);
    var meta=['Pago a meses','pagadas '+p.pagadas+' de '+p.cuotas,'saldo '+money(p.saldo),fin?'':p.toca?'toca '+fecha(p.toca):'sin fecha de cobro'].filter(Boolean).join(' · ');
    var b=base(p.nombre,fin?'Pagado':money(p.cuota),meta,p.ilegible?'Revisa este plan en la hoja.':p.toca&&dias(p.toca)<0?'Ya pasó su fecha de cobro.':'');
    if(p.ilegible)return b.li;
    if(!fin)b.acc.appendChild(boton('Registrar cuota','',function(){
      if(!confirm('¿Registrar la cuota '+p.siguiente+' de '+p.cuotas+' por '+money(p.cuota)+'?\nSe anota como gasto del taller.'))return;
      enviar({accion:'cuotaPagar',folio:p.folio,cuota:p.siguiente},'Cuota registrada');
    }));
    b.acc.appendChild(boton('Deshacer última cuota','',function(){
      if(!confirm('¿Deshacer la última cuota de '+p.nombre+'?\nLa salida se anula y se regresa el dinero a su apartado.'))return;
      enviar({accion:'cuotaDeshacer',folio:p.folio},'Cuota deshecha');
    }));
    b.acc.appendChild(boton('Cancelar plan','danger',function(){
      if(!confirm('¿Cancelar el plan '+p.nombre+'?\nDeja de salir aquí. Las cuotas que ya registraste se quedan en Salidas.'))return;
      enviar({accion:'pmCancelar',folio:p.folio},'Plan cancelado');
    }));
    return b.li;
  }

  // ---------- altas ----------
  function ajustarLic(){
    var pago=$('lPago').value;
    $('lGasto').hidden=pago!=='nuevo';$('lLigarBox').hidden=pago!=='ligar';$('lMontoBox').hidden=pago==='ligar';
    $('lVenceBox').hidden=$('lPeriodo').value==='Única';
  }
  function abrirForm(id){
    ['fLic','fPlan'].forEach(function(f){$(f).hidden=f!==id});
    if(!id)return;
    if(id==='fLic'){
      $('lDesde').value=$('lDesde').value||hoy;$('lDesde').max=hoy;
      llenar($('lMet'),opciones.metodos,$('lMet').value);llenar($('lRub'),opciones.rubros,$('lRub').value||'General');llenar($('lAp'),apartadosUsables(),$('lAp').value);
      var sel=$('lSalida');sel.textContent='';
      candidatas.forEach(function(c){var o=celda('option','',fecha(String(c.fecha).slice(0,10))+' · '+c.concepto+' · '+money(c.monto));o.value=c.folio;sel.appendChild(o)});
      if(!candidatas.length){var o=celda('option','','No hay salidas para ligar');o.value='';sel.appendChild(o)}
      ajustarLic();
    }else{
      llenar($('mMet'),opciones.metodos,$('mMet').value);llenar($('mRub'),opciones.rubros,$('mRub').value||'3D');llenar($('mAp'),apartadosUsables(),$('mAp').value);
    }
    $(id).scrollIntoView({block:'nearest'});
  }
  $('cNuevaLic').addEventListener('click',function(){abrirForm('fLic')});
  $('cNuevoPlan').addEventListener('click',function(){abrirForm('fPlan')});
  $('lCerrar').addEventListener('click',function(){abrirForm('')});
  $('mCerrar').addEventListener('click',function(){abrirForm('')});
  $('lPago').addEventListener('change',ajustarLic);
  $('lPeriodo').addEventListener('change',ajustarLic);
  $('lGuardar').addEventListener('click',function(){
    var pago=$('lPago').value,nombre=$('lNombre').value.trim();
    if(!nombre){toast('Escribe el nombre');$('lNombre').focus();return}
    if(pago!=='ligar'&&!(parseFloat($('lMonto').value)>0)){toast('Escribe el costo');$('lMonto').focus();return}
    if(pago==='ligar'&&!$('lSalida').value){toast('No hay una salida que ligar');return}
    enviar({accion:'licenciaGuardar',nombre:nombre,periodo:$('lPeriodo').value,desde:$('lDesde').value,vence:$('lPeriodo').value==='Única'?'':$('lVence').value,
      auto:$('lAuto').checked,pago:pago,folioSalida:$('lSalida').value,monto:parseFloat($('lMonto').value)||0,metodo:$('lMet').value,rubro:$('lRub').value,apartado:$('lAp').value,
      detalle:$('lDetalle').value},'Licencia guardada',function(){$('fLic').reset();abrirForm('')});
  });
  $('mGuardar').addEventListener('click',function(){
    var nombre=$('mNombre').value.trim();
    if(!nombre){toast('Escribe qué se compró');$('mNombre').focus();return}
    if(!$('mPrimer').value){toast('Elige la fecha del próximo cobro');$('mPrimer').focus();return}
    enviar({accion:'pmGuardar',nombre:nombre,total:parseFloat($('mTotal').value),cuotas:Number($('mCuotas').value),previas:Number($('mPrevias').value)||0,primer:$('mPrimer').value,
      metodo:$('mMet').value,rubro:$('mRub').value,apartado:$('mAp').value},'Plan guardado',function(){$('fPlan').reset();abrirForm('')});
  });

  // ---------- avisos en todas las pestañas, por etapas ----------
  // Por vencer: franja y número en Salidas. Cobro automático a 7 días o menos: además botón flotante y ventana.
  var SVG_CAMPANA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/></svg>';
  var lista=[],esperando=false;

  var flota=celda('button','lic-flota','');flota.type='button';flota.hidden=true;
  flota.innerHTML=SVG_CAMPANA;var flotaTxt=celda('span','','');flota.appendChild(flotaTxt);document.body.appendChild(flota);

  var modal=document.createElement('dialog');modal.id='licModal';modal.setAttribute('aria-labelledby','licTitulo');
  var mEtiqueta=celda('p','lic-etiqueta','Cobro automático'),mTitulo=celda('h2','',''),mTxt=celda('p','',''),
      mNota=celda('p','lic-nota','Si no lo quieren, cancélenlo con el proveedor antes de la fecha. Esta página no detiene el cobro.'),
      mBotones=celda('div','dz-btns',''),mVer=celda('button','btn','Ver qué hacer'),mDejar=celda('button','btn ghost','Ya sé, lo dejo');
  mTitulo.id='licTitulo';mVer.type=mDejar.type='button';mVer.autofocus=true;
  mBotones.appendChild(mVer);mBotones.appendChild(mDejar);
  [mEtiqueta,mTitulo,mTxt,mNota,mBotones].forEach(function(e){modal.appendChild(e)});
  document.body.appendChild(modal);

  var globo=celda('span','lic-globo','');globo.hidden=true;
  var tabSal=document.querySelector('.nav button[data-v=sal]');if(tabSal)tabSal.appendChild(globo);

  function guardado(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function guardar(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function diaLocal(){var d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
  function callados(){try{var a=JSON.parse(guardado('shammah_lic_ok'));return Array.isArray(a)?a:[]}catch(e){return[]}}
  function llave(v){return v.folio+'|'+v.vence}
  function enDias(n){return n+(n===1?' día':' días')}
  function corto(v){
    if(v.auto)return v.dias<0?'Ya se cobró: regístralo':v.dias===0?'Se cobra hoy':'Cobro en '+enDias(v.dias);
    return v.dias<0?'Ya venció':v.dias===0?'Vence hoy':'Vence en '+enDias(v.dias);
  }
  // Solo estos ameritan botón y ventana: se cobran solos y están a una semana o ya pasaron.
  function fuertes(){return lista.filter(function(v){return v.auto&&v.dias<=7})}

  function irACompromisos(){
    var b=document.querySelector('.nav button[data-v=sal]');if(b)b.click();
    S.sal.vista('com');window.scrollTo(0,0);
  }
  function ventana(){
    var dz=$('dzModal');
    var ocultos=callados(),quedan=fuertes().filter(function(v){return v.dias>=0&&ocultos.indexOf(llave(v))<0});
    if(!S.auth()||!quedan.length||modal.open||typeof modal.showModal!=='function'||guardado('shammah_lic_dia')===diaLocal())return;
    // Si la ventana del diezmo está abierta, se espera a que la cierren: nunca dos encimadas.
    if(dz&&dz.open){
      if(!esperando){esperando=true;dz.addEventListener('close',function(){esperando=false;ventana()},{once:true})}
      return;
    }
    var v=quedan[0];
    mTitulo.textContent=v.dias===0?'Se cobra solo hoy':'Se cobra solo en '+enDias(v.dias);
    mTxt.textContent=v.nombre+(v.monto?' · '+money(v.monto):'')+(quedan.length>1?'. Hay '+(quedan.length-1)+' más en Compromisos.':'');
    modal.dataset.llaves=JSON.stringify(quedan.map(llave));
    guardar('shammah_lic_dia',diaLocal());
    modal.showModal();
  }

  // Recibe lo del panel (monto) o las licencias completas (costo) y pinta franja, número y botón.
  function avisos(vencen,conVentana){
    lista=S.auth()&&vencen?vencen.map(function(v){return{folio:v.folio,nombre:v.nombre,vence:v.vence,dias:v.dias,auto:!!v.auto,monto:v.monto!==undefined?v.monto:v.costo}})
      .sort(function(a,b){return a.dias-b.dias}):[];
    var box=$('licFranja'),urgentes=fuertes(),n=lista.length;
    box.hidden=!n;
    if(n){
      var v=lista.filter(function(x){return x.auto})[0]||lista[0];
      box.classList.toggle('lic-roja',v.auto);
      $('licFranjaTxt').textContent=(v.auto?'Cobro automático. ':'')+v.nombre+': '+corto(v).replace(/^./,function(c){return c.toLowerCase()})+(v.monto?' · '+money(v.monto):'')+(n>1?' (y '+(n-1)+' más)':'');
    }
    globo.hidden=!n;globo.textContent=n||'';
    if(tabSal)tabSal.title=n?n+' por vencer':'';
    flota.hidden=!urgentes.length;
    document.body.classList.toggle('hay-cobro',!!urgentes.length);
    if(urgentes.length)flotaTxt.textContent=corto(urgentes[0])+(urgentes.length>1?' (+'+(urgentes.length-1)+')':'');
    if(!urgentes.length&&modal.open)modal.close();
    if(conVentana)ventana();
  }
  function franja(vencen){avisos(vencen,true)}

  $('licFranjaBtn').addEventListener('click',irACompromisos);
  flota.addEventListener('click',irACompromisos);
  mVer.addEventListener('click',function(){modal.close();irACompromisos()});
  mDejar.addEventListener('click',function(){
    var nuevas=[];try{nuevas=JSON.parse(modal.dataset.llaves)||[]}catch(e){}
    guardar('shammah_lic_ok',JSON.stringify(callados().concat(nuevas).slice(-50)));
    modal.close();
  });
  // Al salir (o si la clave deja de servir) se quitan todos.
  new MutationObserver(function(){if(document.body.dataset.auth!=='1')avisos([])}).observe(document.body,{attributes:true,attributeFilter:['data-auth']});

  // Lo llama salidas.js cada vez que carga: trae las opciones de gasto y de ahí se piden licencias y planes.
  function cargar(dSal){
    var clave=getClave();if(!clave)return;
    if(dSal){opciones={apartados:dSal.apartados||[],rubros:dSal.rubros||[],metodos:dSal.metodos||[]}}
    Promise.all([api({accion:'licencias',clave:clave}),api({accion:'pagosMeses',clave:clave})]).then(function(r){
      if(!S.auth())return;
      var l=r[0],p=r[1];
      planes=p&&p.exito&&Array.isArray(p.planes)?p.planes:[];
      if(!(l&&l.exito)){
        lics=null;hoy='';
        $('cMsg').textContent=l&&l.error==='Acción no reconocida'?'El servidor todavía no tiene las licencias. Pega el Codigo.gs nuevo y haz Deploy.':'No se pudieron cargar las licencias.';
        $('cLista').textContent='';$('cTotal').textContent='';
        return;
      }
      $('cMsg').textContent='';
      lics=l.licencias;candidatas=l.candidatas||[];hoy=l.hoy;
      dibujar();
      avisos(lics.filter(function(x){return x.avisa}),false);
    }).catch(function(){$('cMsg').textContent='No se pudo cargar. Revisa tu conexión.'});
  }

  S.com={cargar:cargar,franja:franja};
})();
