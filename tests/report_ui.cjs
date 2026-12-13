const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
(async()=>{
 const output=path.resolve('report-assets');fs.mkdirSync(output,{recursive:true});
 const server=spawn('python',['-m','http.server','8767','--bind','127.0.0.1','--directory','web'],{stdio:'ignore'});
 const browser=await chromium.launch({headless:true});
 const evidence={checks:[],screenshots:[],playwright:require('playwright/package.json').version};
 try{
 await new Promise(resolve=>setTimeout(resolve,700));
 const context=await browser.newContext({viewport:{width:1280,height:1100},acceptDownloads:true});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8767',{waitUntil:'load'});
 await page.waitForFunction(()=>document.querySelector('#price').textContent.includes('$'));
 assert.equal(await page.locator('#house-form [name]').count(),77);
 assert.equal(await page.locator('.model-row').count(),7);
 const baseline=await page.locator('#price').innerText();assert.match(baseline,/145/);
 evidence.baseline={id:1425,price:baseline,quality:await page.locator('#field-OverallQual').inputValue(),area:await page.locator('#field-GrLivArea').inputValue()};
 await page.screenshot({path:path.join(output,'01_interface.png'),fullPage:true});evidence.screenshots.push('01_interface.png');
 await page.locator('#field-OverallQual').fill('8');
 await page.waitForFunction(old=>document.querySelector('#price').textContent!==old,baseline);
 evidence.changedQuality={quality:8,price:await page.locator('#price').innerText()};
 evidence.checks.push('Changing quality recalculates the price');
 await page.screenshot({path:path.join(output,'02_changed_quality.png'),fullPage:true});
 await page.getByRole('button',{name:'Дом 2',exact:true}).click();
 assert.match(await page.locator('#price').innerText(),/250/);evidence.checks.push('Preset house 2 loads its prediction');
 await page.locator('#field-GrLivArea').fill('-1');
 await page.waitForFunction(()=>document.querySelector('#download').disabled);
 assert.match(await page.locator('#price').innerText(),/Проверьте/);evidence.checks.push('Negative area blocks prediction and CSV');
 await page.getByRole('button',{name:'Сбросить',exact:true}).click();
 assert.equal(await page.locator('#download').isEnabled(),true);
 await page.getByRole('button',{name:'Показать цену исходного дома',exact:true}).click();
 assert.match(await page.locator('#actual').innerText(),/236/);evidence.checks.push('Original price is displayed separately');
 await page.locator('#advanced summary').click();
 await page.locator('#field-search').fill('Garage');
 assert.equal(await page.locator('#extra-fields .field:visible').count(),6);evidence.checks.push('Search filters the additional fields');
 await page.locator('#field-search').fill('');
 await page.locator('#field-LotFrontage').fill('');await page.waitForTimeout(300);
 assert.equal(await page.locator('#download').isEnabled(),true);evidence.checks.push('Optional missing numeric value is supported');
 await page.locator('#advanced summary').click();
 for(const axis of ['GrLivArea','YearBuilt','OverallQual']){
  await page.locator('#axis').selectOption(axis);assert.equal(await page.locator('#chart polyline').count(),1);
 }
 evidence.checks.push('All three sensitivity axes display a chart');
 await page.locator('.model-row').filter({hasText:'Случайный лес'}).click();
 assert.equal(await page.locator('#prediction-title').innerText(),'Случайный лес');evidence.checks.push('Switching the model updates the displayed result');
 const pending=page.waitForEvent('download');await page.locator('#download').click();const download=await pending;
 const csvFile=path.join(output,'scenario.csv');await download.saveAs(csvFile);
 assert.equal(fs.readFileSync(csvFile,'utf8').trim().split('\n').length,8);evidence.checks.push('CSV contains seven model results and a header');
 await page.getByRole('button',{name:'Результаты эксперимента',exact:true}).click();
 assert.equal(await page.locator('#results-table tbody tr').count(),7);
 await page.screenshot({path:path.join(output,'03_results.png'),fullPage:true});evidence.screenshots.push('03_results.png');
 await page.getByRole('button',{name:'О проекте и файлы',exact:true}).click();
 for(const file of ['report.pdf','notebook.html'])assert.equal((await context.request.get('http://127.0.0.1:8767/'+file)).status(),200);
 evidence.checks.push('Report and notebook links return HTTP 200');
 await page.screenshot({path:path.join(output,'04_project.png'),fullPage:true});
 await page.locator('.brand').click();assert.equal(await page.locator('#estimate').isVisible(),true);
 await page.getByRole('button',{name:'Дом 1',exact:true}).click();
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:path.join(output,'05_mobile.png'),fullPage:true});
 const dimensions=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
 assert(dimensions.scroll<=dimensions.width,JSON.stringify(dimensions));evidence.checks.push('390px layout has no horizontal page overflow');
 const offline=await context.newPage();await offline.goto(pathToFileURL(path.resolve('web/index.html')).href);
 await offline.waitForFunction(()=>document.querySelector('#price').textContent.includes('$'));
 assert.match(await offline.locator('#price').innerText(),/145/);evidence.checks.push('Offline HTML calculates the same initial result');
 assert.deepEqual(errors,[]);evidence.checks.push('No uncaught JavaScript errors');
 evidence.status='passed';fs.writeFileSync(path.join(output,'ui-check.json'),JSON.stringify(evidence,null,2));
 console.log(JSON.stringify(evidence,null,2));
 }catch(error){evidence.status='failed';evidence.error=error.message;fs.writeFileSync(path.join(output,'ui-check.json'),JSON.stringify(evidence,null,2));throw error;}
 finally{await browser.close();server.kill();}
})().catch(error=>{console.error(error);process.exit(1)});

