/* Diezmo: franja en todas las pestañas y ventana que se abre una vez por carga de página.
   Usa las ayudas compartidas de la pagina por medio de window.SHAMMAH. */
(function(){
  var S=window.SHAMMAH;
  if(!S||S.v!==1)return; // si la página y este archivo son de versiones distintas, no se registra (y la página avisa que recargues)
  var $=function(id){return document.getElementById(id)};
  var api=S.api,dropClave=S.dropClave,getClave=S.getClave,money=S.money,toast=S.toast;
  var MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var aviso=null,abierta=false,guardando=false;

  function mesTxt(m){
    var p=String(m).split('-'),n=Number(p[1]);
    return n>=1&&n<=12?MESES[n-1]+' de '+p[0]:String(m);
  }
  function ocultar(){
    $('dzFranja').hidden=true;
    var d=$('dzModal');
    if(d.open)d.close();
  }
  function pintar(z){
    if(!z||!z.aviso||!S.auth()){aviso=null;ocultar();return}
    var a=z.aviso;
    aviso={mes:String(a.mes),cobrado:Number(a.cobrado)||0,monto:Number(a.monto)||0};
    $('dzFranjaTxt').textContent='Diezmo de '+mesTxt(aviso.mes)+': '+money(aviso.monto);
    $('dzTxt').textContent='Tu diezmo de '+mesTxt(aviso.mes)+': '+money(aviso.monto)+' (10% de '+money(aviso.cobrado)+' cobrado)';
    $('dzFranja').hidden=false;
    var d=$('dzModal');
    if(!abierta&&!d.open&&typeof d.showModal==='function'){abierta=true;d.showModal()}
  }
  // El toast queda detrás de la ventana modal: se cierra antes de avisar. La franja se queda para reintentar.
  function cerrarVentana(){var d=$('dzModal');if(d.open)d.close()}
  function apartar(){
    if(!aviso||guardando)return;
    var clave=getClave();if(!clave)return;
    var mes=aviso.mes,b1=$('dzOk'),b2=$('dzFranjaBtn');
    guardando=true;b1.disabled=true;b2.disabled=true;
    function fin(){guardando=false;b1.disabled=false;b2.disabled=false}
    api({accion:'diezmoDado',clave:clave,mes:mes}).then(function(d){
      fin();
      if(d&&(d.exito||d.error==='sin_aviso')){aviso=null;ocultar();toast('Diezmo de '+mesTxt(mes)+' apartado')}
      else if(d&&d.error==='clave'){dropClave();S.setAuth(false)}
      else{cerrarVentana();toast('No se pudo guardar. Inténtalo de nuevo.')}
    }).catch(function(){fin();cerrarVentana();toast('No se pudo guardar. Revisa tu conexión.')});
  }
  $('dzOk').addEventListener('click',apartar);
  $('dzFranjaBtn').addEventListener('click',apartar);
  $('dzLuego').addEventListener('click',function(){$('dzModal').close()});

  S.dz={pintar:pintar};
})();
