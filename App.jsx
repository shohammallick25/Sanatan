import { useState, useEffect, useRef, useCallback } from "react";

/* ═══════════════════════════════════════════════════════════════
   PERSISTENT DATABASE  (window.storage backend)
═══════════════════════════════════════════════════════════════ */
const DB = {
  async get(key) {
    if (window.storage) {
      try {
        const r = await window.storage.get(key);
        return r ? JSON.parse(r.value) : null;
      } catch {
        // fallback to localStorage
      }
    }
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },
  async set(key, val) {
    const payload = JSON.stringify(val);
    if (window.storage) {
      try {
        await window.storage.set(key, payload);
        return true;
      } catch {
        // fallback to localStorage
      }
    }
    try {
      localStorage.setItem(key, payload);
      return true;
    } catch {
      return false;
    }
  },
  async getAll(prefix) {
    if (window.storage) {
      try {
        const r = await window.storage.list(prefix);
        const keys = r?.keys || [];
        const items = await Promise.all(keys.map(k => DB.get(k)));
        return items.filter(Boolean);
      } catch {
        // fallback to localStorage
      }
    }
    try {
      const items = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (key?.startsWith(prefix)) {
          const raw = localStorage.getItem(key);
          if (raw) {
            try { items.push(JSON.parse(raw)); } catch {};
          }
        }
      }
      return items;
    } catch {
      return [];
    }
  },
};

/* seed default content once */
const SEED_KEY = "sp:seeded:v4";
const seedDB = async () => {
  const done = await DB.get(SEED_KEY);
  if (done) return;
  const now = Date.now();
  const posts = [
    { id:"p1", userId:"u1", type:"seva", author:"Rajan Das", avatar:"🙏", text:"Joined the Annadaan drive today in Chattogram — we served 200+ meals to the elderly. Every grain given in Seva comes back a thousandfold. Join us next Sunday!", likes:42, comments:[], likedBy:[], savedBy:[], ts: now-3600000*2, tag:"Seva" },
    { id:"p2", userId:"u1", type:"gyaan", author:"Rajan Das", avatar:"🙏", text:"Verse of the day — Bhagavad Gita 2.47:\n\n\"Karmanye vadhikaraste Ma Phaleshu Kadachana\" — Your right is to perform your duty only, not to the fruits thereof. Let this guide your day, Sadhaks.", likes:88, comments:[], likedBy:[], savedBy:[], ts: now-3600000*5, tag:"Gyaan" },
    { id:"p3", userId:"u2", type:"event", author:"Meera Devi", avatar:"🛕", text:"📢 Ram Navami Mahotsav — April 6th at Ram Mandir. 7 AM: Prabhat Pheri, 10 AM: Abhishek, 12 PM: Prasad Vitran. All are welcome. Jai Shri Ram! 🙏", likes:136, comments:[], likedBy:[], savedBy:[], ts: now-3600000*8, tag:"Event" },
    { id:"p4", userId:"u3", type:"report", author:"Anjali", avatar:"⚔️", text:"Filed a formal report about unauthorized construction near the Shiva temple in our locality. Municipal notice received. Dharma will prevail — stay vigilant, Sadhaks.", likes:214, comments:[], likedBy:[], savedBy:[], ts: now-3600000*14, tag:"Adharma" },
    { id:"p5", userId:"u2", type:"gyaan", author:"Meera Dev", avatar:"🕉️", text:"The Upanishads teach us: 'Aham Brahmasmi' — I am Brahman. This is not arrogance; it is the highest truth. When you realize the Self, you realize all. Begin with 10 minutes of silent Dhyan today.", likes:175, comments:[], likedBy:[], savedBy:[], ts: now-3600000*20, tag:"Gyaan" },
    { id:"p6", userId:"u3", type:"seva", author:"Anjali", avatar:"🌺", text:"Our Gau Seva camp in Dhaka rescued 8 abandoned cows this week! We need blankets and fodder donations. DM for details. Every cow we protect is Dharma lived.", likes:93, comments:[], likedBy:[], savedBy:[], ts: now-3600000*26, tag:"Seva" },
  ];
  for (const p of posts) {
    await DB.set(`sp:post:${p.id}`, p);
  }
  const users = [
    { id:"u1", name:"Rajan Sharma", avatar:"🙏", level:3, karma:78, location:"Mumbai", joined:"Jan 2026", followers:142, following:67, followersList:[], followingList:[], badges:[{n:"Seva Star",i:"🤲",e:true},{n:"Dharma Defender",i:"🛡️",e:true},{n:"Knowledge Seeker",i:"📖",e:false},{n:"Devotee",i:"🙏",e:false}], savedPosts:[], myPosts:[] },
    { id:"u2", name:"Meera Devi", avatar:"🕉️", level:2, karma:64, location:"Pune", joined:"Mar 2026", followers:98, following:54, followersList:[], followingList:[], badges:[{n:"Gyaan Guru",i:"📚",e:true},{n:"Festival Host",i:"🪔",e:true}], savedPosts:[], myPosts:[] },
    { id:"u3", name:"Anjali", avatar:"🌺", level:2, karma:59, location:"Nashik", joined:"Feb 2026", followers:84, following:72, followersList:[], followingList:[], badges:[{n:"Seva Star",i:"🤲",e:true},{n:"Devotee",i:"🙏",e:false}], savedPosts:[], myPosts:[] },
  ];
  for (const u of users) await DB.set(`sp:user:${u.id}`, u);
  const reports = [];
  await DB.set("sp:reports", reports);
  await DB.set(SEED_KEY, true);
};

const MANTRAS = [
  "Om Namo Bhagavate Vasudevaya — I bow to Lord Vishnu.",
  "Om Namah Shivaya — I honor Lord Shiva.",
  "Om Aim Hrim Klim Chamundaye Viche — I invoke the power of the Divine Mother.",
  "Om Mani Padme Hum — The jewel is in the lotus.",
  "Om Shanti Shanti Shanti — Peace in body, speech, and mind.",
  "Om Dum Durgayei Namaha — Salutations to Goddess Durga.",
  "Om Gum Ganapataye Namaha — Hail Lord Ganesha, remover of obstacles.",
];

/* ═══════════════════════════════════════════════════════════════
   SVG ILLUSTRATIONS
═══════════════════════════════════════════════════════════════ */
const Illus = ({ name, h = 120 }) => {
  const svgs = {
    mantra: (
      <svg width="100%" height={h} viewBox="0 0 400 120" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#FF8C00"/><stop offset="100%" stopColor="#FFD580"/></linearGradient></defs>
        <rect width="400" height="120" fill="url(#mg)"/>
        {[0,30,60,90,120,150,180,210,240,270,300,330].map((d,i)=>{const r=d*Math.PI/180;return <line key={i} x1={200+38*Math.cos(r)} y1={60+38*Math.sin(r)} x2={200+56*Math.cos(r)} y2={60+56*Math.sin(r)} stroke="#FFF3B0" strokeWidth="1.5" opacity="0.5"/>})}
        <circle cx="200" cy="60" r="36" fill="none" stroke="#FFF3B0" strokeWidth="2" opacity="0.6"/>
        <text x="200" y="74" textAnchor="middle" fontSize="44" fill="rgba(255,255,255,0.9)" fontFamily="serif">ॐ</text>
      </svg>
    ),
    karma: (
      <svg width="100%" height={h} viewBox="0 0 400 120" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="kg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#B71C1C"/><stop offset="100%" stopColor="#E64A19"/></linearGradient></defs>
        <rect width="400" height="120" fill="url(#kg)"/>
        <circle cx="200" cy="60" r="44" fill="none" stroke="#FFD700" strokeWidth="4" opacity="0.7"/>
        {Array.from({length:24}).map((_,i)=>{const d=i*15*Math.PI/180;return <line key={i} x1={200+16*Math.cos(d)} y1={60+16*Math.sin(d)} x2={200+42*Math.cos(d)} y2={60+42*Math.sin(d)} stroke="#FFD700" strokeWidth="1.5" opacity="0.6"/>})}
        <circle cx="200" cy="60" r="13" fill="#FFD700" opacity="0.9"/>
        <text x="200" y="67" textAnchor="middle" fontSize="15" fill="#B71C1C" fontFamily="serif" fontWeight="bold">ॐ</text>
      </svg>
    ),
    seva: (
      <svg width="100%" height={h} viewBox="0 0 400 120" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#2E7D32"/><stop offset="100%" stopColor="#66BB6A"/></linearGradient></defs>
        <rect width="400" height="120" fill="url(#sg)"/>
        <text x="200" y="50" textAnchor="middle" fontSize="22" fill="rgba(255,255,255,0.2)" fontFamily="serif">ॐ</text>
        <ellipse cx="200" cy="82" rx="55" ry="14" fill="white" opacity="0.85"/>
        <ellipse cx="200" cy="76" rx="28" ry="10" fill="#FFFDE7"/>
        <path d="M145 100 Q162 75 178 84 L175 100Z" fill="#FFCCBC" opacity="0.9"/>
        <path d="M255 100 Q238 75 222 84 L225 100Z" fill="#FFCCBC" opacity="0.9"/>
        <path d="M200 70 Q204 56 200 48 Q196 56 200 70" fill="#FF6F00"/>
        <ellipse cx="200" cy="46" rx="4" ry="7" fill="#FFF176"/>
      </svg>
    ),
    feed: (
      <svg width="100%" height={h} viewBox="0 0 400 120" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="fg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4A148C"/><stop offset="100%" stopColor="#7B1FA2"/></linearGradient></defs>
        <rect width="400" height="120" fill="url(#fg2)"/>
        {Array.from({length:18}).map((_,i)=>{const d=i*20*Math.PI/180;return <ellipse key={i} cx={200+62*Math.cos(d)} cy={60+38*Math.sin(d)} rx="7" ry="3.5" fill="#CE93D8" opacity="0.2" transform={`rotate(${i*20},${200+62*Math.cos(d)},${60+38*Math.sin(d)})`}/>})}
        <text x="200" y="72" textAnchor="middle" fontSize="40" fill="rgba(255,215,0,0.75)" fontFamily="serif">☸</text>
      </svg>
    ),
  };
  return <div style={{ lineHeight:0, width:"100%" }}>{svgs[name] || svgs.karma}</div>;
};

/* ═══════════════════════════════════════════════════════════════
   GLOBAL STYLES
═══════════════════════════════════════════════════════════════ */
const GS = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Yatra+One&family=Noto+Sans+Devanagari:wght@400;600&family=Crimson+Pro:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Outfit:wght@300;400;500;600;700&display=swap');
    *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
    :root{
      --s:#E8820C;--s2:#F5A030;--s3:#FFF3E0;--s4:#FFF8F0;
      --deep:#1C0A00;--br:#5C3D1E;--mu:#8C6A4A;--bg:#FDFAF5;
      --ca:#FFF;--bo:#EDE3D5;--b2:#F5EDE0;--rd:#7B1818;
      --gr:#2E7D32;--gbg:#E8F5E9;--bl:#1565C0;--blbg:#E3F2FD;
      --ss:0 1px 4px rgba(92,61,30,.08);
      --sm:0 4px 16px rgba(92,61,30,.12);
      --sl:0 8px 32px rgba(92,61,30,.16);
      --r:16px;--rs:10px;--rx:8px;
    }
    html,body{height:100%;overflow:hidden;}
    body{font-family:'Outfit',sans-serif;background:linear-gradient(135deg,#C87941,#E8B86D);display:flex;align-items:center;justify-content:center;}
    #root{width:100%;height:100%;display:flex;align-items:center;justify-content:center;}
    .ph{width:390px;height:844px;background:var(--bg);border-radius:40px;overflow:hidden;position:relative;
      box-shadow:0 30px 80px rgba(0,0,0,.4),0 0 0 1px rgba(255,255,255,.18) inset;display:flex;flex-direction:column;}
    @media(max-height:860px){.ph{height:100vh;border-radius:0;}}
    @media(max-width:400px){.ph{width:100vw;height:100vh;border-radius:0;}}

    /* scrollable screen */
    .sc{flex:1;overflow-y:auto;overflow-x:hidden;}
    .sc::-webkit-scrollbar{display:none;}.sc{scrollbar-width:none;}

    /* bottom nav */
    .bn{display:flex;background:white;border-top:1px solid var(--bo);padding:8px 0 16px;flex-shrink:0;box-shadow:0 -4px 20px rgba(92,61,30,.08);}
    .nb{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;padding:4px 0;border:none;background:none;transition:all .2s;}
    .ni{font-size:22px;line-height:1;transition:transform .2s;filter:grayscale(1) opacity(.4);}
    .nl{font-size:10px;font-weight:500;color:var(--mu);}
    .nb.act .ni{filter:none;transform:translateY(-1px);}
    .nb.act .nl{color:var(--s);font-weight:700;}

    /* top bar */
    .topbar{padding:14px 20px 10px;display:flex;justify-content:space-between;align-items:center;flex-shrink:0;background:var(--bg);border-bottom:1px solid var(--b2);position:sticky;top:0;z-index:30;backdrop-filter:blur(8px);}
    .topbar-title{font-family:'Yatra One',cursive;font-size:22px;color:var(--deep);line-height:1;}
    .topbar-title em{color:var(--s);font-style:normal;}
    .topbar-actions{display:flex;gap:8px;}
    .icon-btn{background:white;border:1px solid var(--bo);border-radius:10px;width:36px;height:36px;cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center;box-shadow:var(--ss);transition:all .15s;}
    .icon-btn:hover{background:var(--s3);border-color:var(--s);}

    /* back bar */
    .backbar{padding:12px 16px 10px;display:flex;align-items:center;gap:10px;flex-shrink:0;border-bottom:1px solid var(--b2);background:var(--bg);position:sticky;top:0;z-index:30;}
    .back-btn{background:white;border:1px solid var(--bo);border-radius:10px;width:34px;height:34px;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;box-shadow:var(--ss);}
    .backbar-title{font-family:'Crimson Pro',serif;font-size:18px;font-weight:700;color:var(--deep);}

    /* cards */
    .card{background:var(--ca);border-radius:var(--r);border:1px solid var(--b2);box-shadow:var(--ss);overflow:hidden;}
    .cw{background:var(--s3);border-color:#F0D090;}
    .cp{padding:18px;}

    /* buttons */
    .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-family:'Outfit',sans-serif;font-weight:600;border:none;cursor:pointer;transition:all .18s;border-radius:var(--rs);}
    .bp{background:var(--s);color:white;font-size:15px;padding:13px 20px;width:100%;}
    .bp:hover{background:#D0720A;transform:translateY(-1px);}
    .bp:active{transform:none;}
    .bo2{background:transparent;color:var(--s);border:1.5px solid var(--s);font-size:14px;padding:10px 16px;}
    .bo2:hover{background:var(--s3);}
    .bg{background:none;border:none;color:var(--s);font-size:14px;font-weight:600;font-family:'Outfit',sans-serif;cursor:pointer;padding:2px 0;}
    .bsm{font-size:13px;padding:8px 14px;border-radius:var(--rx);width:auto;}
    .bdanger{background:#FFF0F0;color:#C62828;border:1px solid #FFCDD2;font-size:13px;padding:8px 14px;border-radius:var(--rx);width:auto;}

    /* section header */
    .sh{display:flex;justify-content:space-between;align-items:center;padding:0 20px;margin-bottom:10px;}
    .st{font-family:'Crimson Pro',serif;font-size:20px;font-weight:700;color:var(--deep);}

    /* post card */
    .post{background:white;border-radius:14px;border:1px solid var(--b2);margin:0 16px 12px;box-shadow:var(--ss);overflow:hidden;}
    .post-head{display:flex;align-items:center;gap:10px;padding:12px 14px 8px;}
    .post-avatar{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,var(--s),#F5A030);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;}
    .post-author{font-size:14px;font-weight:700;color:var(--deep);}
    .post-time{font-size:11px;color:var(--mu);}
    .post-tag{font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;margin-left:auto;}
    .tag-seva{background:#E8F5E9;color:#2E7D32;}
    .tag-gyaan{background:#E3F2FD;color:#1565C0;}
    .tag-event{background:#FFF3E0;color:#E65100;}
    .tag-adharma{background:#FFEBEE;color:#C62828;}
    .tag-post{background:var(--s3);color:var(--br);}
    .post-body{padding:0 14px 10px;font-size:14px;line-height:1.65;color:var(--deep);white-space:pre-wrap;}
    .post-actions{display:flex;gap:0;border-top:1px solid var(--b2);padding:0;}
    .post-action{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:10px 0;cursor:pointer;font-size:13px;font-weight:500;color:var(--mu);background:none;border:none;font-family:'Outfit',sans-serif;transition:all .15s;border-right:1px solid var(--b2);}
    .post-action:last-child{border-right:none;}
    .post-action:hover{background:var(--s4);color:var(--s);}
    .post-action.liked{color:#E53935;}
    .post-action.saved{color:var(--s);}

    /* comment */
    .comment{padding:8px 14px;background:var(--s4);border-top:1px solid var(--b2);}
    .comment-author{font-size:12px;font-weight:700;color:var(--deep);margin-bottom:2px;}
    .comment-text{font-size:13px;color:var(--br);line-height:1.5;}
    .comment-input-row{display:flex;gap:8px;padding:8px 14px;border-top:1px solid var(--b2);background:var(--bg);}
    .comment-input{flex:1;border:1.5px solid var(--bo);border-radius:20px;padding:8px 14px;font-size:13px;outline:none;font-family:'Outfit',sans-serif;color:var(--deep);}
    .comment-input:focus{border-color:var(--s);}
    .comment-send{background:var(--s);color:white;border:none;border-radius:20px;padding:8px 14px;cursor:pointer;font-size:13px;font-weight:600;font-family:'Outfit',sans-serif;}

    /* tabs */
    .tabs{display:flex;border-bottom:2px solid var(--bo);margin-bottom:0;}
    .tab{flex:1;padding:10px 0;font-size:13px;font-weight:500;cursor:pointer;color:var(--mu);text-align:center;border-bottom:2.5px solid transparent;margin-bottom:-2px;transition:all .18s;}
    .tab.act{color:var(--s);border-bottom-color:var(--s);font-weight:700;}

    /* forms */
    .fg{padding:0 20px;margin-bottom:14px;}
    .fl{font-size:13px;font-weight:600;color:var(--deep);margin-bottom:7px;display:block;}
    .fc{width:100%;padding:12px 15px;border:1.5px solid var(--bo);border-radius:var(--rs);font-size:14px;color:var(--deep);font-family:'Outfit',sans-serif;outline:none;background:white;transition:border-color .18s;}
    .fc:focus{border-color:var(--s);}
    textarea.fc{min-height:100px;resize:vertical;}

    /* search bar */
    .sb{margin:10px 16px 12px;background:white;border:1.5px solid var(--bo);border-radius:12px;display:flex;align-items:center;padding:10px 14px;gap:8px;}
    .sb:focus-within{border-color:var(--s);}
    .sb input{border:none;outline:none;flex:1;font-size:14px;color:var(--deep);background:transparent;font-family:'Outfit',sans-serif;}
    .sb input::placeholder{color:var(--mu);}

    /* seva mini scroll */
    .ssv{display:flex;gap:12px;overflow-x:auto;padding:0 16px 6px;scrollbar-width:none;}
    .ssv::-webkit-scrollbar{display:none;}
    .sm2{min-width:145px;background:white;border-radius:12px;overflow:hidden;border:1px solid var(--b2);box-shadow:var(--ss);flex-shrink:0;cursor:pointer;transition:transform .15s;}
    .sm2:hover{transform:translateY(-2px);}

    /* event row */
    .evr{margin:0 16px 10px;background:white;border-radius:12px;padding:12px 14px;border:1px solid var(--b2);display:flex;justify-content:space-between;align-items:center;box-shadow:var(--ss);cursor:pointer;transition:background .15s;}
    .evr:hover{background:var(--s4);}
    .evc{background:var(--s3);border-radius:8px;padding:5px 12px;text-align:center;}
    .evd{font-size:13px;font-weight:700;color:var(--s);}

    /* profile */
    .ar{width:68px;height:68px;border-radius:50%;background:linear-gradient(135deg,var(--s),#F5A030);display:flex;align-items:center;justify-content:center;font-size:30px;box-shadow:0 4px 16px rgba(232,130,12,.4);position:relative;}
    .lv{position:absolute;bottom:-2px;right:-4px;background:var(--rd);color:white;font-size:10px;font-weight:700;padding:2px 6px;border-radius:10px;border:2px solid var(--bg);}
    .kr{position:relative;width:120px;height:120px;}
    .kr svg{transform:rotate(-90deg);}
    .kc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;}
    .kn{font-family:'Yatra One',cursive;font-size:30px;color:var(--rd);line-height:1;}
    .kl{font-size:11px;color:var(--mu);font-weight:500;margin-top:2px;}
    .bdg{width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;}
    .bdg.e{background:var(--s3);border:2px solid #F0C070;box-shadow:0 2px 8px rgba(232,130,12,.18);}
    .bdg.l{background:#F2F2F2;border:2px solid #E0E0E0;filter:grayscale(1) opacity(.45);}
    .stat-box{background:var(--s3);border:1px solid #F0D090;border-radius:10px;padding:10px 0;text-align:center;flex:1;}
    .stat-num{font-family:'Yatra One',cursive;font-size:20px;color:var(--deep);}
    .stat-lbl{font-size:11px;color:var(--mu);margin-top:1px;}

    /* write post */
    .write-bar{display:flex;gap:10px;align-items:center;padding:12px 16px;background:white;border-bottom:1px solid var(--b2);cursor:pointer;}
    .write-placeholder{flex:1;background:var(--s4);border:1.5px solid var(--b2);border-radius:22px;padding:10px 16px;font-size:14px;color:var(--mu);font-family:'Outfit',sans-serif;}

    /* ai chat */
    .fab{position:absolute;bottom:78px;right:16px;width:50px;height:50px;background:var(--rd);border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 4px 18px rgba(123,24,24,.5);z-index:50;font-size:22px;border:none;transition:all .2s;}
    .fab:hover{transform:scale(1.1);}
    .aip{position:absolute;bottom:76px;right:14px;width:295px;background:white;border-radius:22px;box-shadow:var(--sl);border:1px solid var(--bo);z-index:60;overflow:hidden;animation:pu .25s cubic-bezier(.34,1.56,.64,1);}
    @keyframes pu{from{opacity:0;transform:scale(.85) translateY(20px)}to{opacity:1;transform:scale(1) translateY(0)}}
    .aih{background:linear-gradient(135deg,var(--rd),#C45E00);padding:12px 14px;display:flex;justify-content:space-between;align-items:center;}
    .aiht{font-size:13px;font-weight:700;color:white;}
    .aihs{font-size:10px;color:rgba(255,255,255,.75);margin-top:1px;}
    .aic{background:none;border:none;color:white;font-size:17px;cursor:pointer;}
    .aim{height:195px;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:7px;}
    .aim::-webkit-scrollbar{width:3px;}
    .aim::-webkit-scrollbar-thumb{background:var(--bo);border-radius:4px;}
    .msg{max-width:88%;padding:8px 11px;font-size:13px;line-height:1.5;border-radius:12px;}
    .msg.user{background:var(--s);color:white;align-self:flex-end;border-radius:12px 12px 4px 12px;}
    .msg.ai{background:var(--s3);color:var(--deep);align-self:flex-start;border-radius:12px 12px 12px 4px;border:1px solid #F0D090;}
    .air{display:flex;gap:7px;padding:9px 11px;border-top:1px solid var(--b2);}
    .aii{flex:1;border:1.5px solid var(--bo);border-radius:9px;padding:7px 11px;font-size:13px;font-family:'Outfit',sans-serif;outline:none;color:var(--deep);}
    .aii:focus{border-color:var(--s);}
    .ais{background:var(--s);color:white;border:none;border-radius:9px;padding:7px 11px;cursor:pointer;font-size:14px;}

    /* toast */
    .toast{position:absolute;top:18px;left:50%;transform:translateX(-50%);background:var(--deep);color:white;padding:9px 18px;border-radius:12px;font-size:13px;font-weight:500;z-index:200;white-space:nowrap;animation:ti .3s ease,to .3s ease 2.2s forwards;box-shadow:0 6px 20px rgba(0,0,0,.25);}
    @keyframes ti{from{opacity:0;transform:translateX(-50%) translateY(-12px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
    @keyframes to{to{opacity:0;transform:translateX(-50%) translateY(-12px)}}

    /* devanagari */
    .dv{font-family:'Noto Sans Devanagari',serif;line-height:1.9;}

    /* animations */
    @keyframes fu{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    .fu{opacity:0;animation:fu .3s ease forwards;}
    .fu:nth-child(1){animation-delay:.03s}.fu:nth-child(2){animation-delay:.07s}
    .fu:nth-child(3){animation-delay:.11s}.fu:nth-child(4){animation-delay:.15s}
    .fu:nth-child(5){animation-delay:.19s}.fu:nth-child(6){animation-delay:.23s}

    /* spinne */
    @keyframes spin{to{transform:rotate(360deg)}}
    .spin{animation:spin 1s linear infinite;display:inline-block;}

    /* modal overlay */
    .overlay{position:absolute;inset:0;background:rgba(28,10,0,.5);z-index:80;display:flex;align-items:flex-end;animation:fadeIn .2s ease;}
    @keyframes fadeIn{from{opacity:0}to{opacity:1}}
    .modal{background:white;border-radius:24px 24px 0 0;padding:0 0 24px;max-height:90%;overflow-y:auto;animation:slideUp .25s ease;}
    @keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
    .modal::-webkit-scrollbar{display:none;}
    .modal-handle{width:40px;height:4px;background:var(--bo);border-radius:4px;margin:12px auto 16px;}
    .modal-title{font-family:'Crimson Pro',serif;font-size:20px;font-weight:700;color:var(--deep);padding:0 20px 14px;}

    /* report type chip */
    .rchip{background:var(--s3);border:1.5px solid #F0D090;border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:8px;cursor:pointer;transition:all .18s;font-size:14px;font-weight:600;color:var(--br);}
    .rchip.sel,.rchip:hover{background:var(--s);border-color:var(--s);color:white;}

    /* loading */
    .loading-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:48px;gap:12px;color:var(--mu);font-size:14px;}

    /* empty state */
    .empty{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 20px;gap:10px;text-align:center;}
    .empty-icon{font-size:40px;}
    .empty-text{font-size:15px;color:var(--mu);line-height:1.5;}

    /* notification dot */
    .ndot{width:8px;height:8px;background:#E53935;border-radius:50%;position:absolute;top:2px;right:2px;}
  `}</style>
);

/* ═══════════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════════ */
const timeAgo = (ts) => {
  const diff = Date.now() - ts;
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff/60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff/3600000)}h ago`;
  return `${Math.floor(diff/86400000)}d ago`;
};
const uid = () => `p${Date.now()}${Math.random().toString(36).slice(2,6)}`;

/* ═══════════════════════════════════════════════════════════════
   POST CARD COMPONENT
═══════════════════════════════════════════════════════════════ */
function PostCard({ post, onUpdate, onOpenPost, onOpenProfile, currentUser }) {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const isLiked = post.likedBy?.includes("u1");
  const isSaved = post.savedBy?.includes("u1");

  const toggleLike = async (e) => {
    e.stopPropagation();
    const likedBy = post.likedBy || [];
    const updated = { ...post, likedBy: isLiked ? likedBy.filter(x=>x!=="u1") : [...likedBy,"u1"], likes: isLiked ? post.likes-1 : post.likes+1 };
    await DB.set(`sp:post:${post.id}`, updated);
    onUpdate(updated);
  };

  const toggleSave = async (e) => {
    e.stopPropagation();
    const savedBy = post.savedBy || [];
    const updated = { ...post, savedBy: isSaved ? savedBy.filter(x=>x!=="u1") : [...savedBy,"u1"] };
    await DB.set(`sp:post:${post.id}`, updated);
    onUpdate(updated);
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    const newComment = { id: uid(), author: currentUser?.name || "Sadhak", avatar: currentUser?.avatar || "🙏", text: commentText.trim(), ts: Date.now() };
    const updated = { ...post, comments: [...(post.comments||[]), newComment] };
    await DB.set(`sp:post:${post.id}`, updated);
    onUpdate(updated);
    setCommentText("");
  };

  return (
    <div className="post fu">
      <div className="post-head" onClick={() => onOpenPost && onOpenPost(post)}>
        <div className="post-avatar">{post.avatar}</div>
        <div>
          <div className="post-author" onClick={e => { e.stopPropagation(); onOpenProfile && onOpenProfile(post.userId); }} style={{ cursor: onOpenProfile ? "pointer" : "default" }}>{post.author}</div>
          <div className="post-time">{timeAgo(post.ts)}</div>
        </div>
        <span className={`post-tag tag-${post.type}`}>{post.tag}</span>
      </div>
      <div className="post-body">{post.text}</div>
      {(post.comments||[]).length > 0 && !showComments && (
        <div style={{ padding:"0 14px 8px" }}>
          <button className="bg" style={{ fontSize:12 }} onClick={()=>setShowComments(true)}>
            View {post.comments.length} comment{post.comments.length>1?"s":""}
          </button>
        </div>
      )}
      {showComments && (post.comments||[]).map((c,i)=>(
        <div className="comment" key={i}>
          <div className="comment-author">{c.avatar} {c.author}</div>
          <div className="comment-text">{c.text}</div>
        </div>
      ))}
      {showComments && (
        <div className="comment-input-row">
          <input className="comment-input" value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a comment…" onKeyDown={e=>e.key==="Enter"&&addComment()}/>
          <button className="comment-send" onClick={addComment}>Post</button>
        </div>
      )}
      <div className="post-actions">
        <button className={`post-action ${isLiked?"liked":""}`} onClick={toggleLike}>
          {isLiked?"❤️":"🤍"} {post.likes}
        </button>
        <button className="post-action" onClick={()=>setShowComments(v=>!v)}>
          💬 {(post.comments||[]).length}
        </button>
        <button className={`post-action ${isSaved?"saved":""}`} onClick={toggleSave}>
          {isSaved?"🔖":"🏷️"} {isSaved?"Saved":"Save"}
        </button>
        <button className="post-action">↗️ Share</button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   CREATE POST MODAL
═══════════════════════════════════════════════════════════════ */
function CreatePostModal({ onClose, onPosted, currentUser }) {
  const [text, setText] = useState("");
  const [tag, setTag] = useState("Post");
  const [posting, setPosting] = useState(false);
  const tags = ["Post","Seva","Gyaan","Event","Adharma"];
  const tagMap = { Post:"post", Seva:"seva", Gyaan:"gyaan", Event:"event", Adharma:"adharma" };

  const submit = async () => {
    if (!text.trim()) return;
    setPosting(true);
    const post = {
      id: uid(), userId: currentUser?.id || "u1", type: tagMap[tag], author: currentUser?.name || "Sadhak",
      avatar: currentUser?.avatar || "🙏", text: text.trim(), likes: 0,
      comments: [], likedBy: [], savedBy: [], ts: Date.now(), tag,
    };
    await DB.set(`sp:post:${post.id}`, post);
    // update user's posts list
    const user = await DB.get("sp:user:u1");
    if (user) { user.myPosts = [post.id, ...(user.myPosts||[])]; await DB.set("sp:user:u1", user); }
    setPosting(false);
    onPosted(post);
    onClose();
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ width:"100%" }} onClick={e=>e.stopPropagation()}>
        <div className="modal-handle"/>
        <div className="modal-title">Create a Post</div>
        <div style={{ padding:"0 20px 12px" }}>
          <div style={{ display:"flex",gap:10,alignItems:"flex-start",marginBottom:14 }}>
            <div className="post-avatar" style={{ width:42,height:42,fontSize:18 }}>{currentUser?.avatar||"🙏"}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:14,fontWeight:700,marginBottom:4 }}>{currentUser?.name||"Sadhak"}</div>
              <div style={{ display:"flex",gap:6,flexWrap:"wrap" }}>
                {tags.map(t=>(
                  <span key={t} onClick={()=>setTag(t)}
                    style={{ padding:"3px 10px",borderRadius:10,fontSize:12,fontWeight:600,cursor:"pointer",
                      background:tag===t?"var(--s)":"var(--s3)",color:tag===t?"white":"var(--br)",
                      border:tag===t?"1px solid var(--s)":"1px solid #F0D090" }}>
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <textarea className="fc" placeholder="Share your thoughts, seva updates, Dharmic wisdom…" value={text} onChange={e=>setText(e.target.value)} style={{ minHeight:130,marginBottom:14 }}/>
          <div style={{ display:"flex",gap:10 }}>
            <button className="btn bo2" style={{ flex:1 }} onClick={onClose}>Cancel</button>
            <button className="btn bp" style={{ flex:2 }} onClick={submit} disabled={!text.trim()||posting}>
              {posting ? <span className="spin">⟳</span> : "Post Now 🙏"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   FEED / HOME SCREEN
═══════════════════════════════════════════════════════════════ */
function FeedScreen({ nav, showToast, currentUser }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState("All");
  const filters = ["All","Seva","Gyaan","Event","Adharma"];

  const loadPosts = async () => {
    const all = await DB.getAll("sp:post:");
    all.sort((a,b) => b.ts - a.ts);
    setPosts(all);
    setLoading(false);
  };

  useEffect(() => { loadPosts(); }, []);

  const updatePost = (updated) => setPosts(p => p.map(x => x.id===updated.id ? updated : x));
  const handlePosted = (post) => { setPosts(p => [post, ...p]); showToast("Posted! 🙏 Jai Shri Ram"); };

  const filtered = filter==="All" ? posts : posts.filter(p => p.tag===filter);

  return (
    <>
      <div className="topbar">
        <div className="topbar-title">Sanatan <em>Path</em></div>
        <div className="topbar-actions">
          <button className="icon-btn" onClick={()=>nav("Notifications")}>🔔</button>
          <button className="icon-btn" onClick={()=>nav("Search")}>🔍</button>
        </div>
      </div>
      <div className="sc">
        {/* Write bar */}
        <div className="write-bar" onClick={()=>setShowCreate(true)}>
          <div className="post-avatar" style={{ width:38,height:38,fontSize:16 }}>{currentUser?.avatar||"🙏"}</div>
          <div className="write-placeholder">Share something with the community…</div>
        </div>

        {/* Filters */}
        <div style={{ display:"flex",gap:8,padding:"10px 16px",overflowX:"auto",scrollbarWidth:"none" }}>
          {filters.map(f=>(
            <span key={f} onClick={()=>setFilter(f)} style={{ padding:"5px 14px",borderRadius:20,fontSize:13,fontWeight:600,cursor:"pointer",flexShrink:0,
              background:filter===f?"var(--s)":"white",color:filter===f?"white":"var(--br)",
              border:filter===f?"1px solid var(--s)":"1px solid var(--bo)" }}>
              {f}
            </span>
          ))}
        </div>

        {loading ? (
          <div className="loading-wrap"><span className="spin" style={{ fontSize:24 }}>⟳</span>Loading feed…</div>
        ) : filtered.length===0 ? (
          <div className="empty"><div className="empty-icon">🕉️</div><div className="empty-text">No posts yet.<br/>Be the first to share!</div></div>
        ) : filtered.map(p=>(
          <PostCard key={p.id} post={p} onUpdate={updatePost} onOpenPost={()=>nav("PostDetail", p)} onOpenProfile={uid=>nav("Profile", uid)} currentUser={currentUser}/>
        ))}
        <div style={{ height:24 }}/>
      </div>
      {showCreate && <CreatePostModal onClose={()=>setShowCreate(false)} onPosted={handlePosted} currentUser={currentUser}/>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   POST DETAIL SCREEN
═══════════════════════════════════════════════════════════════ */
function PostDetail({ post: initialPost, goBack, currentUser }) {
  const [post, setPost] = useState(initialPost);
  const [commentText, setCommentText] = useState("");
  const isLiked = post.likedBy?.includes("u1");

  const toggleLike = async () => {
    const likedBy = post.likedBy || [];
    const updated = { ...post, likedBy: isLiked ? likedBy.filter(x=>x!=="u1") : [...likedBy,"u1"], likes: isLiked ? post.likes-1 : post.likes+1 };
    await DB.set(`sp:post:${post.id}`, updated);
    setPost(updated);
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    const nc = { id:uid(), author:currentUser?.name||"Sadhak", avatar:currentUser?.avatar||"🙏", text:commentText.trim(), ts:Date.now() };
    const updated = { ...post, comments:[...(post.comments||[]),nc] };
    await DB.set(`sp:post:${post.id}`, updated);
    setPost(updated);
    setCommentText("");
  };

  return (
    <>
      <div className="backbar">
        <button className="back-btn" onClick={goBack}>←</button>
        <div className="backbar-title">Post</div>
      </div>
      <div className="sc">
        <div style={{ padding:"14px 16px 0" }}>
          <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:10 }}>
            <div className="post-avatar">{post.avatar}</div>
            <div>
              <div style={{ fontSize:15,fontWeight:700,color:"var(--deep)" }}>{post.author}</div>
              <div style={{ fontSize:12,color:"var(--mu)" }}>{timeAgo(post.ts)}</div>
            </div>
            <span className={`post-tag tag-${post.type}`} style={{ marginLeft:"auto" }}>{post.tag}</span>
          </div>
          <div style={{ fontSize:15,lineHeight:1.7,color:"var(--deep)",marginBottom:16,whiteSpace:"pre-wrap" }}>{post.text}</div>
          <div style={{ display:"flex",gap:16,marginBottom:16,borderTop:"1px solid var(--b2)",paddingTop:12 }}>
            <button style={{ display:"flex",alignItems:"center",gap:6,background:"none",border:"none",cursor:"pointer",fontSize:14,color:isLiked?"#E53935":"var(--mu)",fontFamily:"'Outfit',sans-serif" }} onClick={toggleLike}>
              {isLiked?"❤️":"🤍"} {post.likes} Likes
            </button>
            <span style={{ fontSize:14,color:"var(--mu)" }}>💬 {(post.comments||[]).length} Comments</span>
          </div>
        </div>
        <div style={{ borderTop:"1px solid var(--b2)",padding:"12px 16px 8px" }}>
          <div style={{ fontSize:13,fontWeight:700,color:"var(--deep)",marginBottom:10 }}>Comments</div>
          {(post.comments||[]).length===0 && (
            <div style={{ fontSize:13,color:"var(--mu)",textAlign:"center",padding:"16px 0" }}>No comments yet. Be the first! 🙏</div>
          )}
          {(post.comments||[]).map((c,i)=>(
            <div key={i} style={{ marginBottom:12 }}>
              <div style={{ display:"flex",gap:8,alignItems:"center",marginBottom:4 }}>
                <div style={{ width:30,height:30,borderRadius:"50%",background:"linear-gradient(135deg,var(--s),#F5A030)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14 }}>{c.avatar}</div>
                <div>
                  <div style={{ fontSize:13,fontWeight:700,color:"var(--deep)" }}>{c.author}</div>
                  <div style={{ fontSize:11,color:"var(--mu)" }}>{timeAgo(c.ts)}</div>
                </div>
              </div>
              <div style={{ paddingLeft:38,fontSize:14,color:"var(--br)",lineHeight:1.5 }}>{c.text}</div>
            </div>
          ))}
        </div>
        <div style={{ height:80 }}/>
      </div>
      <div style={{ position:"absolute",bottom:72,left:0,right:0,padding:"8px 14px",background:"white",borderTop:"1px solid var(--b2)",display:"flex",gap:8 }}>
        <div style={{ width:34,height:34,borderRadius:"50%",background:"linear-gradient(135deg,var(--s),#F5A030)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0 }}>{currentUser?.avatar||"🙏"}</div>
        <input className="comment-input" style={{ flex:1 }} value={commentText} onChange={e=>setCommentText(e.target.value)} placeholder="Write a comment…" onKeyDown={e=>e.key==="Enter"&&addComment()}/>
        <button className="comment-send" onClick={addComment}>Post</button>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   GYAAN SCREEN
═══════════════════════════════════════════════════════════════ */
function GyaanScreen({ nav, showToast, currentUser }) {
  const [tab, setTab] = useState("Feed");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const scriptures = [
    { title:"Bhagavad Gita", desc:"Sacred dialogue between Lord Krishna and Arjuna.", count:"18 Chapters" },
    { title:"Vedas", desc:"The eternal wisdom of rishis in Vedic Sanskrit.", count:"4 Collections" },
    { title:"Upanishads", desc:"Philosophical texts on the nature of Brahman.", count:"108 Texts" },
    { title:"Puranas", desc:"Ancient texts with divine stories and cosmology.", count:"18 Texts" },
    { title:"Ramayana", desc:"The epic journey of Lord Rama.", count:"7 Kandas" },
  ];

  useEffect(()=>{
    DB.getAll("sp:post:").then(all=>{
      setPosts(all.filter(p=>p.type==="gyaan").sort((a,b)=>b.ts-a.ts));
      setLoading(false);
    });
  },[]);

  const updatePost = (u) => setPosts(p=>p.map(x=>x.id===u.id?u:x));
  const handlePosted = (p) => { setPosts(prev=>[p,...prev]); showToast("Posted to Gyaan! 📚"); };

  return (
    <>
      <div className="topbar">
        <div className="topbar-title">Sanatan <em>Gyaan</em></div>
        <div className="topbar-actions">
          <button className="icon-btn" onClick={()=>setShowCreate(true)}>✏️</button>
        </div>
      </div>
      <div className="sc">
        <div className="tabs" style={{ padding:"0 16px",marginBottom:0 }}>
          {["Feed","Scriptures"].map(t=>(
            <div key={t} className={`tab ${tab===t?"act":""}`} onClick={()=>setTab(t)}>{t}</div>
          ))}
        </div>

        {tab==="Feed" && (
          loading ? <div className="loading-wrap"><span className="spin" style={{ fontSize:24 }}>⟳</span></div>
          : posts.length===0
            ? <div className="empty"><div className="empty-icon">📖</div><div className="empty-text">No Gyaan posts yet.<br/>Share some wisdom!</div>
                <button className="btn bp bsm" onClick={()=>setShowCreate(true)}>Share Wisdom</button></div>
            : <>{posts.map(p=><PostCard key={p.id} post={p} onUpdate={updatePost} onOpenPost={()=>nav("PostDetail",p)} currentUser={currentUser}/>)}<div style={{ height:24 }}/></>
        )}

        {tab==="Scriptures" && (
          <div style={{ padding:"12px 0 24px" }}>
            <div className="card" style={{ margin:"0 16px" }}>
              {scriptures.map((s,i)=>(
                <div key={i} onClick={()=>showToast(`Opening ${s.title}…`)}
                  style={{ padding:"14px 16px",borderBottom:i<scriptures.length-1?"1px solid var(--b2)":"none",cursor:"pointer" }}
                  onMouseEnter={e=>e.currentTarget.style.background="var(--s4)"}
                  onMouseLeave={e=>e.currentTarget.style.background="white"}>
                  <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:17,fontWeight:700,marginBottom:3 }}>{s.title}</div>
                  <div style={{ fontSize:12,color:"var(--mu)",marginBottom:6,lineHeight:1.5 }}>{s.desc}</div>
                  <div style={{ display:"flex",justifyContent:"space-between" }}>
                    <span style={{ color:"var(--s)",fontSize:12,fontWeight:600 }}>{s.count}</span>
                    <span className="bg" style={{ fontSize:12 }}>Read More →</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {showCreate && <CreatePostModal onClose={()=>setShowCreate(false)} onPosted={handlePosted} currentUser={currentUser}/>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SEVA SCREEN
═══════════════════════════════════════════════════════════════ */
function SevaScreen({ nav, showToast, currentUser }) {
  const [tab, setTab] = useState("Feed");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const campaigns = [
    { title:"Annadaan: Feed the Hungry", desc:"Providing meals to underprivileged children and elderly across Chattogram.", vols:"50+", loc:"Chattogram", raised:"tk1,24,000", goal:"tk2,00,000" },
    { title:"Gau Seva: Cow Shelter Drive", desc:"Rescue and care for abandoned cows across rural Dhaka.", vols:"30+", loc:"Dhaka", raised:"tk78,500", goal:"tk1,50,000" },
    { title:"Temple Renovation Drive", desc:"Restoring ancient temples in Varanasi to preserve our Sylhet.", vols:"75+", loc:"Sylhet", raised:"tk3,10,000", goal:"tk5,00,000" },
  ];

  useEffect(()=>{
    DB.getAll("sp:post:").then(all=>{
      setPosts(all.filter(p=>p.type==="seva").sort((a,b)=>b.ts-a.ts));
      setLoading(false);
    });
  },[]);

  const updatePost = (u) => setPosts(p=>p.map(x=>x.id===u.id?u:x));
  const handlePosted = (p) => { setPosts(prev=>[p,...prev]); showToast("Seva post added! 🤝"); };

  return (
    <>
      <div className="topbar">
        <div className="topbar-title">Selfless <em>Seva</em></div>
        <div className="topbar-actions">
          <button className="icon-btn" onClick={()=>setShowCreate(true)}>✏️</button>
        </div>
      </div>
      <div className="sc">
        <div className="tabs" style={{ padding:"0 16px" }}>
          {["Feed","Campaigns"].map(t=>(
            <div key={t} className={`tab ${tab===t?"act":""}`} onClick={()=>setTab(t)}>{t}</div>
          ))}
        </div>

        {tab==="Feed" && (
          loading ? <div className="loading-wrap"><span className="spin" style={{ fontSize:24 }}>⟳</span></div>
          : posts.length===0
            ? <div className="empty"><div className="empty-icon">🤝</div><div className="empty-text">No Seva posts yet.<br/>Share your seva work!</div>
                <button className="btn bp bsm" onClick={()=>setShowCreate(true)}>Share Seva</button></div>
            : <>{posts.map(p=><PostCard key={p.id} post={p} onUpdate={updatePost} onOpenPost={()=>nav("PostDetail",p)} currentUser={currentUser}/>)}<div style={{ height:24 }}/></>
        )}

        {tab==="Campaigns" && (
          <div style={{ padding:"12px 0 24px" }}>
            {campaigns.map((c,i)=>{
              const pct = Math.round((parseInt(c.raised.replace(/[₹,]/g,""))/parseInt(c.goal.replace(/[₹,]/g,"")))*100);
              return (
                <div className="card" key={i} style={{ margin:"0 16px 14px" }}>
                  <Illus name="seva" h={100}/>
                  <div style={{ padding:"14px 16px 16px" }}>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6 }}>
                      <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:17,fontWeight:700,flex:1 }}>{c.title}</div>
                      <span style={{ background:"var(--gbg)",color:"var(--gr)",fontSize:11,fontWeight:700,padding:"3px 8px",borderRadius:20,whiteSpace:"nowrap",marginLeft:8 }}>Active</span>
                    </div>
                    <div style={{ fontSize:13,color:"var(--mu)",lineHeight:1.5,marginBottom:10 }}>{c.desc}</div>
                    <div style={{ background:"var(--b2)",borderRadius:8,height:6,marginBottom:6,overflow:"hidden" }}>
                      <div style={{ width:`${pct}%`,height:"100%",background:"var(--s)",borderRadius:8 }}/>
                    </div>
                    <div style={{ display:"flex",justifyContent:"space-between",fontSize:12,color:"var(--mu)",marginBottom:12 }}>
                      <span>Raised: <b style={{ color:"var(--s)" }}>{c.raised}</b></span><span>Goal: {c.goal}</span>
                    </div>
                    <div style={{ display:"flex",justifyContent:"space-between",fontSize:12,color:"var(--mu)",marginBottom:12 }}>
                      <span>👥 {c.vols} volunteers</span><span>📍 {c.loc}</span>
                    </div>
                    <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10 }}>
                      <button className="btn bp" onClick={()=>showToast(`Joined: ${c.title} 🙏`)}>Join Now</button>
                      <button className="btn bo2" onClick={()=>showToast("Donation page opening...")}>Donate</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {showCreate && <CreatePostModal onClose={()=>setShowCreate(false)} onPosted={handlePosted} currentUser={currentUser}/>}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   REPORT SCREEN
═══════════════════════════════════════════════════════════════ */
function ReportScreen({ showToast, currentUser }) {
  const [tab, setTab] = useState("Submit");
  const [sel, setSel] = useState(null);
  const [cat, setCat] = useState("");
  const [loc, setLoc] = useState("");
  const [desc, setDesc] = useState("");
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(()=>{
    DB.get("sp:reports").then(r=>setReports(r||[]));
  },[]);

  const types = [
    {k:"temple",l:"Temple Issues",i:"🛕"},{k:"cow",l:"Cow Protection",i:"🐄"},
    {k:"mis",l:"Misrepresentation",i:"📋"},{k:"guru",l:"Fake Gurus",i:"👥"},
    {k:"land",l:"Land Grab",i:"🏚️"},{k:"other",l:"Other Adharma",i:"⚠️"},
  ];

  const submit = async () => {
    if (!sel) return showToast("Please select a report type");
    if (!cat) return showToast("Please select a category");
    if (!desc.trim()) return showToast("Please describe the incident");
    setLoading(true);
    const report = {
      id: uid(), type: sel, category: cat, location: loc, description: desc,
      author: currentUser?.name||"Sadhak", avatar: currentUser?.avatar||"🙏",
      status: "Pending Review", ts: Date.now(),
    };
    const updated = [report, ...reports];
    await DB.set("sp:reports", updated);
    setReports(updated);
    // also post to feed
    const post = {
      id: uid(), type:"adharma", tag:"Adharma",
      author: currentUser?.name||"Sadhak", avatar: currentUser?.avatar||"🙏",
      text: `Filed a report — ${cat} in ${loc||"unspecified location"}.\n\n${desc}`,
      likes:0, comments:[], likedBy:[], savedBy:[], ts:Date.now(),
    };
    await DB.set(`sp:post:${post.id}`, post);
    setSel(null); setCat(""); setLoc(""); setDesc("");
    setLoading(false);
    setSubmitted(true);
    setTab("My Reports");
    showToast("Report submitted! Jai Shri Ram 🙏");
  };

  return (
    <>
      <div className="topbar">
        <div className="topbar-title">Report <em>Adharma</em></div>
      </div>
      <div className="sc">
        <div className="tabs" style={{ padding:"0 16px" }}>
          {["Submit","My Reports"].map(t=>(
            <div key={t} className={`tab ${tab===t?"act":""}`} onClick={()=>setTab(t)}>{t}</div>
          ))}
        </div>

        {tab==="Submit" && (
          <div style={{ paddingBottom:24 }}>
            <div style={{ padding:"14px 16px 10px" }}>
              <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:4 }}>What would you like to report?</div>
              <div style={{ fontSize:13,color:"var(--mu)" }}>All reports are reviewed by the Dharma Sabha</div>
            </div>
            <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,padding:"0 16px 16px" }}>
              {types.map(t=>(
                <div key={t.k} className={`rchip ${sel===t.k?"sel":""}`} onClick={()=>setSel(sel===t.k?null:t.k)}>
                  <span style={{ fontSize:22 }}>{t.i}</span><span>{t.l}</span>
                </div>
              ))}
            </div>
            <div className="fg">
              <label className="fl">Category</label>
              <select className="fc" value={cat} onChange={e=>setCat(e.target.value)}>
                <option value="">Select a category</option>
                <option>Encroachment</option><option>Desecration</option>
                <option>Financial Fraud</option><option>False Teachings</option>
                <option>Animal Cruelty</option><option>Land Dispute</option><option>Other</option>
              </select>
            </div>
            <div className="fg">
              <label className="fl">Location</label>
              <input className="fc" placeholder="City, State" value={loc} onChange={e=>setLoc(e.target.value)}/>
            </div>
            <div className="fg">
              <label className="fl">Description</label>
              <textarea className="fc" placeholder="Describe the incident in detail…" value={desc} onChange={e=>setDesc(e.target.value)}/>
            </div>
            <div className="fg">
              <label className="fl">Evidence</label>
              <div style={{ border:"2px dashed var(--bo)",borderRadius:10,padding:20,textAlign:"center",cursor:"pointer",color:"var(--mu)",fontSize:14 }}
                onClick={()=>showToast("File picker coming soon")}>📎 Upload photos / videos</div>
            </div>
            <div style={{ padding:"0 16px" }}>
              <button className="btn bp" onClick={submit} disabled={loading}>
                {loading ? <span className="spin">⟳</span> : "Submit Report 🙏"}
              </button>
            </div>
          </div>
        )}

        {tab==="My Reports" && (
          <div style={{ padding:"12px 0 24px" }}>
            {reports.length===0
              ? <div className="empty"><div className="empty-icon">🛡️</div><div className="empty-text">No reports submitted yet.<br/>Stand up for Dharma!</div></div>
              : reports.map((r,i)=>(
                <div key={i} className="card" style={{ margin:"0 16px 12px" }}>
                  <div style={{ padding:"12px 14px" }}>
                    <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6 }}>
                      <div style={{ fontWeight:700,fontSize:15 }}>{r.category} — {r.location||"N/A"}</div>
                      <span style={{ background:"#FFF9C4",color:"#F57F17",fontSize:11,fontWeight:700,padding:"2px 8px",borderRadius:20 }}>{r.status}</span>
                    </div>
                    <div style={{ fontSize:13,color:"var(--mu)",marginBottom:6,lineHeight:1.5 }}>{r.description}</div>
                    <div style={{ fontSize:11,color:"var(--mu)" }}>{timeAgo(r.ts)}</div>
                  </div>
                </div>
              ))
            }
          </div>
        )}
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PROFILE SCREEN
═══════════════════════════════════════════════════════════════ */
function ProfileScreen({ nav, showToast, currentUser, setCurrentUser, userId }) {
  const [user, setUser] = useState(null);
  const [myPosts, setMyPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [tab, setTab] = useState("Posts");
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState("");

  const isCurrentProfile = user?.id === currentUser?.id;
  const isFollowing = !isCurrentProfile && (currentUser?.followingList || []).includes(user?.id);
  const followerCount = user?.followersList?.length ?? user?.followers ?? 0;
  const followingCount = user?.followingList?.length ?? user?.following ?? 0;

  useEffect(()=>{
    const load = async () => {
      const activeId = userId || currentUser?.id || "u1";
      const key = `sp:user:${activeId}`;
      const u = await DB.get(key) || await DB.get("sp:user:u1");
      const all = await DB.getAll("sp:post:");
      setUser(u);
      setEditName(u?.name||"Sadhak");
      const mine = all.filter(p=>p.userId===(u?.id||"u1")).sort((a,b)=>b.ts-a.ts);
      const saved = all.filter(p=>(p.savedBy||[]).includes(currentUser?.id||"u1")).sort((a,b)=>b.ts-a.ts);
      setMyPosts(mine);
      setSavedPosts(saved);
      setLoading(false);
    };
    load();
  },[userId, currentUser]);

  const availableTabs = user?.id===currentUser?.id ? ["Posts","Saved"] : ["Posts"];

  const saveProfile = async () => {
    const updated = { ...user, name: editName };
    await DB.set(`sp:user:${updated.id}`, updated);
    setUser(updated);
    if (updated.id === currentUser?.id) setCurrentUser(updated);
    setEditMode(false);
    showToast("Profile updated! 🙏");
  };

  const addKarma = async (pts) => {
    const updated = { ...user, karma: Math.min(100, (user.karma||0)+pts) };
    await DB.set(`sp:user:${updated.id}`, updated);
    setUser(updated);
    if (updated.id === currentUser?.id) setCurrentUser(updated);
    showToast(`+${pts} Karma earned! 🕉️`);
  };

  const toggleFollow = async () => {
    if (!user || !currentUser || user.id === currentUser.id) return;
    const updatedCurrent = { ...currentUser, followingList:[...(currentUser.followingList||[])] };
    const updatedOther = { ...user, followersList:[...(user.followersList||[])] };
    if (updatedCurrent.followingList.includes(user.id)) {
      updatedCurrent.followingList = updatedCurrent.followingList.filter(x=>x!==user.id);
      updatedOther.followersList = updatedOther.followersList.filter(x=>x!==currentUser.id);
      showToast(`Unfollowed ${updatedOther.name}`);
    } else {
      updatedCurrent.followingList.push(user.id);
      updatedOther.followersList.push(currentUser.id);
      showToast(`Following ${updatedOther.name}`);
    }
    updatedCurrent.following = updatedCurrent.followingList.length;
    updatedOther.followers = updatedOther.followersList.length;
    await DB.set(`sp:user:${updatedCurrent.id}`, updatedCurrent);
    await DB.set(`sp:user:${updatedOther.id}`, updatedOther);
    setCurrentUser(updatedCurrent);
    setUser(updatedOther);
  };

  const startChat = () => {
    if (!user || !currentUser || user.id === currentUser.id) return;
    nav("Chat", user.id);
  };

  if (loading) return <div className="loading-wrap"><span className="spin" style={{ fontSize:24 }}>⟳</span></div>;

  const karma = user?.karma||78; const r=48;
  const circ = 2*Math.PI*r; const off = circ-(karma/100)*circ;

  return (
    <>
      <div className="topbar">
        <div className="topbar-title">{user?.id===currentUser?.id ? "My" : "Profile of"} <em>{user?.name||"User"}</em></div>
        <div className="topbar-actions">
          {user?.id===currentUser?.id && (
            <button className="icon-btn" onClick={()=>setEditMode(v=>!v)}>{editMode?"✓":"✏️"}</button>
          )}
        </div>
      </div>
      <div className="sc">
        {/* Hero card */}
        <div className="card cp" style={{ margin:"12px 16px 14px" }}>
          <div style={{ display:"flex",alignItems:"center",gap:14,marginBottom:14 }}>
            <div style={{ position:"relative" }}>
              <div className="ar">{user?.avatar||"🙏"}</div>
              <div className="lv">Lv.{user?.level||3}</div>
            </div>
            <div style={{ flex:1 }}>
              {editMode
                ? <input className="fc" style={{ marginBottom:6,padding:"8px 12px",fontSize:16,fontWeight:700 }} value={editName} onChange={e=>setEditName(e.target.value)}/>
                : <div style={{ fontFamily:"'Yatra One',cursive",fontSize:22,color:"var(--deep)",marginBottom:4 }}>{user?.name}</div>
              }
              <div style={{ display:"flex",gap:6,flexWrap:"wrap" }}>
                <span style={{ background:"var(--s3)",color:"var(--br)",fontSize:11,fontWeight:600,padding:"3px 9px",borderRadius:8,border:"1px solid #F0D090" }}>Sadhak</span>
                <span style={{ background:"var(--s3)",color:"var(--br)",fontSize:11,fontWeight:600,padding:"3px 9px",borderRadius:8,border:"1px solid #F0D090" }}>📍 {user?.location}</span>
              </div>
              {editMode && <button className="btn bp bsm" style={{ marginTop:8 }} onClick={saveProfile}>Save Profile</button>}
            </div>
          </div>

          <div style={{ display:"flex",justifyContent:"center",marginBottom:14 }}>
            <div className="kr">
              <svg width="120" height="120" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r={r} fill="none" stroke="#EDE3D5" strokeWidth="9"/>
                <circle cx="60" cy="60" r={r} fill="none" stroke="#E8820C" strokeWidth="9" strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"/>
              </svg>
              <div className="kc">
                <div className="kn">{karma}</div>
                <div className="kl">Karma</div>
              </div>
            </div>
          </div>

          <div style={{ display:"flex",gap:10 }}>
            {[{n:followerCount,l:"Followers"},{n:followingCount,l:"Following"},{n:myPosts.length,l:"Posts"}].map((s,i)=>(
              <div key={i} className="stat-box">
                <div className="stat-num">{s.n}</div>
                <div className="stat-lbl">{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Badges */}
        <div style={{ padding:"0 16px",marginBottom:14 }}>
          <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:10 }}>Badges</div>
          <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10 }}>
            {(user?.badges||[]).map((b,i)=>(
              <div key={i} style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:5 }}>
                <div className={`bdg ${b.e?"e":"l"}`}>{b.i}</div>
                <div style={{ fontSize:9,fontWeight:600,textAlign:"center",color:"var(--deep)",lineHeight:1.3 }}>{b.n}</div>
              </div>
            ))}
          </div>
          <button className="btn bp bsm" style={{ marginTop:10 }} onClick={()=>addKarma(5)}>🕉️ Daily Check-in (+5 Karma)</button>
          {!isCurrentProfile && (
            <div style={{ display:"flex",gap:10,marginTop:12 }}>
              <button className={`btn ${isFollowing?"bo2":"bp"}`} style={{ flex:1 }} onClick={toggleFollow}>
                {isFollowing ? "Following" : "Follow"}
              </button>
              <button className="btn bo2" style={{ flex:1 }} onClick={startChat}>💬 Message</button>
            </div>
          )}
        </div>

        {/* Posts / Saved */}
        <div className="tabs" style={{ padding:"0 16px",marginBottom:8 }}>
          {availableTabs.map(t=>(
            <div key={t} className={`tab ${tab===t?"act":""}`} onClick={()=>setTab(t)}>{t}</div>
          ))}
        </div>

        {tab==="Posts" && (
          myPosts.length===0
            ? <div className="empty"><div className="empty-icon">📝</div><div className="empty-text">No posts yet.</div></div>
            : myPosts.map(p=>(
              <div key={p.id} className="card" style={{ margin:"0 16px 10px",padding:"12px 14px",cursor:"pointer" }}>
                <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4 }}>
                  <span className={`post-tag tag-${p.type}`}>{p.tag}</span>
                  <span style={{ fontSize:11,color:"var(--mu)" }}>{timeAgo(p.ts)}</span>
                </div>
                <div style={{ fontSize:14,color:"var(--deep)",lineHeight:1.5 }}>{p.text.slice(0,100)}{p.text.length>100?"…":""}</div>
                <div style={{ fontSize:12,color:"var(--mu)",marginTop:6 }}>❤️ {p.likes} · 💬 {(p.comments||[]).length}</div>
              </div>
            ))
        )}

        {tab==="Saved" && (
          savedPosts.length===0
            ? <div className="empty"><div className="empty-icon">🔖</div><div className="empty-text">No saved posts yet.</div></div>
            : savedPosts.map(p=>(
              <div key={p.id} className="card" style={{ margin:"0 16px 10px",padding:"12px 14px",cursor:"pointer" }}>
                <div style={{ display:"flex",gap:8,alignItems:"center",marginBottom:6 }}>
                  <div style={{ width:28,height:28,borderRadius:"50%",background:"linear-gradient(135deg,var(--s),#F5A030)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13 }}>{p.avatar}</div>
                  <div style={{ fontSize:13,fontWeight:700 }}>{p.author}</div>
                  <span className={`post-tag tag-${p.type}`} style={{ marginLeft:"auto" }}>{p.tag}</span>
                </div>
                <div style={{ fontSize:14,color:"var(--deep)",lineHeight:1.5 }}>{p.text.slice(0,90)}{p.text.length>90?"…":""}</div>
              </div>
            ))
        )}

        {/* Menu */}
        <div style={{ marginTop:14 }}>
          {[
            {i:"🔔",l:"Notifications",a:()=>nav("Notifications")},
            {i:"⚙️",l:"Settings",a:()=>nav("Settings")},
            {i:"❓",l:"Help & Support",a:()=>nav("HelpSupport")},
            {i:"🔗",l:"Invite Friends",a:()=>nav("InviteFriends")},
          ].map((m,i)=>(
            <div key={i} onClick={m.a}
              style={{ margin:"0 16px 8px",background:"white",borderRadius:10,border:"1px solid var(--b2)",padding:"13px 14px",display:"flex",alignItems:"center",justifyContent:"space-between",cursor:"pointer" }}
              onMouseEnter={e=>e.currentTarget.style.background="var(--s4)"}
              onMouseLeave={e=>e.currentTarget.style.background="white"}>
              <div style={{ display:"flex",alignItems:"center",gap:10,fontSize:14,fontWeight:500 }}><span>{m.i}</span><span>{m.l}</span></div>
              <span style={{ color:"var(--mu)",fontSize:16 }}>›</span>
            </div>
          ))}
        </div>
        <div style={{ height:24 }}/>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   NOTIFICATIONS SCREEN
═══════════════════════════════════════════════════════════════ */
function NotificationsScreen({ goBack }) {
  const notifs = [
    { i:"❤️", text:"Rajan Das liked your post", t: Date.now()-120000 },
    { i:"💬", text:"Swami Prakash commented: \"Jai Shri Ram! 🙏\"", t: Date.now()-900000 },
    { i:"🤝", text:"Gita Paul started following you", t: Date.now()-3600000 },
    { i:"📢", text:"Dharma Sabha: New event — Ram Navami April 6", t: Date.now()-7200000 },
    { i:"🛡️", text:"Your adharma report is under review", t: Date.now()-86400000 },
  ];
  return (
    <>
      <div className="backbar"><button className="back-btn" onClick={goBack}>←</button><div className="backbar-title">Notifications</div></div>
      <div className="sc">
        {notifs.map((n,i)=>(
          <div key={i} style={{ padding:"13px 16px",borderBottom:"1px solid var(--b2)",display:"flex",gap:12,alignItems:"center",background:"white",marginBottom:1 }}>
            <div style={{ width:40,height:40,borderRadius:"50%",background:"var(--s3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0 }}>{n.i}</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:14,color:"var(--deep)",lineHeight:1.4 }}>{n.text}</div>
              <div style={{ fontSize:11,color:"var(--mu)",marginTop:3 }}>{timeAgo(n.t)}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SEARCH SCREEN
═══════════════════════════════════════════════════════════════ */
function SearchScreen({ goBack, nav, currentUser, showToast }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const search = async (query) => {
    if (!query.trim()) { setResults([]); return; }
    setSearching(true);
    const all = await DB.getAll("sp:post:");
    const filtered = all.filter(p =>
      p.text.toLowerCase().includes(query.toLowerCase()) ||
      p.author.toLowerCase().includes(query.toLowerCase()) ||
      p.tag.toLowerCase().includes(query.toLowerCase())
    ).sort((a,b)=>b.ts-a.ts);
    setResults(filtered);
    setSearching(false);
  };

  const updatePost = (u) => setResults(r=>r.map(x=>x.id===u.id?u:x));

  return (
    <>
      <div className="backbar"><button className="back-btn" onClick={goBack}>←</button><div className="backbar-title">Search</div></div>
      <div className="sc">
        <div className="sb" style={{ margin:"10px 16px 12px" }}>
          <span style={{ fontSize:16,color:"var(--mu)" }}>🔍</span>
          <input placeholder="Search posts, topics, people…" value={q} onChange={e=>{ setQ(e.target.value); search(e.target.value); }} autoFocus/>
          {q && <span onClick={()=>{ setQ(""); setResults([]); }} style={{ cursor:"pointer",fontSize:14,color:"var(--mu)" }}>✕</span>}
        </div>
        {searching && <div className="loading-wrap"><span className="spin" style={{ fontSize:20 }}>⟳</span></div>}
        {!searching && q && results.length===0 && (
          <div className="empty"><div className="empty-icon">🔍</div><div className="empty-text">No results for "{q}"</div></div>
        )}
        {!searching && results.map(p=>(
          <PostCard key={p.id} post={p} onUpdate={updatePost} onOpenPost={()=>nav("PostDetail",p)} currentUser={currentUser}/>
        ))}
        {!q && (
          <div style={{ padding:"20px 16px" }}>
            <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:12 }}>Trending Topics</div>
            {["#BhagavadGita","#GauSeva","#Annadaan","#RamNavami","#DharmaDefense"].map((t,i)=>(
              <div key={i} onClick={()=>{ setQ(t.slice(1)); search(t.slice(1)); }}
                style={{ padding:"10px 14px",background:"white",borderRadius:10,border:"1px solid var(--b2)",marginBottom:8,cursor:"pointer",fontSize:14,fontWeight:600,color:"var(--s)" }}>
                {t}
              </div>
            ))}
          </div>
        )}
        <div style={{ height:24 }}/>
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   AI CHAT PANEL
═══════════════════════════════════════════════════════════════ */
function AIPanel({ onClose }) {
  const [msgs, setMsgs] = useState([{ role:"ai", text:"Namaste! 🙏 I am your Dharma guide. Ask me anything about scriptures, mantras, karma, or Vedic wisdom." }]);
  const [inp, setInp] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);
  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:"smooth"}); },[msgs]);

  const send = async () => {
    const text = inp.trim(); if (!text||loading) return;
    setInp(""); setMsgs(p=>[...p,{role:"user",text}]); setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        model:"claude-sonnet-4-20250514",max_tokens:800,
        system:"You are a knowledgeable Dharma guide for the Sanatan Path app. Answer questions about Hindu scriptures, mantras, karma, yoga, and Vedic philosophy. Keep responses warm, concise (2-3 sentences). Occasionally use Sanskrit terms. Sign off with 🙏 Jai Shri Ram when appropriate.",
        messages:msgs.concat({role:"user",content:text}).map(m=>({role:m.role==="user"?"user":"assistant",content:m.text}))
      })});
      const data = await res.json();
      setMsgs(p=>[...p,{role:"ai",text:data.content?.[0]?.text||"🙏 Please try again."}]);
    } catch { setMsgs(p=>[...p,{role:"ai",text:"🙏 Connection issue. Please try again."}]); }
    finally { setLoading(false); }
  };

  return (
    <div className="aip">
      <div className="aih">
        <div><div className="aiht">🔥 Dharma AI Guide</div><div className="aihs">Vedic wisdom powered by Sanatan Path</div></div>
        <button className="aic" onClick={onClose}>✕</button>
      </div>
      <div className="aim">
        {msgs.map((m,i)=><div key={i} className={`msg ${m.role}`}>{m.text}</div>)}
        {loading && <div className="msg ai" style={{ opacity:.6 }}>Contemplating… 🕉️</div>}
        <div ref={endRef}/>
      </div>
      <div className="air">
        <input className="aii" value={inp} onChange={e=>setInp(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask about Dharma…"/>
        <button className="ais" onClick={send}>➤</button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   APP ROOT
═══════════════════════════════════════════════════════════════ */
const chatThreadKey = (a,b) => {
  if (!a || !b) return "";
  const ids = [a,b].sort();
  return `sp:chat:${ids[0]}:${ids[1]}`;
};

const chatThreadId = (participants) => {
  if (!Array.isArray(participants) || participants.length === 0) return "";
  return participants.slice().sort().join(":");
};

const chatStorageKey = (threadId) => `sp:chat:${threadId}`;

function MessagesScreen({ nav, showToast, currentUser }) {
  const [threads, setThreads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!currentUser) return;
      const allUsers = await DB.getAll("sp:user:");
      const chats = await DB.getAll("sp:chat:");
      const myThreads = chats
        .map(c => ({ ...c, id: c.id || chatThreadId(c.participants) }))
        .filter(c => Array.isArray(c.participants) && c.participants.includes(currentUser.id))
        .sort((a,b) => (b.updatedAt||0) - (a.updatedAt||0));
      setUsers(allUsers);
      setThreads(myThreads);
      setLoading(false);
    };
    load();
  }, [currentUser?.id]);

  const getUser = (id) => users.find(u => u.id === id) || { name:"Unknown", avatar:"👤" };
  const otherUsers = users.filter(u => u.id !== currentUser?.id);

  if (loading) return <div className="loading-wrap"><span className="spin" style={{ fontSize:24 }}>⟳</span></div>;

  return (
    <div className="sc">
      <div className="topbar">
        <div className="topbar-title">Chats</div>
        <button className="btn bo2" style={{ padding:"8px 12px", fontSize:13 }} onClick={() => nav("CreateGroup")}>+ Group</button>
      </div>
      <div className="card cp" style={{ margin:"12px 16px 14px" }}>
        <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:10 }}>Conversations</div>
        {threads.length > 0 ? threads.map((thread) => {
          const isGroup = Array.isArray(thread.participants) && thread.participants.length > 2;
          const otherId = thread.participants.find(id => id !== currentUser.id);
          const user = getUser(otherId);
          const title = thread.title || (isGroup ? `Group chat (${thread.participants.length})` : user.name);
          const last = (thread.messages||[]).slice(-1)[0];
          return (
            <button key={thread.id || thread.participants.join(":")} className="card cp" style={{ textAlign:"left", marginBottom:10, width:"100%", border:"1px solid var(--b2)", background:"white" }} onClick={() => nav("Chat", thread)}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div className="ar" style={{ width:44, height:44, fontSize:18 }}>{user.avatar||"👤"}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700 }}>{title}</div>
                  <div style={{ color:"var(--mu)", fontSize:13, marginTop:4 }}>{last ? last.text.slice(0,60) : isGroup ? "Open the group and chat together." : "Start a new conversation."}</div>
                </div>
              </div>
            </button>
          );
        }) : (
          <div className="empty" style={{ padding:"20px 0" }}>
            <div className="empty-icon">💬</div>
            <div className="empty-text">No messages yet. Pick a friend and start a conversation.</div>
          </div>
        )}
      </div>

      <div className="card cp" style={{ margin:"0 16px 16px" }}>
        <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:10 }}>New Message</div>
        <div style={{ display:"grid", gap:10 }}>
          {otherUsers.map(u => (
            <button key={u.id} className="btn bp" style={{ justifyContent:"space-between" }} onClick={() => nav("Chat", u.id)}>
              <span>{u.avatar} {u.name}</span>
              <span style={{ opacity:0.7 }}>➤</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function CreateGroupScreen({ goBack, nav, currentUser, showToast }) {
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!currentUser) return;
      const allUsers = await DB.getAll("sp:user:");
      setUsers(allUsers.filter(u => u.id !== currentUser.id));
      setLoading(false);
    };
    load();
  }, [currentUser?.id]);

  const toggleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const createGroup = async () => {
    if (!currentUser) return;
    if (selected.length === 0) {
      showToast("Select at least one friend for the group.");
      return;
    }
    const participants = [currentUser.id, ...selected];
    const threadId = `group:${Date.now()}-${Math.random().toString(36).slice(2,6)}`;
    const title = name.trim() || `Group with ${selected.length} friend${selected.length > 1 ? "s" : ""}`;
    const thread = { id: threadId, participants, title, messages: [], updatedAt: Date.now() };
    await DB.set(chatStorageKey(threadId), thread);
    showToast("Group created");
    nav("Chat", thread);
  };

  if (loading) return <div className="loading-wrap"><span className="spin" style={{ fontSize:24 }}>⟳</span></div>;

  return (
    <div className="sc">
      <div className="topbar">
        <button className="icon-btn" onClick={goBack}>←</button>
        <div className="topbar-title">Create Group Chat</div>
        <div style={{ width:40 }}/>
      </div>
      <div className="card cp" style={{ margin:"12px 16px 14px" }}>
        <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:10 }}>Group Details</div>
        <input className="fc" placeholder="Group name (optional)" value={name} onChange={e => setName(e.target.value)} style={{ marginBottom:12 }} />
        <div style={{ marginBottom:12, color:"var(--mu)", fontSize:14 }}>Select friends to add.</div>
        <div style={{ display:"grid", gap:10 }}>
          {users.map(u => (
            <button key={u.id} type="button" className={`btn ${selected.includes(u.id) ? "bp" : "bo2"}`} style={{ justifyContent:"space-between" }} onClick={() => toggleSelect(u.id)}>
              <span>{u.avatar} {u.name}</span>
              <span>{selected.includes(u.id) ? "✓" : ""}</span>
            </button>
          ))}
        </div>
        <button className="btn bp" style={{ marginTop:18 }} onClick={createGroup}>Open Group Chat</button>
      </div>
    </div>
  );
}

function SettingsScreen({ goBack, currentUser, setCurrentUser, showToast }) {
  const [name, setName] = useState("");
  const [theme, setTheme] = useState("Light");
  const [gotra, setGotra] = useState("");
  const [lagna, setLagna] = useState("");
  const [janma, setJanma] = useState("");
  const [location, setLocation] = useState("");
  const [about, setAbout] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setName(currentUser.name || "");
    setTheme(currentUser.theme || "Light");
    setGotra(currentUser.gotra || "");
    setLagna(currentUser.lagna || "");
    setJanma(currentUser.janma || "");
    setLocation(currentUser.location || "");
    setAbout(currentUser.about || "");
  }, [currentUser]);

  const saveSettings = async () => {
    if (!currentUser) return;
    setSaving(true);
    const updated = {
      ...currentUser,
      name: name.trim() || currentUser.name,
      theme,
      gotra: gotra.trim(),
      lagna: lagna.trim(),
      janma: janma.trim(),
      location: location.trim(),
      about: about.trim(),
    };
    await DB.set(`sp:user:${updated.id}`, updated);
    setCurrentUser(updated);
    setSaving(false);
    showToast("Settings saved");
  };

  const themeButton = (value, label) => (
    <button type="button" className={`btn ${theme===value?"bp":"bo2"}`} style={{ flex:1 }} onClick={() => setTheme(value)}>{label}</button>
  );

  return (
    <div className="sc">
      <div className="topbar">
        <button className="icon-btn" onClick={goBack}>←</button>
        <div className="topbar-title">Settings</div>
        <div style={{ width:40 }}/>
      </div>
      <div className="card cp" style={{ margin:"12px 16px 14px" }}>
        <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:12 }}>Profile Settings</div>
        <label style={{ fontSize:13,fontWeight:600,marginBottom:6 }}>Display Name</label>
        <input className="fc" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" style={{ marginBottom:14 }} />
        <label style={{ fontSize:13,fontWeight:600,marginBottom:6 }}>Theme</label>
        <div style={{ display:"flex", gap:10, marginBottom:14 }}>
          {themeButton("Light","Light")}
          {themeButton("Dark","Dark")}
        </div>
        <label style={{ fontSize:13,fontWeight:600,marginBottom:6 }}>Gotra</label>
        <input className="fc" value={gotra} onChange={e=>setGotra(e.target.value)} placeholder="Gotra" style={{ marginBottom:14 }} />
        <label style={{ fontSize:13,fontWeight:600,marginBottom:6 }}>Lagna / Janma</label>
        <div style={{ display:"grid", gap:10, marginBottom:14 }}>
          <input className="fc" value={lagna} onChange={e=>setLagna(e.target.value)} placeholder="Lagna" />
          <input className="fc" value={janma} onChange={e=>setJanma(e.target.value)} placeholder="Janma Details" />
        </div>
        <label style={{ fontSize:13,fontWeight:600,marginBottom:6 }}>Location</label>
        <input className="fc" value={location} onChange={e=>setLocation(e.target.value)} placeholder="City / Region" style={{ marginBottom:14 }} />
        <label style={{ fontSize:13,fontWeight:600,marginBottom:6 }}>About</label>
        <textarea className="fc" value={about} onChange={e=>setAbout(e.target.value)} placeholder="Short profile note" rows={4} style={{ marginBottom:16 }} />
        <button className="btn bp" onClick={saveSettings} disabled={saving}>{saving ? "Saving…" : "Save Settings"}</button>
      </div>
    </div>
  );
}

function HelpSupportScreen({ goBack }) {
  return (
    <div className="sc">
      <div className="topbar">
        <button className="icon-btn" onClick={goBack}>←</button>
        <div className="topbar-title">Help & Support</div>
        <div style={{ width:40 }}/>
      </div>
      <div className="card cp" style={{ margin:"12px 16px 14px" }}>
        <div style={{ fontFamily:"'Crimson Pro',serif",fontSize:18,fontWeight:700,marginBottom:12 }}>Need help?</div>
        <div style={{ fontSize:14,color:"var(--deep)",lineHeight:1.7, marginBottom:16 }}>
          Here are the quick support options for Sanatan Path.
        </div>
        <div style={{ display:"grid", gap:12 }}>
          <div style={{ padding:14, borderRadius:14, background:"var(--bg)", border:"1px solid var(--b2)" }}>
            <div style={{ fontWeight:700, marginBottom:6 }}>FAQ</div>
            <div style={{ fontSize:13, color:"var(--mu)" }}>Find answers about posting, chatting, groups, and profile settings.</div>
          </div>
          <div style={{ padding:14, borderRadius:14, background:"var(--bg)", border:"1px solid var(--b2)" }}>
            <div style={{ fontWeight:700, marginBottom:6 }}>Contact Support</div>
            <div style={{ fontSize:13, color:"var(--mu)" }}>Email: support@sanatanpath.app</div>
            <div style={{ fontSize:13, color:"var(--mu)" }}>Phone: +91 98765 43210</div>
          </div>
          <div style={{ padding:14, borderRadius:14, background:"var(--bg)", border:"1px solid var(--b2)" }}>
            <div style={{ fontWeight:700, marginBottom:6 }}>Send Feedback</div>
            <div style={{ fontSize:13, color:"var(--mu)" }}>Share any issue or suggestion directly with the team.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatScreen({ otherUserId, goBack, currentUser, showToast }) {
  const [thread, setThread] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [inp, setInp] = useState("");
  const [loading, setLoading] = useState(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [recording, setRecording] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [showAddUsers, setShowAddUsers] = useState(false);
  const [showEditTitle, setShowEditTitle] = useState(false);
  const [editingTitle, setEditingTitle] = useState("");
  const [otherUser, setOtherUser] = useState(null);
  const messagesRef = useRef(null);
  const endRef = useRef(null);
  const recorderRef = useRef(null);
  const emojis = ["😊","😂","😍","👍","🙏","😮","😢","🔥","💬","✨","😇","🙌","🎉","😎"];

  useEffect(() => {
    if (atBottom && endRef.current) {
      endRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [msgs, atBottom]);

  const onMessagesScroll = () => {
    const el = messagesRef.current;
    if (!el) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    setAtBottom(nearBottom);
  };

  const saveThread = async (updatedThread) => {
    const threadId = updatedThread.id || chatThreadId(updatedThread.participants);
    const key = chatStorageKey(threadId);
    const stored = { ...updatedThread, id: threadId, updatedAt: Date.now() };
    await DB.set(key, stored);
    setThread(stored);
  };

  const addEmoji = (emoji) => {
    setInp(prev => prev + emoji);
    setShowEmojiPicker(true);
    setIsTyping(true);
  };

  const blobToDataURL = (blob) => new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });

  const startRecording = async () => {
    if (!thread || !currentUser) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        const dataUrl = await blobToDataURL(blob);
        const message = { id:`m${Date.now()}`, senderId: currentUser.id, type:"audio", audio:dataUrl, ts: Date.now() };
        const updated = [...msgs, message];
        setMsgs(updated);
        setRecording(false);
        await saveThread({ ...thread, messages: updated });
        showToast("Voice note sent");
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setRecording(true);
      setShowEmojiPicker(false);
      setIsTyping(false);
    } catch {
      showToast("Voice recording not available");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
  };

  useEffect(() => {
    const load = async () => {
      if (!currentUser || !otherUserId) return;
      const users = await DB.getAll("sp:user:");
      setAllUsers(users);
      let threadObj = null;
      if (typeof otherUserId === "string") {
        const other = await DB.get(`sp:user:${otherUserId}`);
        setOtherUser(other);
        const threadId = chatThreadKey(currentUser.id, otherUserId);
        const stored = await DB.get(chatStorageKey(threadId));
        threadObj = stored || { id: threadId, participants:[currentUser.id, otherUserId], messages:[], updatedAt:Date.now() };
      } else {
        const threadId = otherUserId.id || chatThreadId(otherUserId.participants);
        const stored = await DB.get(chatStorageKey(threadId));
        threadObj = stored || { ...otherUserId, id: threadId, participants: otherUserId.participants || [], messages:[], updatedAt:Date.now() };
        if (Array.isArray(threadObj.participants) && threadObj.participants.length === 2) {
          const otherId = threadObj.participants.find(id => id !== currentUser.id);
          const other = await DB.get(`sp:user:${otherId}`);
          setOtherUser(other);
        } else {
          setOtherUser(null);
        }
      }
      const normalized = { ...threadObj, id: threadObj.id || chatThreadId(threadObj.participants) };
      setThread(normalized);
      setMsgs(normalized.messages || []);
      setEditingTitle(normalized.title || "");
      setLoading(false);
    };
    setLoading(true);
    load();
  }, [currentUser?.id, otherUserId]);

  useEffect(() => {
    if (atBottom && endRef.current) endRef.current.scrollIntoView({ behavior: "smooth" });
  }, [msgs, atBottom]);

  const sendMessage = async () => {
    if (!thread || !currentUser) return;
    const text = inp.trim();
    if (!text) return;
    const message = { id:`m${Date.now()}`, senderId: currentUser.id, text, ts: Date.now() };
    const updated = [...msgs, message];
    setMsgs(updated);
    setInp("");
    setShowEmojiPicker(false);
    setIsTyping(false);
    setAtBottom(true);
    await saveThread({ ...thread, messages: updated });
    showToast("Message sent");
  };

  const addUserToThread = async (userId) => {
    if (!thread || thread.participants.includes(userId)) return;
    const updated = { ...thread, participants:[...thread.participants, userId] };
    await saveThread(updated);
    setMsgs(updated.messages || msgs);
    setShowAddUsers(false);
    showToast("Added user to chat");
  };

  const availableAddUsers = allUsers.filter(u => !thread?.participants?.includes(u.id));
  const isGroup = thread && thread.participants.length > 2;
  const title = thread?.title || (isGroup ? `Group chat (${thread.participants.length})` : otherUser?.name || "Friend");

  if (loading) return <div className="loading-wrap"><span className="spin" style={{ fontSize:24 }}>⟳</span></div>;

  return (
    <div className="sc">
      <div className="topbar">
        <button className="icon-btn" onClick={goBack}>←</button>
        <div className="topbar-title">{title}</div>
        {isGroup && (
          <button className="btn bo2" style={{ padding:"8px 12px", fontSize:13 }} onClick={() => { setEditingTitle(thread?.title || ""); setShowEditTitle(true); }}>✎ Edit</button>
        )}
        <button className="btn bo2" style={{ padding:"8px 12px", fontSize:13 }} onClick={() => setShowAddUsers(v => !v)}>+ Add</button>
      </div>
      {showAddUsers && (
        <div className="card cp" style={{ margin:"12px 16px 10px", padding:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div style={{ fontWeight:700 }}>Add people</div>
            <button className="btn bo2" onClick={() => setShowAddUsers(false)}>Close</button>
          </div>
          {availableAddUsers.length > 0 ? availableAddUsers.map(u => (
            <button key={u.id} type="button" className="btn bo2" style={{ justifyContent:"space-between", marginBottom:8 }} onClick={() => addUserToThread(u.id)}>
              <span>{u.avatar} {u.name}</span>
              <span>+ Add</span>
            </button>
          )) : (
            <div style={{ color:"var(--mu)", fontSize:13 }}>No more users available to add.</div>
          )}
        </div>
      )}
      {showEditTitle && (
        <div className="card cp" style={{ margin:"12px 16px 10px", padding:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <div style={{ fontWeight:700 }}>Edit group name</div>
            <button className="btn bo2" onClick={() => setShowEditTitle(false)}>Cancel</button>
          </div>
          <input className="fc" value={editingTitle} onChange={e => setEditingTitle(e.target.value)} placeholder="Group name" style={{ marginBottom:12 }} />
          <button className="btn bp" onClick={async () => {
            if (!thread) return;
            const title = editingTitle.trim() || `Group chat (${thread.participants.length})`;
            await saveThread({ ...thread, title });
            setShowEditTitle(false);
            showToast("Group name updated");
          }}>Save name</button>
        </div>
      )}
      <div className="card cp" style={{ margin:"0 16px 14px", minHeight:300, display:"flex", flexDirection:"column" }}>
        <div ref={messagesRef} onScroll={onMessagesScroll} style={{ flex:1, overflowY:"auto", paddingRight:6, marginBottom:12 }}>
          {msgs.length === 0 ? (
            <div className="empty" style={{ padding:"30px 0" }}>
              <div className="empty-icon">✉️</div>
              <div className="empty-text">No messages yet. Say hello to {otherUser?.name||"your friend"}.</div>
            </div>
          ) : msgs.map((m, idx) => {
            const mine = m.senderId === currentUser.id;
            return (
              <div key={idx} style={{ display:"flex", justifyContent: mine ? "flex-end" : "flex-start", marginBottom:8 }}>
                <div style={{ maxWidth:"75%", padding:"10px 12px", borderRadius:16, background: mine ? "var(--s)" : "var(--b2)", color: mine ? "white" : "var(--deep)", fontSize:14, lineHeight:1.4 }}>
                  {m.type === "audio" ? (
                    <audio controls src={m.audio} style={{ width:"100%", marginTop:4 }} />
                  ) : (
                    m.text
                  )}
                  {m.ts && <div style={{ fontSize:10, color:"var(--mu)", marginTop:6, textAlign: mine ? "right" : "left" }}>{new Date(m.ts).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</div>}
                </div>
              </div>
            );
          })}
          <div ref={endRef}/>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:8, position:"relative" }}>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <input className="fc" value={inp} onChange={e=>{ setInp(e.target.value); setIsTyping(!!e.target.value.trim()); }} onKeyDown={e=>e.key==="Enter"&&sendMessage()} placeholder="Write a message..." style={{ flex:1 }} />
            <button className="btn bo2" type="button" style={{ width:"auto", padding:"10px 12px" }} onClick={()=>setShowEmojiPicker(v=>!v)}>😊</button>
            <button className="btn bo2" type="button" style={{ width:"auto", padding:"10px 12px" }} onClick={recording ? stopRecording : startRecording}>
              {recording ? "■" : "🎙️"}
            </button>
            <button className="btn bp" type="button" style={{ width:"auto", padding:"10px 16px" }} onClick={sendMessage}>Send</button>
          </div>
          {showEmojiPicker && (
            <div style={{ position:"absolute", left:0, bottom:"100%", width:260, background:"white", border:"1px solid var(--b2)", boxShadow:"var(--sm)", borderRadius:14, padding:12, zIndex:10 }}>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:8 }}>
                {emojis.map(emoji => (
                  <button key={emoji} type="button" className="btn bo2" style={{ padding:"8px", minWidth:0, justifyContent:"center", fontSize:18, borderRadius:10 }} onClick={()=>addEmoji(emoji)}>{emoji}</button>
                ))}
              </div>
            </div>
          )}
          {isTyping && <div style={{ fontSize:12, color:"var(--mu)", marginLeft:4 }}>You are typing...</div>}
        </div>
        {!atBottom && (
          <button type="button" className="btn bo2" style={{ width:"100%", justifyContent:"center", marginTop:4 }} onClick={()=>{ if (endRef.current) endRef.current.scrollIntoView({ behavior:"smooth" }); setAtBottom(true); }}>Scroll to latest</button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("Feed");       // active tab
  const [subScreen, setSubScreen] = useState(null);   // overlay screen name
  const [subData, setSubData] = useState(null);        // data for sub-screen
  const [profileUserId, setProfileUserId] = useState("u1");
  const [aiOpen, setAiOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [ready, setReady] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [dailyMantra, setDailyMantra] = useState(null);
  const [showMantra, setShowMantra] = useState(false);
  const toastTimer = useRef(null);

  useEffect(()=>{
    const init = async () => {
      await seedDB();
      const u = await DB.get("sp:user:u1") || { id:"u1", name:"Shoham Mallick", avatar:"🙏" };
      setCurrentUser(u);
      const today = new Date().toISOString().slice(0,10);
      const stored = await DB.get("sp:dailyMantra");
      const mantraEntry = stored?.date === today ? stored : { date: today, text: MANTRAS[Math.floor(Math.random()*MANTRAS.length)] };
      await DB.set("sp:dailyMantra", mantraEntry);
      setDailyMantra(mantraEntry.text);
      setShowMantra(true);
      setReady(true);
    };
    init();
  },[]);

  const showToast = useCallback((msg)=>{
    setToast(null); clearTimeout(toastTimer.current);
    requestAnimationFrame(()=>{ setToast(msg); toastTimer.current=setTimeout(()=>setToast(null),2600); });
  },[]);

  const navigate = (screen, data=null) => {
    if (screen==="PostDetail"||screen==="Notifications"||screen==="Search"||screen==="Chat"||screen==="CreateGroup"||screen==="Settings"||screen==="HelpSupport"||screen==="InviteFriends") {
      setSubScreen(screen); setSubData(data);
    } else {
      setSubScreen(null); setSubData(null);
      if (screen==="Profile") {
        setProfileUserId(data?.id || data || currentUser?.id || "u1");
      }
      setScreen(screen);
    }
  };

  const goBack = () => { setSubScreen(null); setSubData(null); };

  const themeMode = currentUser?.theme || "Light";
  const rootStyle = themeMode === "Dark" ? { background:'#111623', color:'#eef0f6' } : {};

  const tabs = [
    {k:"Feed",i:"🏠",l:"Home"},
    {k:"Gyaan",i:"📚",l:"Gyaan"},
    {k:"Seva",i:"🤝",l:"Seva"},
    {k:"Report",i:"🛡️",l:"Report"},
    {k:"Chats",i:"💬",l:"Chats"},
    {k:"Profile",i:"👤",l:"Profile"},
  ];

  if (!ready) return (
    <>
      <GS/>
      <div className="ph" style={{ alignItems:"center",justifyContent:"center" }}>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontSize:48,marginBottom:16 }}>🕉️</div>
          <div style={{ fontFamily:"'Yatra One',cursive",fontSize:24,color:"var(--deep)" }}>Sanatan Path</div>
          <div style={{ fontSize:13,color:"var(--mu)",marginTop:6 }}>Loading your dharmic journey…</div>
          <span className="spin" style={{ fontSize:24,display:"block",marginTop:16,color:"var(--s)" }}>⟳</span>
        </div>
      </div>
    </>
  );

  return (
    <>
      <GS/>
      <div className="ph" style={rootStyle}>
        <div style={{ height:10,background: themeMode === 'Dark' ? '#1b2336' : 'var(--bg)', flexShrink:0 }}/>

        {/* Daily mantra overlay */}
        {showMantra && dailyMantra && (
          <div className="overlay" onClick={()=>setShowMantra(false)}>
            <div className="modal" style={{ width:"100%", maxWidth:420 }} onClick={e=>e.stopPropagation()}>
              <div className="modal-handle"/>
              <div className="modal-title">Daily Mantra</div>
              <div style={{ padding:"0 20px 20px", lineHeight:1.7, color:"var(--deep)", fontSize:15 }}>
                <div style={{ fontSize:32, textAlign:"center", marginBottom:12 }}>🕉️</div>
                <div style={{ marginBottom:16 }}>{dailyMantra}</div>
                <button className="btn bp" onClick={()=>setShowMantra(false)}>🙏 Got it</button>
              </div>
            </div>
          </div>
        )}
        {/* Sub-screens (overlay, no bottom nav) */}
        {subScreen==="PostDetail" && <PostDetail post={subData} goBack={goBack} currentUser={currentUser}/>}

        {subScreen==="Notifications" && <NotificationsScreen goBack={goBack}/>}
        {subScreen==="Search" && <SearchScreen goBack={goBack} nav={navigate} currentUser={currentUser} showToast={showToast}/>}
{subScreen==="CreateGroup" && <CreateGroupScreen goBack={goBack} nav={navigate} currentUser={currentUser} showToast={showToast}/>}
        {subScreen==="Settings" && <SettingsScreen goBack={goBack} currentUser={currentUser} setCurrentUser={setCurrentUser} showToast={showToast}/>}
        {subScreen==="HelpSupport" && <HelpSupportScreen goBack={goBack} />}
        {subScreen==="InviteFriends" && <InviteFriendsScreen goBack={goBack} currentUser={currentUser} />}
        {/* Main screens */}
        {!subScreen && (
          <>
            {screen==="Feed"    && <FeedScreen    nav={navigate} showToast={showToast} currentUser={currentUser}/>}
            {screen==="Gyaan"   && <GyaanScreen   nav={navigate} showToast={showToast} currentUser={currentUser}/>}
            {screen==="Seva"    && <SevaScreen    nav={navigate} showToast={showToast} currentUser={currentUser}/>}
            {screen==="Report"  && <ReportScreen  showToast={showToast} currentUser={currentUser}/>}
            {screen==="Chats"   && <MessagesScreen nav={navigate} showToast={showToast} currentUser={currentUser}/>}
            {screen==="Profile" && <ProfileScreen nav={navigate} showToast={showToast} currentUser={currentUser} setCurrentUser={setCurrentUser} userId={profileUserId}/>}
          </>
        )}

        {/* AI FAB */}
        <button className="fab" onClick={()=>setAiOpen(v=>!v)}>🔥</button>
        {aiOpen && <AIPanel onClose={()=>setAiOpen(false)}/>}

        {/* Toast */}
        {toast && <div key={toast+Date.now()} className="toast">{toast}</div>}

        {/* Bottom Nav — hidden on sub-screens */}
        {!subScreen && (
          <nav className="bn">
            {tabs.map(t=>(
              <button key={t.k} className={`nb ${screen===t.k?"act":""}`} onClick={()=>{ if (t.k==="Profile") setProfileUserId(currentUser?.id || "u1"); setScreen(t.k); setAiOpen(false); }}>
                <span className="ni">{t.i}</span><span className="nl">{t.l}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
    </>
  );
}
