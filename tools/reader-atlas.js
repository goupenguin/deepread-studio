/* Each branch points to a passage in the published edition. No remote data or tracking. */
(() => {
  "use strict";
  const J = window.DeepReadJourney;
  const second = J.activeBook === "b2";
  const prefix = second ? "b2-" : "";
  const ep = n => "ep" + String(n).padStart(2,"0");
  const unit = second ? "章" : "集";
  const chapter = Number(document.body.dataset.epKey?.slice(2));
  const key = prefix + "mag-atlas-v1";
  const title = second ? "钱去了哪里" : "井川身边的人与公司";
  const edge = (name, label, detail, n, s, quote, direction="", intro=false) =>
    ({name,label,detail,n,s,quote,direction,intro,ref:second ? "c"+n+"s0"+s : "sec-"+s});
  const loans = [
    ["爱璐儿纸业科技",8,27.5],["大王纸品加工",5,24.5],["大宫制纸",6,22.8],
    ["磐城大王制纸",3,22.5],["爱璐儿特克赛尔",2,5.5],["赤平制纸",1,3],["富士纸业供应",1,1]
  ];
  const loanSum = loans.reduce((a,r) => a + Math.round(r[2]*10),0) / 10;
  const book1 = () => [
    {tab:"人物",hub:"井川意高",caption:"大王制纸",intro:"点一个名字，看看他和井川的关系。",edges:[
      edge("大王制纸","任职","新加坡那场牌局发生在 2011 年 5 月。牌桌上的井川意高，当时还是大王制纸的社长。",1,1,"作为大王制纸社长的他","",true),
      edge("K 氏","澳门贵宾厅中介","井川在回忆录里用 K 氏称呼这位中介。他带井川到澳门的贵宾厅玩百家乐。",2,2,"原书称他为 K 氏"),
      edge("井川伊势吉","祖父","井川伊势吉在四国创业，创办了大王制纸。",3,1,"祖父井川伊势吉"),
      edge("井川髙雄","父亲","井川髙雄接手家族企业。书里也写作井川高雄，两个名字指同一个人。",3,1,"父亲井川髙雄"),
      edge("佐光正义","接任社长","井川意高交出社长印信后，职业经理人佐光正义接任，开始主持董事会。",8,4,"佐光正义接任社长"),
      edge("井川俊高","叔父","井川俊高是髙雄的亲弟弟。到了公司控制权之争，叔父和意高父子站到了不同一边。",15,3,"井川髙雄的亲弟弟")
    ]},
    {tab:"借款", hub:"井川意高",caption:"借款人", intro:"箭头指向借款人。金额按各家公司累计，部分款项经其他公司转手。", edges:
      loans.map(([name,count,amount])=>edge(name,count+" 笔 · "+amount+" 亿日元",
        name+"共借出 "+amount+" 亿日元（="+(amount*125)+" 万美元="+
        (amount*850).toLocaleString("zh-CN")+" 万元人民币），占 7 家公司累计借款的约 "+
        (amount*100/loanSum).toFixed(1)+"%。",
        7,2,name,"in")), foot:"按书中汇率，1 美元折合 80 日元、6.8 元人民币。"},
    {tab:"经营权",hub:"大王制纸",caption:"董事会与股东",intro:"谁负责日常经营，谁在股东大会投票？", edges:[
      edge("子公司","借款审批","子公司把钱借给集团负责人时，董事会没有逐笔审议。账上留有记录，汇款却照常发生。",8,1,"零董事会决议"),
      edge("佐光正义","主持董事会","佐光接任社长后，掌握日常经营、工厂调度和财务审批的仍是公司管理层。",15,5,"掌管日常经营权的一方"),
      edge("北越纪州制纸","第一大股东","2012 年接手井川家族出售的股份并增持后，北越手握约两成表决权。日常经营仍由佐光团队负责。",15,4,"北越纪州制纸手握"),
      edge("可转债","股权稀释争议","如果债券陆续转成普通股，总股数就会增加。北越担心自己的持股占比被稀释，要求董事会重新审议。",16,2,"北越立刻发函强烈抗议")
    ]}
  ];
  const book2 = () => [
    {tab:"谁在经手", hub:"大谷翔平", caption:"球员",intro:"从球员身边的人开始，沿着账户追踪每一笔钱。",edges:[
      edge("水原一平","随队翻译","大谷翔平和水原一平常常并肩出现。一个人开口，另一个人把他的话转给球队、记者和身边的工作人员。",1,1,"水原一平靠在一起说笑","",true),
      edge("5848","工资账户","开户时，银行签名卡只留了大谷翔平一个人的名字。水原陪同翻译，没有签字支配账户的权限。",2,1,"新开立的工资账户尾号 5848"),
      edge("经纪人和顾问","受托管理财务","几个人分别过问了这个账户，却都听到水原转述的同一个答复。要核实大谷本人的意思，得有人直接去问他。",2,2,"大谷身边的财务班底"),
      edge("乙银行","开出治疗费支票","大谷同意支付治疗费，授权从商业账户开支票给水原。那张支票后来存进了水原自己的账户。",4,2,"自己的个人支票账户")
    ]},
    {tab:"资金流向",hub:"5848",caption:"大谷工资户",intro:"箭头表示实际收付。收款账户和投注账本分开看。",edges:[
      edge("球队","发放工资","大谷刚到美国打球时开了这个户头，球队定期把工资打进来。",2,1,"球队按期打进来的工资","in"),
      edge("球员卡平台","购卡","2024 年 1 月到 3 月，水原在 eBay 和 Whatnot 购买球员卡，花了约 32.5 万美元（约合 234 万元人民币）。",4,1,"eBay 和主打直播竞拍","out"),
      edge("牙医诊所","刷卡付费","水原把工资户的借记卡号给了诊所。大谷已经开过一张支票，诊所却从工资户另收了 6 万美元（约合 43.2 万元人民币）。",4,2,"借记卡卡号报给了牙医","out"),
      edge("1911","庄家关联账户","2022 年 2 月到 2023 年 10 月，汇入这个收款户的款项至少有 1,500 万美元（约合 1.08 亿元人民币）。",5,2,"汇入尾号 1911","out"),
      edge("1530","后续收款账户","2023 年 12 月换了收款户。此后到 2024 年 1 月 8 日，三笔汇款合计 125 万美元（约合 900 万元人民币）。",5,2,"5848 又往 1530","out")
    ],foot:"图中列出部分去向，未穷尽全部转账。按书中汇率，1 美元折合 7.2 元人民币。"},
    {tab:"号码和凭证",hub:"水原一平",caption:"使用人",intro:"这些号码各自指什么？点开看证据。",edges:[
      edge("0373","手机尾号","银行接到的电话里，同一个号码既用来查询水原自己的账户，也用来冒充大谷操作工资账户。",2,4,"同一个手机尾号 0373"),
      edge("35966","赊账投注编号","庄家用它记录水原的下注和输赢。算账时要把投注净亏与实际汇款分开。",3,1,"匿名编号：35966"),
      edge("Jay Min","收件假名","更衣室收到的包裹上出现了这个名字。手机浏览记录又把这个名字和水原联系起来。",4,1,"假名的来路"),
      edge("647519282","登录设备编号","银行在水原个人户和大谷工资户的访问日志里，发现了同一台设备的编号。",5,3,"编号 647519282 的设备")
    ]}
  ];
  const groups = second ? book2() : book1();
  const all = groups.flatMap(g=>g.edges);
  function load(k) {
    try { const a=JSON.parse(localStorage.getItem(k)); return Array.isArray(a) ? a : []; }
    catch (_) { return []; }
  }
  const id = e => ep(e.n)+"/"+e.ref+"/"+e.name;
  const seen = new Set(load(key));
  const compact = v => v.replace(/\s+/g,"");
  let watching;
  if (chapter && "IntersectionObserver" in window) {
    const marks = new Map();
    for (const e of all.filter(e=>e.n===chapter && !e.intro)) {
      let el = document.getElementById(e.ref)?.nextElementSibling;
      while (el && el.tagName !== "H2") {
        const inner = [el,...el.querySelectorAll("tr,p,li")].reverse().find(n=>compact(n.textContent).includes(compact(e.quote)));
        if (inner) {
          if (!marks.has(inner)) marks.set(inner,[]);
          marks.get(inner).push(e);
          break;
        }
        el=el.nextElementSibling;
      }
    }
    watching = new IntersectionObserver(entries => {
      if (document.hidden || J.looking()) return;
      const fresh = entries.filter(r=>r.isIntersecting);
      if (!fresh.length) return;
      load(key).forEach(v=>seen.add(v));
      fresh.forEach(r=>{marks.get(r.target).forEach(e=>seen.add(id(e)));watching.unobserve(r.target);});
      try { localStorage.setItem(key,JSON.stringify([...seen])); } catch (_) {}
    },{rootMargin:"0px 0px -10% 0px"});
    marks.forEach((_,node)=>watching.observe(node));
  }
  const dialog = document.createElement("dialog");
  dialog.className = "pocket-dialog";
  dialog.id = "readerAtlas";
  dialog.setAttribute("aria-labelledby","atlasTitle");
  dialog.innerHTML = '<div class="pocket-bar"><div><small></small><h2 id="atlasTitle"></h2></div><button type="button" data-dismiss aria-label="关闭图谱">×</button></div>'+
    '<div class="pocket-content"><div class="atlas-switch"><span></span><button type="button" data-all></button></div>'+
    '<div class="atlas-tabs" role="group" aria-label="选择图谱"></div><p class="atlas-intro"></p>'+
    '<div class="atlas-layout"><div class="atlas-chart"><svg aria-hidden="true" focusable="false"></svg>'+
    '<div class="atlas-hub"><b></b><small></small></div><div class="atlas-list"></div></div>'+
    '<div class="atlas-detail" aria-live="polite"><small></small><h3></h3><p></p><button type="button" data-source></button></div></div>'+
    '<p class="atlas-foot"></p></div>';
  document.body.append(dialog);
  const $ = s=>dialog.querySelector(s);
  $(".pocket-bar small").textContent = second ? "本垒失守　/　卷 II" : "百亿深渊　/　卷 I";
  $("#atlasTitle").textContent = title;
  let full = false, read, current, selected;
  function visible(e) { return full || e.intro || read.includes(ep(e.n)) || seen.has(id(e)); }
  function lines() {
    if (!dialog.open) return;
    const svg = $(".atlas-chart svg"), rect = svg.getBoundingClientRect(), hub = $(".atlas-hub").getBoundingClientRect();
    const from = hub.right-rect.left, y = hub.top+hub.height/2-rect.top;
    svg.setAttribute("viewBox","0 0 "+rect.width+" "+rect.height);
    svg.innerHTML = '<defs><marker id="atlasTip" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse"><path d="M0 0L6 3 0 6Z" fill="currentColor"/></marker></defs>';
    const items = current.edges.filter(visible);
    $(".atlas-list").querySelectorAll("button").forEach((btn,i) => {
      const r=btn.getBoundingClientRect(), to=r.left-rect.left, ty=r.top+r.height/2-rect.top;
      const path = document.createElementNS("http://www.w3.org/2000/svg","path");
      const x=from+(to-from)*.42;
      path.setAttribute("d","M"+(from+2)+","+y+" C"+x+","+y+" "+x+","+ty+" "+(to-2)+","+ty);
      if(items[i].direction) path.setAttribute(items[i].direction==="in"?"marker-start":"marker-end","url(#atlasTip)");
      path.setAttribute("class",items[i]===selected?"picked":"other");
      svg.append(path);
    });
  }
  function showEdge(e) {
    selected=e;
    const visibleEdges=current.edges.filter(visible);
    $(".atlas-list").querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",visibleEdges[i]===e));
    $(".atlas-detail small").textContent = "第 "+e.n+" "+unit+"　·　第 "+e.s+" 节";
    $(".atlas-detail h3").textContent = e.name;
    $(".atlas-detail p").textContent = e.detail;
    $("[data-source]").textContent = "回到书里看这段 →";
    lines();
  }
  function draw() {
    const visibleGroups=groups.filter(g=>g.edges.some(visible));
    if (!visibleGroups.includes(current)) current=visibleGroups[0];
    dialog.scrollTop=0;
    const tabs=$(".atlas-tabs"), list=$(".atlas-list");
    $(".atlas-switch span").textContent = full ? "全书关系已展开" : "随阅读进度展开";
    $("[data-all]").textContent = full ? "只看读过的" : "查看全图（含后文）";
    $("[data-all]").setAttribute("aria-pressed",full);
    tabs.replaceChildren();
    tabs.hidden=visibleGroups.length<2;
    visibleGroups.forEach(g=>{
      const button=document.createElement("button");
      button.type="button";
      button.textContent=g.tab;
      button.setAttribute("aria-pressed",current===g);
      button.onclick=()=>{current=g;draw();$(".atlas-tabs [aria-pressed=true]").focus({preventScroll:true});};
      tabs.append(button);
    });
    $(".atlas-intro").textContent=current.intro;
    $(".atlas-hub b").textContent=current.hub;
    $(".atlas-hub small").textContent=current.caption;
    list.replaceChildren();
    const edges=current.edges.filter(visible);
    edges.forEach(e=>{
      const button=document.createElement("button");
      button.type="button";
      const name=document.createElement("b"), label=document.createElement("small");
      name.textContent=e.name; label.textContent=e.label;
      button.append(name,label);
      button.onclick=()=>{
        showEdge(e);
        const d=$(".atlas-detail").getBoundingClientRect(), b=dialog.getBoundingClientRect();
        if (d.bottom > b.bottom && matchMedia("(max-width:590px)").matches) {
          const gap = button.getBoundingClientRect().top - $(".pocket-bar").getBoundingClientRect().bottom;
          dialog.scrollBy({top:Math.max(0,Math.min(gap-7,d.bottom-b.bottom+15)),behavior:"instant"});
        }
      };
      list.append(button);
    });
    $(".atlas-foot").textContent=current.foot || "";
    if (!second && current===groups[1] && edges.length===loans.length) {
      $(".atlas-hub small").textContent = loans.reduce((sum,row)=>sum+row[1],0)+" 笔借款";
      $(".atlas-foot").textContent = "合计 "+loanSum+" 亿日元（约合 1.335 亿美元、9.08 亿元人民币）。"+current.foot;
    }
    showEdge(edges.includes(selected) ? selected : edges.find(e=>e.n===chapter) || edges[0]);
    requestAnimationFrame(lines);
  }
  function open() {
    full=false;
    load(key).forEach(v=>seen.add(v));
    read=load(prefix+"mag-read-eps-v1");
    current=groups.find(g=>g.edges.some(e=>e.n===chapter&&visible(e))) || groups[0];
    selected=null;
    const menu = document.querySelector("#sidebar.open #sidebarClose");
    if (menu) menu.click();
    dialog.showModal();
    draw();
    dialog.scrollTop=0;
  }
  $("[data-source]").onclick=()=>{
    dialog.close();
    J.open(ep(selected.n)+".html#"+selected.ref,selected.quote);
  };
  $("[data-all]").onclick=()=>{full=!full;draw();};
  $("[data-dismiss]").onclick=()=>dialog.close();
  dialog.addEventListener("click", e=>{if(e.target===dialog)dialog.close();});
  if ("ResizeObserver" in window) new ResizeObserver(lines).observe($(".atlas-chart"));
  else window.addEventListener("resize",lines);
  document.querySelectorAll("[data-atlas]").forEach(b=>b.addEventListener("click",open));
})();
