
window.addEventListener('DOMContentLoaded',()=>{
    const btn=document.getElementById('startBtn');
    if(btn) btn.addEventListener('click',()=>{ try{ if(typeof window.__coordOk==='function'&&!window.__coordOk()) return; }catch(e){ return; } if(window.__gameReady&&window.__startGame) window.__startGame(); });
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
    gs.forEach(g=>g.addEventListener('click',()=>{
        try{
            if(g.classList.contains('sel')){ sel(null); }
            else{
                sel(g);
                try{
                    document.querySelectorAll('#spawnX,#spawnY').forEach(function(el){ el.value=''; });
                    localStorage.removeItem('cc_spawn');
                }catch(e){}
                if(typeof window!=='undefined') window.__spawnXY=null; try{ deactivateVirtualCard(); }catch(e){}
                try{ coordMsg('',true); }catch(e){}
            }
        }catch(e){ try{ sel(g); }catch(e2){} }
    }));
    // v99: ввод координат = приоритет над районом + метка правки
    document.addEventListener('input',function(e){
        try{
            const t=e.target;
            if(t&&(t.id==='spawnX'||t.id==='spawnY')){
                let ax=NaN, az=NaN;
                try{
                    const qx=document.querySelectorAll('#spawnX'), qy=document.querySelectorAll('#spawnY');
                    const gv=(l)=>{ for(let i=0;i<l.length;i++){ const v=String(l[i].value).trim(); if(v) return v; } return ''; };
                    ax=parseFloat(String(gv(qx)).replace(',','.')); az=parseFloat(String(gv(qy)).replace(',','.'));
                }catch(e2){}
                let ok=isFinite(ax)&&isFinite(az);
                try{
                    if(ok&&(ax<DIST_MIN_X||ax>DIST_MAX_X||az<DIST_MIN_Z||az>DIST_MAX_Z)) ok=false;
                }catch(e2){}
                if(ok){ activateVirtual(ax,az); }
                else{
                    try{ if(localStorage.getItem('cc_district')==='@coord') localStorage.removeItem('cc_district'); }catch(e2){}
                    deactivateVirtualCard();
                }
            }
        }catch(e){}
    },true);
    document.addEventListener('input',function(e){
        try{
            const t=e.target;
            if(t&&(t.id==='spawnX'||t.id==='spawnY')){
                if(typeof window!=='undefined') window.__coordDirty=true;
                try{
                    document.querySelectorAll('#distmap .dist.sel').forEach(function(x){ x.classList.remove('sel'); });
                    localStorage.removeItem('cc_district');
                    const nm=document.getElementById('distName');
                    if(nm){
                        let s='distStart - allCity';
                        try{
                            const _T=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; };
                            const _TR=(typeof window!=='undefined'&&window&&typeof window.__trName==='function')?window.__trName:function(s2){ return s2; };
                            s=_T('distStart')+' - '+_TR(_T('allCity'));
                        }catch(e2){}
                        nm.textContent=s;
                    }
                }catch(e){}
            }
        }catch(e){}
    },true);
    try{ const _svg=document.getElementById('distmap'); if(_svg){ [].slice.call(_svg.querySelectorAll('#distmap .dist text')).forEach(function(_t){ try{ _t.dataset.n=_t.parentNode.dataset.n; }catch(e){} _svg.appendChild(_t); }); } }catch(e){}
    try{localStorage.removeItem('cc_district');}catch(e){}
    try{ if(nm&&typeof window!=='undefined'&&typeof window.__t==='function'&&typeof window.__trName==='function'){ nm.textContent=window.__t('distStart')+' - '+window.__trName(window.__t('allCity')); } }catch(e){}
});
;
