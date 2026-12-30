"""Personal records stay local and exported artwork contains no note text."""
import os
from pathlib import Path
import struct
from offline_books import fixture,site,sync_playwright

TOKEN="PRIVATE_TEST_NOTE_NEVER_SHARE"

def run(ctx,root,sub,ep,n):
    prefix="b2-mag-" if sub else "mag-"
    page=ctx.new_page()
    issues=[]
    page.on("pageerror",lambda e:issues.append(str(e)))
    page.on("request", lambda r: issues.append(r.url) if TOKEN in r.url+(r.post_data or "") or "deepread-stats" in r.url else None)
    page.add_init_script("""window.ink=[];
      const write=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(str,...rest){ink.push(str);return write.call(this,str,...rest);};""")
    page.goto(root+sub+ep+".html")
    page.wait_for_function("""key=>Object.values(JSON.parse(localStorage.getItem(key)).days).some(v=>v>0)""",arg=prefix+"diary-v1")
    assert page.evaluate("k=>!Object.keys(JSON.parse(localStorage.getItem(k)).labs).length",prefix+"diary-v1")
    page.locator("[data-bp-next]").first.click()
    page.locator("[data-bp-prev]").first.click()
    if not sub:
        page.locator("[data-sandbox] input[type=range]").first.press("ArrowRight")
    else:
        page.locator("figure.exhibit [role=tab]").nth(1).click()
    records=page.evaluate("k=>JSON.parse(localStorage.getItem(k))",prefix+"diary-v1")
    assert len(records["labs"])==2,records
    assert list(records["days"]) and not records["initial"]
    page.evaluate("""([prefix,key,count,secret])=>{
        const d=JSON.parse(localStorage.getItem(prefix+'diary-v1'));
        const old=new Date();old.setDate(old.getDate()-2);
        const day=[old.getFullYear(),(old.getMonth()+1+'').padStart(2,'0'),(''+old.getDate()).padStart(2,'0')].join('-');
        d.days[day]=240000;
        localStorage.setItem(prefix+'diary-v1',JSON.stringify(d));
        localStorage.setItem(prefix+'read-eps-v1',JSON.stringify(JSON.parse(document.body.dataset.epKeys).filter(x=>x!==key)));
        localStorage.setItem(prefix+'bookmarks-v1',JSON.stringify([{epUrl:key+'.html',epLabel:key,quote:document.querySelector('#articleBody>p:not(.rate-note)').innerText.slice(0,32),note:secret}]));
    }""",[prefix,ep,n,TOKEN])
    page.locator(".article-header [data-toggle-read]").click()
    page.locator(".article-header [data-diary]").click()
    assert "历时 3 天" in page.locator(".diary-span").inner_text()
    assert "2 天" in page.locator(".diary-stats").inner_text()
    assert page.locator(".diary-marks .read").count()==n
    assert "完读" in page.locator("[data-plate]").inner_text()
    page.click(".diary-notes summary")
    assert TOKEN in page.locator(".diary-notes").inner_text()
    page.click("[data-plate]")
    assert page.evaluate("() => ink.some(t=>t.includes('完 读')) && !ink.join('').includes('PRIVATE_TEST_NOTE')")
    with page.expect_download() as event:
        page.locator(".diary-save").click()
    download=event.value
    assert "完读藏书票" in download.suggested_filename
    raw=Path(download.path()).read_bytes()
    assert raw.startswith(b"\x89PNG") and struct.unpack(">II",raw[16:24])==(1200,1500)
    assert TOKEN.encode() not in raw
    page.keyboard.press("Escape")
    page.locator(".diary-notes button").first.click()
    page.wait_for_selector("mark[data-reader-anchor-hl]")
    page.locator(".reader-return button:last-of-type").click()
    page.reload()
    page.locator(".article-header [data-diary]").click()
    page.click(".diary-labs summary")
    assert page.locator(".diary-labs button").count()==2
    page.locator(".diary-labs button").first.click()
    page.wait_for_selector(".reader-return")
    assert page.locator("[data-brain-lab]").first.evaluate("e=>e.getBoundingClientRect().top<innerHeight && e.getBoundingClientRect().bottom>0")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
    assert not issues,issues
    print(sub or "book1","2 interactive entries deduplicated, original note jump, 3-day completion, PNG",len(raw),"bytes")
    page.close()

if __name__=="__main__":
    with site() as (_,root),sync_playwright() as p:
        b=getattr(p,os.environ.get("READER_BROWSER","chromium")).launch(headless=True)
        ctx=fixture(b.new_context(viewport={"width":390,"height":844}))
        run(ctx,root,"","ep01",24)
        run(ctx,root,"mizuhara/","ep03",8)
        b.close()
