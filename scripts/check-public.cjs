const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

async function main() {
  const browser = await chromium.launch({
    executablePath: execFileSync('which', ['google-chrome'], { encoding: 'utf8' }).trim(),
    args: ['--no-sandbox']
  });
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const target = new URL(process.env.PUBLIC_URL);
    target.searchParams.set('version', process.env.GITHUB_SHA);
    for (let attempt=0; attempt<24; attempt++) {
      await page.goto(target.href,{waitUntil:'domcontentloaded'});
      if (await page.locator('meta[name="revision"]').getAttribute('content',{timeout:2000}).catch(()=>null)===process.env.GITHUB_SHA) break;
      await new Promise(resolve=>setTimeout(resolve,5000));
    }
    assert.equal(await page.locator('meta[name="revision"]').getAttribute('content'),process.env.GITHUB_SHA);
    const source=page.getByRole('link',{name:'Source ↗'});
    const repo='https://github.com/'+process.env.GITHUB_REPOSITORY;
    assert.equal(await source.getAttribute('href'),repo);
    const [title,link]=await Promise.all([page.locator('#fullname').boundingBox(),source.boundingBox()]);
    assert(title && link && title.x+title.width<=link.x+1 && link.x+link.width<=391);
    for(let i=0;i<3;i++){
      await page.getByRole('button',{name:'Test scenarios'}).click();
      await page.locator('[data-case="'+i+'"]').click();
      assert.match(await page.locator('#result').innerText(),/^Passed/);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
    }
    await page.locator('summary').click();
    await page.locator('#recorded tbody tr').first().waitFor();
    assert(await page.locator('#recorded tbody tr').count()>0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=390));
    assert.deepEqual(errors,[]);
    console.log('Public page OK at 390px: three scenarios, source link, RTL samples and header bounds.');
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
