/* V·M·S·N portal behaviour. localStorage keys are prefixed "vmsn_". */
(function(){
  "use strict";
  var $  = function(s, c){ return (c||document).querySelector(s); };
  var $$ = function(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };
  var LS = window.localStorage;

  /* ---------- scrolling title ---------- */
  (function titleScroll(){
    var base = "·· V·M·S·N ·· Office of Project Delivery ·· Architect + Engineer ·· ";
    var msg = base, i = 0;
    setInterval(function(){
      document.title = msg.substring(i) + msg.substring(0, i);
      i = (i + 1) % msg.length;
    }, 220);
  })();

  /* ---------- marquee notices ---------- */
  var notices = [
    "Now leading owner-side due diligence on NYC multifamily residential",
    "JFK Terminal 6 — 1.2M SF · $4.2B · the largest P3 program in U.S. history",
    "100 Flatbush Avenue — New York's first all-electric high-rise",
    "Helped realize multi-million-dollar cost reductions & value engineering",
    "65+ institutional-grade assets audited nationwide",
    "Available for full-time roles in design & construction management, and owner's representation",
    "Licensed Architect (NY #047837) & Engineer",
    "Last updated 03 JUN 2026 - maintenance updates pending"
  ];
  (function buildMarquee(){
    var el = $("#marquee"); if(!el) return;
    var one = notices.map(function(n){ return '<span>'+n+'</span><span class="star">★</span>'; }).join("");
    el.innerHTML = one + one; /* doubled for seamless loop */
  })();

  /* ---------- routing: page id to breadcrumb label ---------- */
  var crumbMap = {
    home:"HOME", profile:"PROFESSIONAL HISTORY", projects:"PROJECTS & PORTFOLIO",
    credentials:"CREDENTIALS & EDUCATION", capabilities:"CAPABILITIES & SOFTWARE",
    recognition:"RECOGNITION & RESEARCH", downloads:"DOWNLOADS / C.V.",
    contact:"CONTACT & GUESTBOOK", gallery:"PHOTO GALLERY"
  };
  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var crumbTimer = null;

  /* type out breadcrumb */
  function typeCrumb(text){
    var cr = $("#crumb"); if(!cr) return;
    if(prefersReduced){ cr.textContent = text; return; }
    if(crumbTimer){ clearInterval(crumbTimer); }
    cr.textContent = "";
    var i = 0;
    crumbTimer = setInterval(function(){
      i++;
      cr.textContent = text.slice(0, i);
      if(i >= text.length){ clearInterval(crumbTimer); crumbTimer = null; }
    }, 16);
  }

  /* staggered render-in of page children (transform only) */
  function paint(pg){
    if(prefersReduced || !pg) return;
    var kids = [].slice.call(pg.children);
    kids.forEach(function(c){
      c.style.transition = "none";
      c.style.transform = "translateY(5px)";
    });
    void pg.offsetWidth; // force reflow
    kids.forEach(function(c, i){
      var delay = Math.min(i, 10) * 28;
      setTimeout(function(){
        c.style.transition = "transform .2s ease";
        c.style.transform = "none";
      }, delay);
    });
    // clear inline styles
    setTimeout(function(){
      kids.forEach(function(c){ c.style.transition = ""; c.style.transform = ""; });
    }, Math.min(kids.length, 10) * 28 + 360);
  }

  /* show page, update nav, breadcrumb, history */
  function go(page, push){
    if(!crumbMap[page]) page = "home";
    $$(".page").forEach(function(p){ p.classList.remove("active"); });
    var pg = $("#page-"+page);
    if(pg){
      pg.classList.add("active");
      if(!prefersReduced){ paint(pg); }
    }
    $$("#navList a").forEach(function(a){ a.classList.toggle("active", a.getAttribute("data-page")===page); });
    typeCrumb(crumbMap[page]);
    if(push!==false && location.hash !== "#"+page){ history.pushState({page:page}, "", "#"+page); }
    var c = $(".content"); if(c){ window.scrollTo({top:0}); }
  }
  /* [data-page] links */
  document.addEventListener("click", function(e){
    var a = e.target.closest("[data-page]");
    if(a){ e.preventDefault(); go(a.getAttribute("data-page")); }
  });
  window.addEventListener("popstate", function(){ go((location.hash||"#home").slice(1), false); });
  /* initial route */
  go((location.hash||"#home").slice(1), false);

  /* ---------- visitor counter ---------- */
  (function counter(){
    var box = $("#odometer"); if(!box) return;
    var base = 217;
    var n = parseInt(LS.getItem("vmsn_hits")||"0", 10);
    n = isNaN(n) ? 0 : n;
    n += 1; LS.setItem("vmsn_hits", String(n));
    var total = base + n;
    var str = String(total).padStart(7, "0");
    var digits = str.split("");
    box.innerHTML = digits.map(function(d){ return "<b>"+d+"</b>"; }).join("");
    if(prefersReduced) return;
    // roll digits
    var bs = box.querySelectorAll("b");
    bs.forEach(function(b, idx){
      var target = parseInt(digits[idx], 10);
      var spins = 6 + idx * 2;
      var step = 0;
      var iv = setInterval(function(){
        step++;
        if(step >= spins){ b.textContent = target; clearInterval(iv); }
        else { b.textContent = Math.floor(Math.random()*10); }
      }, 45);
    });
  })();

  /* ---------- clock ---------- */
  (function clock(){
    var el = $("#clock"); if(!el) return;
    function tick(){
      var d = new Date();
      var days = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
      var p = function(x){ return String(x).padStart(2,"0"); };
      el.textContent = "▌ "+days[d.getDay()]+" "+p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()+
                       " · "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds())+" IST/EST";
    }
    tick(); setInterval(tick, 1000);
  })();
  var yr = $("#year"); if(yr) yr.textContent = new Date().getFullYear();

  /* ---------- display preferences ---------- */
  var body = document.body;
  function setPref(k, v){ try{ LS.setItem("vmsn_"+k, v); }catch(e){} }
  function getPref(k, d){ try{ return LS.getItem("vmsn_"+k) || d; }catch(e){ return d; } }

  /* theme from saved pref (default "nic") */
  (function applyTheme(){
    var validThemes = { nic:1, maroon:1, green:1 };
    var savedTheme = getPref("theme", "nic");
    if(!validThemes[savedTheme]) savedTheme = "nic";
    document.documentElement.setAttribute("data-theme", savedTheme);
  })();

  /* text zoom buttons */
  var savedZoom = getPref("zoom", "normal");
  body.setAttribute("data-zoom", savedZoom);
  $$(".prefs [data-zoom]").forEach(function(b){
    b.setAttribute("aria-pressed", b.getAttribute("data-zoom")===savedZoom ? "true":"false");
    b.addEventListener("click", function(){
      var z = b.getAttribute("data-zoom");
      body.setAttribute("data-zoom", z); setPref("zoom", z);
      $$(".prefs [data-zoom]").forEach(function(o){ o.setAttribute("aria-pressed", o===b?"true":"false"); });
    });
  });

  /* ---------- guestbook (localStorage only) ---------- */
  (function guestbook(){
    var form = $("#gbForm"), list = $("#gbList");
    if(!form || !list) return;
    var seed = [
      { name:"The Webmaster", msg:"Welcome to my corner of the internet. Built with Claude, viewed best with curiosity.", t:"09 JUN 2026" },
      { name:"A Former Colleague", msg:"Reliable under gridlock. Would build a $4B terminal with again.", t:"07 JUN 2026" }
    ];
    function load(){
      var raw = LS.getItem("vmsn_guestbook");
      if(raw){ try{ return JSON.parse(raw); }catch(e){} }
      return seed.slice();
    }
    function save(arr){ LS.setItem("vmsn_guestbook", JSON.stringify(arr)); }
    function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
    function render(){
      var arr = load();
      list.innerHTML = arr.map(function(e){
        return '<li><div class="who"><b>'+esc(e.name)+'</b> <span class="t">— '+esc(e.t)+'</span></div>'+esc(e.msg)+'</li>';
      }).join("");
    }
    form.addEventListener("submit", function(e){
      e.preventDefault();
      var name = $("#gbName").value.trim(), msg = $("#gbMsg").value.trim();
      if(!name || !msg) return;
      var d = new Date();
      var months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
      var stamp = String(d.getDate()).padStart(2,"0")+" "+months[d.getMonth()]+" "+d.getFullYear();
      var arr = load();
      arr.unshift({ name:name, msg:msg, t:stamp });
      save(arr); render();
      form.reset();
      $("#gbName").focus();
    });
    render();
  })();

})();
