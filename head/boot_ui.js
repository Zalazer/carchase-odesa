
window.addEventListener('DOMContentLoaded',()=>{
    const btn=document.getElementById('startBtn');
    if(btn) btn.addEventListener('click',()=>{ if(window.__gameReady&&window.__startGame) window.__startGame(); });
});
window.addEventListener('DOMContentLoaded',()=>{
    const nm=document.getElementById('distName');
    const gs=[].slice.call(document.querySelectorAll('#distmap .dist'));
    function sel(g){
        gs.forEach(x=>x.classList.remove('sel'));
        if(g){
            g.classList.add('sel');
            try{localStorage.setItem('cc_district',g.dataset.n);}catch(e){}
            if(nm) nm.textContent=t('distStart')+' - '+g.dataset.n.replace(' район','');
        }else{
            try{localStorage.removeItem('cc_district');}catch(e){}
            if(nm) nm.textContent=t('distStart')+' - '+t('allCity');
        }
    }
    gs.forEach(g=>g.addEventListener('click',()=>sel(g)));
    try{localStorage.removeItem('cc_district');}catch(e){}
    if(nm) nm.textContent=t('distStart')+' - '+t('allCity');
});
;
