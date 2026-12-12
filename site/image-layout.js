'use strict';
/* ONDA visual: politica unica de formato, independiente de fuente y navegador.
   v3: la foto original manda. Horizontal arriba a todo el ancho; vertical o cuadrada al costado, grande. */
(function(root){
 function decide({scope,imageType,imageLayout,aspectRatio}={}){
  if(scope!=='foto')return 'side';
  if(imageLayout==='banner'||imageLayout==='side')return imageLayout;
  const ratio=Number(aspectRatio),known=Number.isFinite(ratio)&&ratio>0;
  if(imageType==='poster'||imageType==='flyer')return known&&ratio<1.15?'side':'banner';
  return known&&ratio<1.2?'side':'banner';
 }
 root.ONDAImageLayout=Object.freeze({decide});
})(globalThis);
