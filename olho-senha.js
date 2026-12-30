/* Olhinho: mostra ou esconde o que foi digitado nos campos de senha. */
(function(){
 'use strict';
 const css=document.createElement('style');
 css.textContent='.olho-campo{position:relative;display:block;margin:8px 0 12px}.olho-campo>input{margin:0!important;width:100%!important;box-sizing:border-box;padding-right:54px!important}.olho-campo>button.olho{position:absolute!important;right:2px;top:0;bottom:0;width:48px!important;min-width:0!important;min-height:0!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;color:#c4bdc6!important;display:grid!important;place-items:center;cursor:pointer;box-shadow:none!important}.olho svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.olho[aria-pressed=false] .risco{display:none}.olho-campo>input::-ms-reveal{display:none}';
 document.head.append(css);
 for(const campo of document.querySelectorAll('input[type=password]')){
  const caixa=document.createElement('span'),b=document.createElement('button');
  caixa.className='olho-campo';b.type='button';b.className='olho';b.setAttribute('aria-controls',campo.id);
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 4l16 16"/></svg>';
  const mudar=ver=>{campo.type=ver?'text':'password';b.setAttribute('aria-pressed',String(ver));b.setAttribute('aria-label',ver?'Esconder senha':'Mostrar senha')};
  campo.before(caixa);caixa.append(campo,b);campo.setAttribute('autocapitalize','none');campo.setAttribute('spellcheck','false');mudar(false);
  b.addEventListener('click',()=>{mudar(campo.type==='password');campo.focus()});
  campo.form?.addEventListener('submit',()=>mudar(false));
  campo.addEventListener('esconder-senha',()=>mudar(false));
 }
})();
