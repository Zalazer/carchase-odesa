
window.addEventListener('DOMContentLoaded',()=>{
    const btn=document.getElementById('startBtn');
    if(btn) btn.addEventListener('click',()=>{ try{ if(typeof window.__coordOk==='function'&&!window.__coordOk()) return; }catch(e){ return; } if(window.__gameReady&&window.__startGame) window.__startGame(); });
});
window.addEventListener('DOMContentLoaded',()=>{
    const nm=document.getElementById('distName');
    const gs=[].slice.call(document.querySelectorAll('#distmap .dist'));
    window.__startMode=window.__startMode||{type:'all',district:null,x:0,z:0,side:500};
function coordFocus(){
    try{
        try{ var _se=document.getElementById('spawnSide'); if(_se&&!String(_se.value).trim()) _se.value='500'; }catch(e){}
        document.querySelectorAll('#distmap .dist.sel').forEach(function(x){ x.classList.remove('sel'); });
        window.__selDistrict=null; try{ localStorage.removeItem('cc_district'); }catch(e){}
        try{ if(!window.__startMode||window.__startMode.type!=='coord'){ window.__startMode={type:'all',district:null,x:0,z:0,side:500}; } }catch(e){}
        try{ var cr=document.getElementById('coordRow'); if(cr){ cr.style.borderColor='#ffd34d'; cr.style.boxShadow='0 0 10px #ff8800'; } }catch(e){}
        try{
            const _T=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; };
            const _TR=(typeof window!=='undefined'&&window&&typeof window.__trName==='function')?window.__trName:function(s){ return s; };
            const _nm=document.getElementById('distName');
            if(_nm){
                let _vx='',_vy='';
                try{ const _qx=document.querySelectorAll('#spawnX'),_qy=document.querySelectorAll('#spawnY'); for(let _i=0;_i<_qx.length;_i++){ const _v=String(_qx[_i].value).trim(); if(_v){ _vx=_v; break; } } for(let _j=0;_j<_qy.length;_j++){ const _w=String(_qy[_j].value).trim(); if(_w){ _vy=_w; break; } } }catch(e){}
                const _ax=parseFloat(String(_vx).replace(',','.')),_az=parseFloat(String(_vy).replace(',','.'));
                let _ok=isFinite(_ax)&&isFinite(_az);
                try{ if(_ok&&(_ax<DIST_MIN_X||_ax>DIST_MAX_X||_az<DIST_MIN_Z||_az>DIST_MAX_Z)) _ok=false; }catch(e){}
                if(_ok){ _nm.textContent=_T('distStart')+' - X:'+Math.round(_ax)+' Y:'+Math.round(_az); }
                else{ _nm.textContent=_T('distStart')+' - '+_TR(_T('allCity')); }
            }
        }catch(e){}
    }catch(e){}
}
document.addEventListener('focusin',function(e){ try{ var t=e.target; if(t&&(t.id==='spawnX'||t.id==='spawnY'||t.id==='spawnSide')) coordFocus(); }catch(_){} });
window.coordFieldsValid=function(){try{var qx=document.querySelectorAll('#spawnX'),qy=document.querySelectorAll('#spawnY'),qs=document.querySelectorAll('#spawnSide');var ax=NaN,az=NaN,asv=NaN;for(var i=0;i<qx.length;i++){var v=String(qx[i].value).trim();if(v){ax=parseFloat(v.replace(',','.'));break;}}for(var j=0;j<qy.length;j++){var w=String(qy[j].value).trim();if(w){az=parseFloat(w.replace(',','.'));break;}}for(var k=0;k<qs.length;k++){var u=String(qs[k].value).trim();if(u){asv=parseFloat(u.replace(',','.'));break;}}try{ if(!(ax>=DIST_MIN_X&&ax<=DIST_MAX_X&&az>=DIST_MIN_Z&&az<=DIST_MAX_Z)) return false; }catch(e){}return isFinite(ax)&&isFinite(az)&&(!isFinite(asv)||(asv>=450&&asv<=2000));}catch(e){return false;}};
function sel(g){
        gs.forEach(x=>x.classList.remove('sel'));
        const _T=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; };
        const _TR=(typeof window!=='undefined'&&window&&typeof window.__trName==='function')?window.__trName:function(s){ return s; };
        if(g){
            g.classList.add('sel');
            try{localStorage.setItem('cc_district',g.dataset.n);}catch(e){}window.__selDistrict=g.dataset.n;window.__startMode={type:'district',district:g.dataset.n,x:0,z:0,side:500};window.__coordDirty=false;
            try{ document.querySelectorAll('#spawnX,#spawnY,#spawnSide').forEach(function(el){ el.value=''; }); localStorage.removeItem('cc_spawn'); }catch(e){}
            try{ if(typeof window!=='undefined') window.__spawnXY=null; }catch(e){}
            try{ deactivateVirtualCard(); }catch(e){}
            try{ coordBorder3(false,false,false); }catch(e){}
            try{ coordMsg('',true); }catch(e){}
            if(nm){ try{ nm.textContent=_T('distStart')+' - '+_TR(String(g.dataset.n).replace(/ район$/,'')); }catch(e){ try{nm.textContent=g.dataset.n;}catch(e2){} } }
        }else{window.__selDistrict=null;window.__startMode={type:'all',district:null,x:0,z:0,side:500};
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
                    document.querySelectorAll('#spawnX,#spawnY,#spawnSide').forEach(function(el){ el.value=''; });
                    localStorage.removeItem('cc_spawn');
                }catch(e){}
                if(typeof window!=='undefined') window.__spawnXY=null; try{ deactivateVirtualCard(); }catch(e){} try{ coordBorder3(false,false,false); }catch(e){}
                try{ coordMsg('',true); }catch(e){}
            }
        }catch(e){ try{ sel(g); }catch(e2){} }
    }));
    // v99: ввод координат = приоритет над районом + метка правки
    document.addEventListener('input',function(e){
        try{
            const t=e.target;
            if(t&&(t.id==='spawnX'||t.id==='spawnY'||t.id==='spawnSide')){
                let ax=NaN, az=NaN, asv=NaN;
                try{
                    const qx=document.querySelectorAll('#spawnX'), qy=document.querySelectorAll('#spawnY');
                    const gv=(l)=>{ for(let i=0;i<l.length;i++){ const v=String(l[i].value).trim(); if(v) return v; } return ''; };
                    ax=parseFloat(String(gv(qx)).replace(',','.')); az=parseFloat(String(gv(qy)).replace(',','.')); try{ const _qs2=document.querySelectorAll('#spawnSide'); asv=parseFloat(String(gv(_qs2)).replace(',','.')); }catch(e2){}
                }catch(e2){}
                let ok=isFinite(ax)&&isFinite(az)&&(!isFinite(asv)||(asv>=450&&asv<=2000));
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
            if(t&&(t.id==='spawnX'||t.id==='spawnY'||t.id==='spawnSide')){
                if(typeof window!=='undefined') window.__coordDirty=true;
                try{
                    document.querySelectorAll('#distmap .dist.sel').forEach(function(x){ x.classList.remove('sel'); });
                    if(!window.coordFieldsValid||!window.coordFieldsValid()){window.__selDistrict=null;localStorage.removeItem('cc_district');window.__startMode={type:'all',district:null,x:0,z:0,side:500};
                    const nm=document.getElementById('distName');
                    if(nm){
                        let s='distStart - allCity';
                        try{
                            const _T=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; };
                            const _TR=(typeof window!=='undefined'&&window&&typeof window.__trName==='function')?window.__trName:function(s2){ return s2; };
                            s=_T('distStart')+' - '+_TR(_T('allCity'));
                        }catch(e2){}
                        nm.textContent=s;
                    }}
                }catch(e){}
            }
        }catch(e){}
    },true);
    try{ const _svg=document.getElementById('distmap'); if(_svg){ [].slice.call(_svg.querySelectorAll('#distmap .dist text')).forEach(function(_t){ try{ _t.dataset.n=_t.parentNode.dataset.n; }catch(e){} _svg.appendChild(_t); }); } }catch(e){}
    try{localStorage.removeItem('cc_district');}catch(e){}
    try{ if(nm&&typeof window!=='undefined'&&typeof window.__t==='function'&&typeof window.__trName==='function'){ nm.textContent=window.__t('distStart')+' - '+window.__trName(window.__t('allCity')); } }catch(e){}
});
;
