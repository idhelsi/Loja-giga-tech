'use client';
import {useEffect,useState} from 'react';
export default function Page(){
 const [name,setName]=useState('');const [email,setEmail]=useState('');const [phone,setPhone]=useState('');const [avatarUrl,setAvatarUrl]=useState('');const [msg,setMsg]=useState('Carregando...');
 useEffect(()=>{fetch('/api/auth/me').then(async r=>{if(!r.ok){setMsg('Faça login para ver seu perfil.');return}const u=await r.json();setName(u.name);setEmail(u.email);setPhone(u.phone||'');setAvatarUrl(u.avatarUrl||'');setMsg('')})},[]);
 async function onImage(file?:File){if(!file)return;const bmp=await createImageBitmap(file);const scale=Math.min(1,400/bmp.width);const c=document.createElement('canvas');c.width=Math.round(bmp.width*scale);c.height=Math.round(bmp.height*scale);c.getContext('2d')!.drawImage(bmp,0,0,c.width,c.height);setAvatarUrl(c.toDataURL('image/jpeg',0.82))}
 async function submit(e:React.FormEvent){e.preventDefault();const r=await fetch('/api/profile',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,phone:phone||null,avatarUrl:avatarUrl||null})});const d=await r.json().catch(()=>({}));setMsg(r.ok?'✅ Perfil salvo.':(d.message||'Erro ao salvar'));if(r.ok)setTimeout(()=>window.location.reload(),600)}
 return <section className="panel"><h1>Meu perfil</h1>{msg&&<p className="notice">{msg}</p>}
 <form onSubmit={submit}>
  <div style={{textAlign:'center'}}>{avatarUrl?<img src={avatarUrl} alt="Foto de perfil" className="avatar avatar-large"/>:<span className="avatar avatar-large avatar-initial">{name.charAt(0).toUpperCase()||'?'}</span>}</div>
  <label>Foto de perfil<input type="file" accept="image/*" onChange={e=>onImage(e.target.files?.[0])}/></label>
  {avatarUrl&&<button type="button" className="chip" onClick={()=>setAvatarUrl('')}>Remover foto</button>}
  <label>Nome<input required value={name} onChange={e=>setName(e.target.value)}/></label>
  <label>E-mail<input value={email} readOnly disabled/></label>
  <label>Telefone / WhatsApp<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="(95) 99999-9999"/></label>
  <button className="btn">Salvar perfil</button>
 </form></section>}
