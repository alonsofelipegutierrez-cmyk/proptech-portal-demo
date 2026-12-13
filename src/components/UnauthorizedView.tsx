import React from 'react';
/** Demo: la seccion "Acceso restringido" del producto real no esta incluida en este repositorio publico. */
export default function UnauthorizedView(props: any) {
  return (
    <div style={{minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:16,background:'#080A0D',color:'#F0EDE8',fontFamily:'system-ui,sans-serif',padding:24,textAlign:'center'}}>
      <h1 style={{fontSize:22,margin:0}}>Acceso restringido</h1>
      <p style={{maxWidth:420,opacity:.7,margin:0}}>Esta seccion no esta incluida en la version publica de demostracion.</p>
      <button
        onClick={() => (props.onBackToPortal || props.onGoToPortal || props.onBrowsePublic)?.()}
        style={{padding:'10px 20px',borderRadius:8,border:'1px solid #C4963A',background:'transparent',color:'#C4963A',cursor:'pointer'}}
      >Volver al portal</button>
    </div>
  );
}
