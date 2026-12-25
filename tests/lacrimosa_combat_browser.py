"""Targeted Chromium test. Pass the development server's URL as the first argument."""
import sys
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    def expose(route):
        src = route.fetch().text()
        route.fulfill(body=src.replace("menus(app);", "window.testApp=app; menus(app);"),
                      content_type="text/javascript")
    page.route("**/main.js", expose)
    page.goto(sys.argv[1].rstrip("/") + "/?sandbox")
    page.wait_for_selector("#pause")
    page.keyboard.press("F2")
    page.get_by_role("button", name="Lacrimosa savaş testi", exact=True).click()
    page.get_by_label("Başlangıçta boss AI açık").uncheck()
    page.get_by_role("button", name="Karşılaşmayı başlat").click()
    page.wait_for_function("testApp.s.encounter && testApp.s.elapsed > 0.05 && !testApp.loading.active")
    x = page.evaluate("testApp.s.p.x")
    page.keyboard.down("KeyD")
    page.wait_for_function("x => testApp.s.p.x > x + 3", arg=x)
    page.keyboard.up("KeyD")
    page.keyboard.press("F2")
    page.get_by_role("button", name="Lacrimosa savaş testi", exact=True).click()
    assert page.get_by_role("button", name="Boss AI kapalı").is_visible()
    page.get_by_role("button", name="Yakalama kolu", exact=True).click()
    assert not page.locator("dialog").is_visible(), page.locator("dialog").inner_text()
    page.wait_for_function("testApp.s.encounter.captor", timeout=9000)
    # Direct the gameplay inputs at the field after leaving the developer dialog.
    page.get_by_label("Oyun alanı").click(position={"x": 300, "y": 250})
    page.keyboard.down("KeyD")
    page.keyboard.press("Space")
    assert not page.locator("dialog").is_visible(), page.locator("dialog").inner_text()
    assert page.evaluate("testApp.s.encounter.captor && !testApp.s.p.clip && !testApp.s.p.vx")
    page.keyboard.up("KeyD")
    try:
        page.wait_for_function("!testApp.s.encounter.captor && testApp.s.p.hp < testApp.s.p.max")
    except Exception:
        print(page.evaluate("""() => {
          const {s,dialog}=testApp;
          return {hp:s.p.hp, max:s.p.max, god:s.god, state:s.encounter?.captor?.state,
                  hands:s.encounter?.hands.map(t=>[t.state,t.time]), dialog:dialog.open,
                  camera:s.camera.x, elapsed:s.elapsed};
        }"""), errors, flush=True)
        raise
    page.evaluate("""async () => {
      const {startEncounter}=await import('/game/lacrimosa-combat.js');
      const {world,step,enter}=await import('/engine/world.js');
      const {hurt}=await import('/engine/combat.js');
      const s=world(testApp.data), p=s.p, input={dir:0,tap:()=>false};
      let f=startEncounter(s); f.ai=false;
      const check=(ok,msg)=>{if(!ok) throw Error(msg)};
      const until=(fn,msg)=>{for(let i=0;i<1000;i++){if(fn())return;step(s,input,1/60)} throw Error(msg)};
      const done=()=>until(()=>!f.pending && !f.hands.length,'cleanup');
      f.request('arm'); until(()=>f.hands.length,'arm');p.x=100;
      until(()=>f.hands[0]?.state==='grab_miss','miss');done();
      p.x=550; f.request('arm');until(()=>f.captor,'grab');
      const hp=p.hp; until(()=>p.hp<hp,'crush');done();
      check(p.hp===hp-f.cfg.crushDamage && p.ground && p.y===460 && !f.captor,'single crush and release');
      f.request('attack');until(()=>f.hands[0]?.state==='slam','slam');
      check(p.hp===hp-f.cfg.crushDamage,'early damage'); done();
      check(p.hp===hp-f.cfg.crushDamage-f.cfg.damage,'single impact');
      f.request('shield');until(()=>f.boss.damageBlocked(),'cage');
      const bossHP=f.boss.hp; hurt(s,f.boss,20,1);check(f.boss.hp===bossHP,'closed cage');
      const [left,right]=f.hands;hurt(s,left,left.hp,1);check(right.hp===f.cfg.shieldHP,'independent HP');
      hurt(s,f.boss,20,1);check(f.boss.hp===bossHP-20,'broken cage');done();
      p.x=550; f.request('arm');until(()=>f.captor,'second grab');
      f.boss.hp=f.boss.max*.5;step(s,input,1/60);check(f.boss.phase===2 && !f.captor && !f.hands.length,'rage cleanup');
      f.request('rage');until(()=>f.hands.some(t=>t.parent),'chain spawn');
      const child=f.hands.find(t=>t.parent),parent=child.parent;
      for(let i=0;i<12;i++){step(s,input,1/60);let a=f.anchor(parent,'rage_spawn_anchor');
        check(Math.hypot(child.x-a.x,child.y-a.y)<.001,'chain follows');}
      until(()=>child.state==='chain_grab','chain grab');

      until(()=>f.captor===child,'chain capture');const before=p.hp;
      until(()=>p.hp<before,'chain crush');check(p.hp===before-f.cfg.crushDamage,'chain damage');
      hurt(s,parent,parent.hp,1);step(s,input,1/60);check(!f.captor && !f.hands.includes(child),'parent cleanup');done();
      p.x=550;f.request('rage');until(()=>f.hands.some(t=>t.state==='chain_swipe'),'chain swipe');
      const swipeHP=p.hp;done();check(p.hp===swipeHP-f.cfg.damage,'chain swipe damage');
      p.x=550;f.request('arm');until(()=>f.captor,'capture before arm death');
      hurt(s,f.captor,f.captor.hp,1);step(s,input,1/60);check(!f.captor,'dead arm releases');done();
      f.request('arm');until(()=>f.captor,'capture before player death');
      p.hp=0;step(s,input,1/60);check(!s.encounter && p.hp===p.max,'respawn clears capture');
      f=startEncounter(s);f.ai=false;
      p.x=550;f.request('arm');until(()=>f.captor,'capture before reset');
      f=startEncounter(s);check(!f.captor && !f.hands.length && s.actors.length===1,'reset');
      f.ai=false;f.request('arm');until(()=>f.captor,'capture before exit');
      enter(s,'village');check(!s.encounter && !s.actors.some(t=>t.encounterPart),'exit');
    }""")
    page.keyboard.press("F2")
    page.get_by_role("button", name="Lacrimosa savaş testi", exact=True).click()
    page.get_by_role("button", name="Faz 3", exact=True).click()
    page.get_by_role("button", name="Kapat ×").click()
    page.wait_for_function("testApp.s.encounter.hands.some(a=>a.kind==='avatar' && a.state==='idle')")
    page.keyboard.press("F2")
    page.get_by_role("button", name="Lacrimosa savaş testi", exact=True).click()
    page.get_by_role("button", name="Gövde saldırısı", exact=True).click()
    page.wait_for_function("testApp.s.encounter.hands[0].state==='fallen_idle'")
    assert not errors, errors
    print("F2 ve Chromium savaş kontrolleri geçti.")
    browser.close()
