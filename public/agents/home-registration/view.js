// The agent's page: its look and its fixed parts. Everything stays inside #home-registration.
AgentPools.mount('home-registration', {
  fonts: 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..110,400..800&display=swap',
  css: String.raw`#home-registration{--bg:light-dark(#fff,#141414);--ink:light-dark(#111,#f3f3f0);--soft:light-dark(#595959,#b5b5af);--line:light-dark(#111,#5c5c57);--hair:light-dark(#d4d4d0,#3a3a37);--panel:light-dark(#f6f6f3,#1f1f1d);--y:#ffe000;--red:light-dark(#b3150b,#ff9a8f);--blue:light-dark(#0b45b5,#9dbdff);background:var(--bg);color:var(--ink);font:16px/1.5 Archivo,"Arial Narrow",Arial,sans-serif;min-height:100vh;
h1,h2,h3{line-height:1.08;margin:0;text-wrap:balance}h2{font-size:clamp(26px,4vw,36px);font-weight:750}h3{font-size:21px;font-weight:700}p{margin:0;max-width:66ch}
a{color:var(--blue)}button,input,select,textarea{font:inherit;color:inherit}
:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.w{max-width:1120px;margin:0 auto;padding-inline:max(16px,4vw)}
.b{min-height:46px;padding:10px 20px;border:2px solid var(--line);background:none;border-radius:4px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;color:var(--ink);text-align:center}
.b.go{background:var(--ink);color:var(--bg);border-color:var(--ink)}.b.y{background:var(--y);color:#111;border-color:#111}.b:disabled{opacity:.5;cursor:default}
.t{background:none;border:0;padding:10px 4px;min-height:44px;text-decoration:underline;text-underline-offset:3px;cursor:pointer;color:var(--ink)}
.row{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center}.soft{color:var(--soft)}
input,select,textarea{width:100%;min-height:46px;padding:9px 11px;border:1.5px solid var(--line);border-radius:4px;background:var(--bg)}
input[type=checkbox]{width:24px;height:24px;min-height:0;flex:none;accent-color:#111}
label{display:block;font-weight:600;font-size:15px}label input,label select{margin-top:4px;font-weight:400;font-size:16px}
.err{color:var(--red);font-size:15px;font-weight:600}
[hidden]{display:none!important}

header{background:var(--y);color:#111;border-bottom:3px solid #111}
header .top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-block:12px}
.mark{color:#111;text-decoration:none;font-weight:800;font-size:20px;font-stretch:80%;border:2.5px solid #111;padding:2px 10px;border-radius:3px}
header .t{color:#111}header :focus-visible{outline-color:#111}
.hero{display:grid;grid-template-columns:1.2fr 1fr;gap:20px 48px;align-items:center;padding-block:10px 30px}
h1{font-size:clamp(34px,5.4vw,52px);font-weight:800;font-stretch:88%}.hero p{font-size:18px;margin-top:12px}
.plate{background:#f1f1ec;border:2.5px solid #111;border-radius:8px;padding:14px 18px;box-shadow:6px 6px 0 #111;position:relative;font-size:14px;line-height:1.35}
.plate dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:center}.plate dt{font-weight:600}.plate dd{margin:0;font-weight:750;font-size:18px;font-stretch:85%;overflow-wrap:anywhere}
.plate .hit{background:#111;color:#fff;padding:3px 9px;border-radius:3px;justify-self:start}.plate .no{font-weight:400;font-size:15px;text-decoration:line-through}
.plate small{display:block;margin-top:9px;font-size:14px}
nav ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,1fr)}
nav button{width:100%;min-height:50px;background:none;border:0;border-bottom:5px solid transparent;font-weight:650;cursor:pointer;padding:8px 2px}
nav button[aria-current]{border-color:var(--ink)}nav button:disabled{color:var(--soft);cursor:default;font-weight:500}nav{border-bottom:1px solid var(--hair);background:var(--bg)}
@media(max-width:720px){.hero{grid-template-columns:1fr}.on .hero{display:none}nav button{font-size:14px}}.on .hero{display:none}


main{padding-block:30px 64px}main>section{display:grid;gap:20px}
.in{display:grid;grid-template-columns:1.4fr 1fr;gap:16px}.in>*{display:flex;flex-direction:column;gap:8px}
#list{flex:1;min-height:230px;resize:vertical;line-height:1.5}
.drop{flex:1;border:2px dashed var(--line);border-radius:4px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:10px;padding:18px;text-align:center;min-height:200px;background:var(--panel);font-weight:400;cursor:pointer}
.drop.over{background:var(--y);color:#111}.drop input{position:absolute;opacity:0;width:1px;height:1px;min-height:0}.drop:focus-within{outline:3px solid var(--blue)}
.pics{display:flex;flex-wrap:wrap;gap:8px}.pics figure{margin:0;position:relative}.pics img{width:76px;height:76px;object-fit:cover;border:1.5px solid var(--line);border-radius:4px;display:block}.pics button{position:absolute;top:-6px;right:-6px;width:30px;height:30px;border-radius:50%;border:2px solid var(--bg);background:var(--ink);color:var(--bg);cursor:pointer;line-height:1}
.item{border-top:2px solid var(--line);padding-block:16px;display:grid;gap:10px}.g{display:grid;grid-template-columns:1fr 1fr 1.3fr 1.3fr .7fr;gap:10px;align-items:end}
.item input.num{font-weight:650;letter-spacing:.03em}
ul.n{margin:0;padding:0;list-style:none;display:grid;gap:4px;font-size:15px}.n li::before{display:inline-block;min-width:54px;font-weight:700}.n .stop{color:var(--red)}.n .stop::before{content:"Fix"}.n .look::before{content:"Check"}.n .ok{color:var(--soft)}.n .ok::before{content:"Done"}
.f{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}.f label{grid-column:span 3}.f .s2{grid-column:span 2}.f .s6{grid-column:span 6}
.back{background:var(--y);color:#111;padding:20px 22px;border-radius:4px;display:grid;gap:12px}.back b{font-size:clamp(20px,3vw,27px);line-height:1.25;display:block;overflow-wrap:anywhere}.back label{display:flex;gap:12px;align-items:center}
.job{border:2px solid var(--line);border-radius:6px;overflow:hidden}.job>header{background:var(--panel);color:var(--ink);border-bottom:2px solid var(--line);padding:14px 18px;display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:space-between;align-items:center}.job.done>header{background:var(--ink);color:var(--bg)}
.due{background:var(--y);color:#111;font-weight:700;padding:4px 10px;border-radius:3px}.due.late{background:#b3150b;color:#fff}
.in2{padding:16px 18px;display:grid;gap:14px}.cp{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.cp button{display:grid;text-align:left;background:none;border:1px solid var(--hair);border-radius:4px;padding:7px 11px;cursor:pointer;min-height:52px;overflow-wrap:anywhere}.cp button:hover{border-color:var(--line)}.cp small{color:var(--soft);font-size:13px}.cp button.big{border:2px solid var(--line);font-weight:700}
.tips{margin:0;padding-left:20px;display:grid;gap:4px}.ask{display:flex;gap:8px;flex-wrap:wrap}.ask input{flex:1 1 220px;width:auto}.ans{background:var(--panel);padding:12px 14px;border-radius:4px;white-space:pre-wrap}
.bar{height:14px;border:2px solid var(--line);border-radius:3px;background:var(--bg)}.bar i{display:block;height:100%;background:var(--y)}
.mode{border:2px solid var(--line);border-radius:6px;padding:12px 18px 16px;margin:0;display:grid;gap:12px}.mode legend{font-weight:750;padding:0 6px;font-size:17px}
.mode label{display:flex;gap:12px;align-items:flex-start;font-size:16px}.mode label input{width:22px;height:22px;min-height:0;flex:none;margin:2px 0 0;accent-color:#111}.mode small{display:block;font-weight:400;color:var(--soft);font-size:15px}.mode .ok{background:var(--y);color:#111;padding:12px 14px;border-radius:4px}.mode .ok small{color:#333}
.pick{max-width:420px}.pick small{display:block;font-weight:400;margin-top:4px}.hn{background:var(--panel);border-left:5px solid var(--red);padding:10px 14px;font-weight:600}
footer{border-top:3px solid var(--line);padding-block:22px 40px;font-size:15px}footer p+p{margin-top:8px}
#say{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 18px;border-radius:4px;font-weight:600;max-width:calc(100vw - 32px);z-index:9}
@media(max-width:720px){.in{grid-template-columns:1fr}.g{grid-template-columns:1fr 1fr}.g label:nth-child(3),.g label:nth-child(4){grid-column:span 2}.f label,.f .s2{grid-column:span 6}.f .z{grid-column:span 3}#list{min-height:190px}.drop{min-height:130px}}
}`,
  html: String.raw`<header id="head"><div class="w">
 <div class="top"><a class="mark" href="#home">AgentPools</a><button class="t" id="wipe" hidden>Clear everything</button></div>
 <div class="hero">
  <div><h1>Register Appliances in your new home</h1><p>Paste the list your builder gave you, or add photos of the labels. We’ll check the numbers, find each maker’s form and have your answers ready.</p></div>
  <div class="plate" aria-label="Example rating label, with the model and serial number marked"><dl><dt>Model</dt><dd class="hit">WRS315SDHM13</dd><dt>Serial</dt><dd class="hit">HRF4207950</dd><dt>Code</dt><dd class="no">8587 264 54700</dd></dl><small>We need the model and serial. Skip the 12-digit product code. Example label.</small></div>
 </div>
</div></header>
<nav aria-label="Steps"><div class="w"><ol id="steps"></ol></div></nav>
<main class="w" id="main"></main>
<footer><div class="w"><p>Registration is free. You never need to buy a protection plan to register. You submit each form yourself, unless you choose to let the helper submit it for you. Keep your closing papers as proof of ownership.</p><p class="soft" id="foot">Not affiliated with any manufacturer. Your details stay in this browser until you clear them. Your list and photos go to an AI reader to pick out the numbers. <span id="priv"></span></p></div></footer>
<div id="say" role="status" aria-live="polite" hidden></div>`
});
