
window.addEventListener('DOMContentLoaded',()=>{
    const btn=document.getElementById('startBtn');
    if(btn) btn.addEventListener('click',()=>{ if(window.__gameReady&&window.__startGame) window.__startGame(); });
});
window.addEventListener('DOMContentLoaded',()=>{
    const nm=document.getElementById('distName');
    const gs=[].slice.call(document.querySelectorAll('#distmap .dist'));
    function sel(g){
        gs.forEach(x=>x.classList.remove('sel'));
        const _T=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; };
        const _TR=(typeof window!=='undefined'&&window&&typeof window.__trName==='function')?window.__trName:function(s){ return s; };
        if(g){
            g.classList.add('sel');
            try{localStorage.setItem('cc_district',g.dataset.n);}catch(e){}
            if(nm){ try{ nm.textContent=_T('distStart')+' - '+_TR(String(g.dataset.n).replace(/ район$/,'')); }catch(e){ try{nm.textContent=g.dataset.n;}catch(e2){} } }
        }else{
            try{localStorage.removeItem('cc_district');}catch(e){}
            if(nm){ try{ nm.textContent=_T('distStart')+' - '+_TR(_T('allCity')); }catch(e){} }
        }
    }
    gs.forEach(g=>g.addEventListener('click',()=>sel(g)));
    try{ const _svg=document.getElementById('distmap'); if(_svg){ [].slice.call(_svg.querySelectorAll('#distmap .dist text')).forEach(function(_t){ try{ _t.dataset.n=_t.parentNode.dataset.n; }catch(e){} _svg.appendChild(_t); }); } }catch(e){}
    try{localStorage.removeItem('cc_district');}catch(e){}
    try{ if(nm&&typeof window!=='undefined'&&typeof window.__t==='function'&&typeof window.__trName==='function'){ nm.textContent=window.__t('distStart')+' - '+window.__trName(window.__t('allCity')); } }catch(e){}
});
;
