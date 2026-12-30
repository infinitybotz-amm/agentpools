// The utility setup page: its look and fixed parts. Every style stays inside #utility-setup, and every id starts with "us-".
AgentPools.mount('utility-setup', {
  fonts: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap',
  css: String.raw`#utility-setup{
  --bg:light-dark(#f4f6f9,#0d141c);--card:light-dark(#fff,#151f2a);--ink:light-dark(#122033,#e6edf5);--soft:light-dark(#5a6b80,#9fb0c3);
  --line:light-dark(#dbe2ea,#2a3746);--line2:light-dark(#c3cdd8,#3a4a5c);--brand:light-dark(#1d4ed8,#7aa2ff);--brand-ink:#fff;--brand-soft:light-dark(#e8efff,#1a2a4a);
  --navy:#0f2747;--ok:light-dark(#137a4b,#5fd39a);--ok-soft:light-dark(#e3f5ec,#123526);--wait:light-dark(#9a5b00,#f5c26b);--wait-soft:light-dark(#fff3dc,#3a2c10);
  --bad:light-dark(#b42318,#ff9b90);--shadow:0 1px 2px #0f1b2d14,0 4px 14px #0f1b2d0d;
  background:var(--bg);color:var(--ink);font:16px/1.55 "IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif;min-height:100vh;
  h1,h2,h3,h4,p{margin:0}h1,h2,h3{line-height:1.2;text-wrap:balance;letter-spacing:-.01em}
  a{color:var(--brand)}button,input,select{font:inherit;color:inherit}
  :focus-visible{outline:3px solid var(--brand);outline-offset:2px}
  [hidden]{display:none!important}
  .w{max-width:1180px;margin:0 auto;padding-inline:max(16px,3.5vw)}
  .soft{color:var(--soft)}.sm{font-size:14px}

  /* header */
  .hd{background:var(--navy);color:#fff;padding-block:14px 30px}
  .hd .bar{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:14px}
  .hd .crumbs a{color:#c9d6ea;text-decoration:none}.hd .crumbs a:hover{color:#fff;text-decoration:underline}.hd .crumbs span{color:#7f93b3;margin-inline:8px}
  .hd h1{font-size:clamp(28px,4vw,40px);font-weight:700;margin-top:22px}
  .hd p{color:#c9d6ea;font-size:17px;max-width:62ch;margin-top:8px}
  .hd .ghost{color:#c9d6ea;border-color:#3b5378}.hd .ghost:hover{color:#fff;border-color:#fff}.hd :focus-visible{outline-color:#fff}

  /* stepper */
  .steps{background:var(--card);border-bottom:1px solid var(--line)}
  .steps ol{list-style:none;margin:0 auto;padding:0;display:grid;grid-template-columns:repeat(4,1fr)}
  .steps button{width:100%;display:flex;align-items:center;gap:10px;background:none;border:0;border-bottom:3px solid transparent;padding:16px 6px 13px;cursor:pointer;font-weight:600;color:var(--soft);text-align:left}
  .steps button i{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:14px;border:1.5px solid var(--line2)}
  .steps button[aria-current]{color:var(--ink);border-color:var(--brand)}.steps button[aria-current] i{background:var(--brand);border-color:var(--brand);color:var(--brand-ink)}
  .steps button.past i{background:var(--ok-soft);border-color:var(--ok);color:var(--ok)}
  .steps button:disabled{cursor:default;opacity:.6}

  /* layout */
  .layout{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:28px;padding-block:28px 56px;align-items:start}
  main{display:grid;gap:20px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow)}
  .card>.ch{padding:18px 22px;border-bottom:1px solid var(--line);display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
  .card>.cb{padding:20px 22px;display:grid;gap:16px}
  .card h2{font-size:22px;font-weight:700}.card h3{font-size:18px;font-weight:600}
  .lead{display:grid;gap:6px}.lead p{color:var(--soft);max-width:70ch}
  .sec{font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--soft);margin-top:6px}

  /* forms */
  .grid{display:grid;grid-template-columns:repeat(6,1fr);gap:14px 16px}
  .f{display:grid;gap:5px;grid-column:span 3;font-size:14px;font-weight:600}.f.full{grid-column:span 6}.f.third{grid-column:span 2}
  .f input,.f select{width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--line2);border-radius:8px;background:var(--card);font-weight:400;font-size:16px}
  .f input:hover,.f select:hover{border-color:var(--soft)}.f input:focus,.f select:focus{border-color:var(--brand);outline:0;box-shadow:0 0 0 3px var(--brand-soft)}
  .f .e{color:var(--bad);font-weight:500;font-size:13px;min-height:0}.f.bad input,.f.bad select{border-color:var(--bad)}
  .chk{display:flex;gap:10px;align-items:center;font-weight:500;cursor:pointer}.chk input{width:20px;height:20px;accent-color:var(--brand);margin:0;flex:none}
  .err{color:var(--bad);font-weight:600}

  /* buttons */
  .b{min-height:44px;padding:9px 18px;border-radius:8px;border:1px solid var(--line2);background:var(--card);font-weight:600;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none;color:var(--ink);white-space:nowrap}
  .b:hover{border-color:var(--soft)}.b:disabled{opacity:.55;cursor:default}
  .b.pri{background:var(--brand);border-color:var(--brand);color:var(--brand-ink)}.b.pri:hover{filter:brightness(1.08)}
  .b.okb{background:var(--ok);border-color:var(--ok);color:#fff}
  .b.ghost{background:none}.b.sm{min-height:36px;padding:6px 12px;font-size:14px}
  .link{background:none;border:0;padding:6px 2px;color:var(--brand);font-weight:600;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
  .row{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center}.row.end{justify-content:flex-end}.row.sp{justify-content:space-between}
  .foot{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:16px 22px;border-top:1px solid var(--line);background:light-dark(#fafbfd,#121b25);border-radius:0 0 12px 12px}

  /* service picker */
  .pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:12px}
  .pick label{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;border:1px solid var(--line2);border-radius:10px;padding:12px 14px;cursor:pointer;font-weight:600;background:var(--card)}
  .pick label:has(input:checked){border-color:var(--brand);background:var(--brand-soft)}
  .pick input{width:20px;height:20px;accent-color:var(--brand);margin:0}
  .ico{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:var(--brand-soft);color:var(--brand);flex:none}.ico svg{width:20px;height:20px}
  .svc{display:grid;gap:14px;border-top:1px solid var(--line);padding-top:18px}.svc:first-of-type{border-top:0;padding-top:0}
  .svc .hdr{display:flex;align-items:center;gap:12px}
  .hint{background:var(--brand-soft);border-radius:8px;padding:10px 14px;font-size:14px}
  .ai{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;border:1px dashed var(--line2);border-radius:10px;padding:14px 16px}

  /* setup cards */
  .badge{white-space:nowrap;display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;padding:4px 10px;border-radius:99px;background:light-dark(#eef1f5,#223040);color:var(--soft)}
  .badge::before{content:"";width:8px;height:8px;border-radius:50%;background:currentColor}
  .badge.requested{background:var(--wait-soft);color:var(--wait)}.badge.active{background:var(--ok-soft);color:var(--ok)}
  .cp{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
  .cp button{display:grid;gap:1px;text-align:left;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:8px 12px;cursor:pointer;min-height:54px;overflow-wrap:anywhere;font-weight:500}
  .cp button:hover{border-color:var(--brand)}.cp small{color:var(--soft);font-size:12px;font-weight:600;letter-spacing:.02em}
  .tips{margin:0;padding-left:20px;display:grid;gap:4px;color:var(--soft);font-size:15px}
  details>summary{cursor:pointer;font-weight:600;padding-block:4px}
  .meter{height:8px;border-radius:99px;background:light-dark(#e6ebf1,#243142);overflow:hidden}.meter i{display:block;height:100%;background:var(--ok);border-radius:99px;transition:width .3s}

  /* summary */
  .tbl{width:100%;border-collapse:collapse;font-size:15px}
  .tbl th{text-align:left;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--soft);font-weight:700;padding:10px 12px;border-bottom:1px solid var(--line)}
  .tbl td{padding:12px;border-bottom:1px solid var(--line);vertical-align:top}.tbl tr:last-child td{border-bottom:0}
  .scroll{overflow-x:auto}

  /* side */
  aside{position:sticky;top:16px;display:grid;gap:16px}
  aside .cb{gap:12px}aside h3{font-size:15px;font-weight:700}
  .addr{font-size:15px;line-height:1.5}.addr b{display:block}
  .mini{list-style:none;margin:0;padding:0;display:grid;gap:8px}.mini li{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:15px}

  footer{border-top:1px solid var(--line);padding-block:20px 36px;font-size:14px;color:var(--soft)}footer p+p{margin-top:6px}
  #us-say{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:var(--navy);color:#fff;padding:10px 18px;border-radius:8px;font-weight:500;box-shadow:var(--shadow);max-width:calc(100vw - 32px);z-index:9}

  @media(max-width:900px){.layout{grid-template-columns:1fr}aside{position:static}}
  @media(max-width:640px){.grid{grid-template-columns:1fr 1fr}.f,.f.third{grid-column:span 2}.f.zip,.f.st{grid-column:span 1}.steps button{flex-direction:column;gap:4px;text-align:center;font-size:12px;padding-inline:2px}.card>.cb,.card>.ch,.foot{padding-inline:16px}}
  @media print{.hd .bar,.steps,aside,footer,.foot,.noprint{display:none!important}.hd{background:none;color:#000;padding:0}.hd p{color:#333}.card{box-shadow:none;border-color:#999}.layout{display:block;padding:0}}
}`,
  html: String.raw`<header class="hd"><div class="w">
 <div class="bar"><div class="crumbs"><a href="#home">AgentPools</a><span aria-hidden="true">/</span>Set Up Utilities</div><button class="b ghost sm" id="us-wipe" type="button" hidden>Clear everything</button></div>
 <h1>Set up utilities for your new home</h1>
 <p>Enter your address and contact details once. We’ll reuse them for water, sewer, electricity, internet and your HOA, and keep track of each account until everything is on.</p>
</div></header>
<nav class="steps" aria-label="Steps"><ol class="w" id="us-steps"></ol></nav>
<div class="w layout"><main id="us-main"></main><aside id="us-side" aria-label="Your home"></aside></div>
<footer><div class="w"><p>Not affiliated with any utility, provider or association. You contact each provider and start service yourself.</p><p>Your details stay in this browser on this device until you clear them. <span id="us-priv"></span></p></div></footer>
<div id="us-say" role="status" aria-live="polite" hidden></div>`
});
