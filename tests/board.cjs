// Run with Node.js, playwright-core and Edge: node tests/board.cjs [path/to/index.html]
// The app runs from file:// in a fresh profile. No user data or network required.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const file = pathToFileURL(resolve(process.argv[2] || resolve(__dirname, '../index.html'))).href;
const cases = [];
function test(title, run, dpr = 1, touch = false) { cases.push({ title, run, dpr, touch }); }

async function screenPoint(page, x, y) {
  return page.evaluate(([x, y]) => {
    const r = document.querySelector('#canvas').getBoundingClientRect();
    return [r.left + view.x + x * view.zoom, r.top + view.y + y * view.zoom];
  }, [x, y]);
}

async function drag(page, from, to) {
  await page.mouse.move(...await screenPoint(page, ...from));
  await page.mouse.down();
  await page.mouse.move(...await screenPoint(page, ...to), {steps: 6});
  await page.mouse.up();
}

async function slider(page, id, value) {
  await page.locator('#' + id).evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event('input', {bubbles:true}));
    el.dispatchEvent(new Event('change', {bubbles:true}));
  }, value);
}

async function insertImage(page) {
  const png = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 220;
    c.height = 130;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0077ff';
    ctx.fillRect(0, 0, 220, 130);
    return c.toDataURL().split(',')[1];
  });
  await page.locator('#fileInput').setInputFiles({
    name:'sample.png', mimeType:'image/png', buffer:Buffer.from(png, 'base64'),
  });
  await page.waitForFunction(() => activeLayer().images.length === 1);
}

async function addText(page, text, x = 520, y = 400) {
  await page.locator('[data-tool="text"]').click();
  await slider(page, 'sizeInput', 36);
  await page.mouse.click(...await screenPoint(page, x, y));
  await page.locator('.text-input').fill(text);
  await page.locator('.text-input').press('Enter');
}

test('actual PNG, JPEG and WebP exports use exact document pixels on a 2× display', async page => {
  await page.evaluate(() => { setDocSize(800, 600); setBg('#1a5599'); });
  for (const [fmt, ext, color] of [
    ['png-transparent','png',[0,0,0,0]], ['png-bg','png',[26,85,153,255]],
    ['png-white','png',[255,255,255,255]], ['jpeg','jpg',[255,255,255,255]],
    ['webp','webp',[0,0,0,0]],
  ]) {
    const pending = page.waitForEvent('download');
    await page.evaluate(fmt => exportImage(fmt), fmt);
    const download = await pending;
    assert.ok(download.suggestedFilename().endsWith('.' + ext));
    const data = await readFile(await download.path());
    const actual = await page.evaluate(async bytes => {
      const img = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      ctx.drawImage(img,0,0);
      return [img.width,img.height,...ctx.getImageData(0,0,1,1).data];
    }, Array.from(data));
    assert.deepEqual(actual,[800,600,...color],fmt);
  }
}, 2);

test('half-opacity stroke and eraser agree with exports, undo and redo on a 2× display', async page => {
  await page.locator('[data-tool="pen"]').click();
  await slider(page, 'sizeInput', 48);
  await slider(page, 'opacityInput', 50);
  await drag(page, [400, 400], [800, 400]);
  const alpha = () => page.evaluate(() => buildExportCanvas(false).getContext('2d').getImageData(600,400,1,1).data[3]);
  const first = await alpha();
  assert.ok(Math.abs(first - 128) <= 1, 'expected 50% ink, got alpha ' + first);
  await page.locator('[data-tool="eraser"]').click();
  await slider(page, 'opacityInput', 100);
  await drag(page, [600, 320], [600, 470]);
  assert.equal(await alpha(), 0);
  await page.keyboard.press('Control+z');
  assert.equal(await alpha(), first);
  await page.keyboard.press('Control+Shift+z');
  assert.equal(await alpha(), 0);
}, 2);

test('undo and immediate export in one JS turn preserve earlier pixels and zoom', async page => {
  await drag(page, [300, 200], [600, 200]);
  await drag(page, [300, 300], [600, 300]);
  const result = await page.evaluate(() => {
    view.zoom = 1.37; view.x = 80; view.y = -25;
    undo();
    const c = buildExportCanvas(false).getContext('2d');
    return [c.getImageData(450,200,1,1).data[3],c.getImageData(450,300,1,1).data[3],view.zoom,view.x,view.y];
  });
  assert.deepEqual(result,[255,0,1.37,80,-25]);
  await drag(page, [300, 400], [600, 400]);
  assert.equal(await page.locator('#redoBtn').isDisabled(), true);
  assert.deepEqual(await page.evaluate(() => {
    redo();
    const c = buildExportCanvas(false).getContext('2d');
    return [200,300,400].map(y => c.getImageData(450,y,1,1).data[3]);
  }), [255,0,255]);
});

test('resize across tile boundaries, clear, undo and redo keep exactly the intended pixels', async page => {
  const frames = await page.evaluate(() => {
    const l = activeLayer();
    const rect = {x:249,y:249,w:270,h:270};
    l.ctx.fillStyle = '#27a6ef';
    l.ctx.fillRect(rect.x,rect.y,rect.w,rect.h);
    pushHistory({layer:l, rect});
    const frames = [];
    function check() {
      const c = buildExportCanvas(false);
      const ctx = c.getContext('2d');
      frames.push([c.width,c.height,...[248,249,255,256,401,402,511,512,518,519].map(x => ctx.getImageData(x,x,1,1).data[3])]);
    }
    check();
    setDocSize(402,402); check();
    setDocSize(600,600); check();
    clearActiveLayer(); check();
    for(let i=0; i<4; i++) { undo(); check(); }
    for(let i=0; i<4; i++) { redo(); check(); }
    return frames;
  });
  const blank = Array(10).fill(0);
  const full = [1200,800,0,255,255,255,255,255,255,255,255,0];
  const partial = [0,255,255,255,255,0,0,0,0,0];
  const small = [402,402,...partial], big = [600,600,...partial], empty = [600,600,...blank];
  assert.deepEqual(frames,[full,small,big,empty,big,small,full,[1200,800,...blank],full,small,big,empty]);
});

test('40 undo steps, redo, branching, and no full-canvas PNG serialization', async page => {
  const result = await page.evaluate(() => {
    let encodes = 0;
    const original = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function(...args) { encodes++; return original.apply(this,args); };
    setDocSize(128,128);
    for (let i=0;i<45;i++) {
      const l=activeLayer();
      l.ctx.fillRect(i,0,1,1);
      pushHistory({layer:l, rect:{x:i,y:0,w:1,h:1}});
    }
    const count = () => Array.from(activeLayer().ctx.getImageData(0,0,45,1).data).filter((a,i) => i%4===3 && a===255).length;
    for (let i=0;i<46;i++) undo();
    const first = count();
    for (let i=0;i<46;i++) redo();
    const last = count();
    undo(); clearActiveLayer(); redo();
    return [first,last,count(),encodes];
  });
  assert.deepEqual(result, [5,45,0,0]);
});

test('layer previews update after drawing, hide and restore the correct layer', async page => {
  const thumbHasInk = () => page.evaluate(() => {
    const c = document.querySelector('.layer-row.active .thumb');
    const data = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    return data.some((r,i) => i%4===0 && r<100 && data[i+3]>100);
  });
  await slider(page,'sizeInput',80);
  await drag(page, [300, 400], [900, 400]);
  await page.waitForTimeout(60);
  assert.ok(await thumbHasInk(), 'layer thumbnail should include the finished stroke');
  await page.locator('#addLayerBtn').click();
  assert.equal(await thumbHasInk(),false);
  await page.locator('.layer-row').last().locator('.mini').first().click();
  const alpha = () => page.evaluate(() => buildExportCanvas(false).getContext('2d').getImageData(600,400,1,1).data[3]);
  assert.equal(await alpha(),0);
  await page.keyboard.press('Control+z');
  assert.equal(await alpha(),255);
  await page.keyboard.press('Control+z');
  assert.equal(await page.locator('.layer-row').count(),1);
  assert.equal(await thumbHasInk(),true);
});

test('layer name is editable, literal text, and undoable', async page => {
  const name = '<b>周末</b>';
  page.once('dialog', dialog => dialog.accept(name));
  await page.locator('.layer-name').first().dblclick();
  const edit = page.locator('.layer-row input').first();
  if(await edit.count()) { await edit.fill(name); await edit.press('Enter'); }
  assert.equal(await page.locator('.layer-name').first().textContent(),name);
  await page.keyboard.press('Control+z');
  assert.notEqual(await page.locator('.layer-name').first().textContent(),name);
  await page.keyboard.press('Control+y');
  assert.equal(await page.locator('.layer-name').first().textContent(),name);
});

test('Escape discards new or edited text, while deleting all text is undoable', async page => {
  const texts = () => page.evaluate(() => activeLayer().texts.map(t=>t.text));
  await page.locator('[data-tool="text"]').click();
  await page.mouse.click(...await screenPoint(page, 510, 310));
  const editor = page.locator('.text-input');
  await editor.fill('取消');
  await editor.press('Escape');
  assert.deepEqual(await texts(),[]);
  await addText(page,'画板文字');
  const edit = async () => {
    await page.locator('[data-tool="select"]').click();
    const center = await page.evaluate(() => { const t=activeLayer().texts[0]; return [t.x+t.w/2,t.y+t.h/2]; });
    await page.mouse.dblclick(...await screenPoint(page, ...center));
  };
  await edit(); await editor.fill('文字修改'); await editor.press('Escape');
  assert.deepEqual(await texts(),['画板文字']);
  await edit(); await editor.fill(''); await editor.press('Enter');
  assert.deepEqual(await texts(),[]);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await texts(),['画板文字']);
});

test('image opacity persists through undo and redo; dragging a side preserves height', async page => {
  await insertImage(page);
  await page.locator('[data-tool="select"]').click();
  await page.mouse.click(...await screenPoint(page,600,400));
  await slider(page,'opacityInput',40);
  const alpha = await page.evaluate(() => {
    const read = () => buildExportCanvas(false).getContext('2d').getImageData(600,400,1,1).data[3];
    const first = read(); undo(); const second=read(); redo();
    return [first,second,read()];
  });
  assert.deepEqual(alpha,[102,255,102]);
  await page.mouse.click(...await screenPoint(page,600,400));
  const before = await page.evaluate(() => { const o=sel.obj; return [o.x+o.w,o.y+o.h/2,o.w,o.h]; });
  await drag(page,before.slice(0,2),[before[0]+50,before[1]+25]);
  const after = await page.evaluate(() => [sel.obj.w,sel.obj.h]);
  assert.ok(Math.abs(after[0] - before[2] - 50) < 3);
  assert.equal(after[1], before[3]);
});

test('topmost text is selectable over an image without consuming redo', async page => {
  await insertImage(page);
  await addText(page,'重叠测试',525,400);
  await page.evaluate(() => { setBg('#778899'); undo(); });
  await page.locator('[data-tool="select"]').click();
  await page.mouse.click(...await screenPoint(page,565,400));
  assert.equal(await page.evaluate(() => sel?.kind),'text');
  await page.keyboard.press('Control+y');
  assert.equal(await page.evaluate(() => state.bg),'#778899');
});

test('touch layout, menu bounds, drawer and real canvas taps on phones and tablets', async page => {
  for(const [width,height] of [[320,600],[390,844],[430,900],[641,650],[768,1024],[844,390],[1024,540],[900,550],[1366,768]]) {
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const overflow=await page.evaluate(()=>{
      const selectors=['.topbar','#tools','.props','#stage'];
      const broken=selectors.filter(s=>{
        const el=document.querySelector(s);
        return el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1;
      });
      const paper=document.querySelector('#paper').getBoundingClientRect();
      const area=canvas.getBoundingClientRect();
      if(paper.x<area.x||paper.y<area.y||paper.right>area.right||paper.bottom>area.bottom)broken.push('paper');
      return broken;
    });
    assert.deepEqual(overflow,[],width+' px layout overflow: '+overflow);
    for(const button of ['#sizeBtn','#bgBtn','#exportBtn']){
      await page.tap(button);
      const menus=page.locator('.menu.open');
      assert.equal(await menus.count(),1);
      const m=await menus.boundingBox();
      assert.ok(m.x>=0&&m.y>=0&&m.x+m.width<=width&&m.y+m.height<=height);
    }
    await page.keyboard.press('Escape');
    if(await page.isVisible('#layerToggle')){
      await page.tap('#layerToggle');
      assert.ok(await page.isVisible('#layers'));
      await page.tap('#closeLayers');
      assert.ok(!await page.isVisible('#layers'));
    }
    const [x,y]=await screenPoint(page,600,400);
    await page.touchscreen.tap(x,y);
    assert.ok(await page.evaluate(()=>activeLayer().ctx.getImageData(600,400,1,1).data[3]>0));
    await page.keyboard.press('Control+z');
  }
},1,true);

test('I opens the image picker, H pans, fit resets and hidden layers reject edits',async page=>{
  const chooser=page.waitForEvent('filechooser');
  await page.locator('body').press('i');
  await (await chooser).setFiles([]);
  assert.equal(await page.evaluate(()=>state.tool),'pen');
  const before=await page.evaluate(()=>({...view}));
  await page.keyboard.press('h');
  await drag(page,[300,300],[450,420]);
  assert.ok(await page.evaluate(x=>view.x>x+75,before.x));
  await page.keyboard.press('Control+0');
  assert.deepEqual(await page.evaluate(()=>({...view})),before);
  await page.locator('.layer-row .mini').first().click();
  await page.keyboard.press('p');
  await drag(page,[300,200],[600,200]);
  assert.equal(await page.evaluate(()=>activeLayer().ctx.getImageData(400,200,1,1).data[3]),0);
});

test('soft strokes and shapes undo cleanly even across tile boundaries',async page=>{
  await slider(page,'sizeInput',48);
  for(const tool of ['pen','pencil','brush','rect','ellipse','arrow','line']){
    await page.locator('[data-tool="'+tool+'"]').click();
    await drag(page,[181,170],[1015,628]);
    assert.deepEqual(await page.evaluate(()=>{
      const hasInk=()=>activeLayer().ctx.getImageData(0,0,docW,docH).data.some(n=>n!==0);
      const before=hasInk();
      undo();const undone=hasInk();
      redo();const again=hasInk();
      undo();return [before,undone,again];
    }),[true,false,true],tool);
  }
},1.5);

test('active preview stays below opaque upper layers and hidden layers stay out of export',async page=>{
  await page.locator('#addLayerBtn').click();
  await page.locator('[data-color="#315fea"]').click();
  await slider(page,'sizeInput',80);
  await drag(page,[450,400],[750,400]);
  await page.locator('.layer-name').last().click();
  await page.locator('[data-color="#ed5151"]').click();
  await page.mouse.move(...await screenPoint(page,600,240));
  await page.mouse.down();
  await page.mouse.move(...await screenPoint(page,600,550));
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>done())));
  const preview=()=>page.evaluate(()=>Array.from(dctx.getImageData((view.x+600*view.zoom)*dpr,(view.y+400*view.zoom)*dpr,1,1).data));
  assert.deepEqual(await preview(),[49,95,234,255]);
  await page.mouse.up();
  assert.deepEqual(await preview(),[49,95,234,255]);
  await page.locator('.layer-row').first().locator('.mini').first().click();
  assert.deepEqual(await page.evaluate(()=>Array.from(buildExportCanvas(false).getContext('2d').getImageData(600,400,1,1).data)),[237,81,81,255]);
},2);

test('IME composition, Ctrl+D duplication, color edits and their undo entries',async page=>{
  await page.keyboard.press('t');
  await page.mouse.click(...await screenPoint(page,440,310));
  const input=page.locator('.text-input');
  await input.fill('文字');
  await input.dispatchEvent('keydown',{key:'Enter',isComposing:true});
  assert.equal(await input.count(),1);
  await input.press('Enter');
  await page.keyboard.press('Control+d');
  await page.locator('#hexColor').fill('ab004f');
  await page.keyboard.press('Enter');
  const colors=()=>page.evaluate(()=>activeLayer().texts.map(o=>o.color));
  assert.deepEqual(await colors(),['#111111','#ab004f']);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await colors(),['#111111','#111111']);
  await page.keyboard.press('Control+z');
  assert.deepEqual(await colors(),['#111111']);
});


(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
  let passed=0;
  try {
    console.log('Testing',file,'on',browser.version());
    for(const {title,run,dpr,touch} of cases) {
      const page = await browser.newPage({viewport:{width:1536,height:960},deviceScaleFactor:dpr,offline:true,hasTouch:touch});
      page.setDefaultTimeout(3000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      try {
        await page.goto(file);
        await run(page);
        assert.deepEqual(errors,[]);
        console.log('PASS', title);
        passed++;
      } catch(err) {
        console.error('FAIL', title, '\n',err.message.slice(0,500),errors);
        process.exitCode=1;
      } finally { await page.close(); }
    }
  } finally {
    await browser.close();
    console.log(passed + '/' + cases.length,'passed');
  }
})().catch(err=>{ console.error(err); process.exitCode=1; });
