import {test,expect} from '@playwright/test';
test('chapter, notes, quiz grading, review, and reload persistence',async({page})=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/');await expect(page.getByRole('heading',{name:'한 걸음씩, Green Belt에 가까이.'})).toBeVisible();await page.getByRole('button',{name:'첫 학습 시작하기'}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('textbox',{name:/나의 학습 메모/}).fill('DPMO 분모는 총 결함 기회 수');await page.getByRole('button',{name:'학습 완료 표시'}).click();await page.getByRole('button',{name:'연습문제 풀기',exact:true}).click();for(let i=0;i<3;i++){await page.locator('.options button').nth(3).click();if(i<2)await page.getByRole('button',{name:'다음',exact:true}).click()}await page.getByRole('button',{name:'제출하고 해설 보기'}).click();await expect(page.locator('.result-heading')).toContainText('0 / 3 정답');await page.getByRole('button',{name:'결과 닫기'}).click();await page.getByRole('button',{name:/오답 노트/}).click();await expect(page.locator('.review-item')).toHaveCount(3);await page.reload();await page.getByRole('button',{name:'나의 노트'}).click();await expect(page.getByText('DPMO 분모는 총 결함 기회 수')).toBeVisible();await page.getByRole('button',{name:'전체 커리큘럼'}).click();await expect(page.locator('.chapter-card')).toHaveCount(25);await page.getByRole('textbox',{name:'챕터 검색'}).fill('가설');await expect(page.locator('.chapter-card')).toHaveCount(1);await expect(page.getByRole('heading',{name:'가설 검정'})).toBeVisible();expect(errors).toEqual([])});
test('correct retry removes question from review',async({page})=>{await page.goto('/');await page.evaluate(()=>{localStorage.setItem('greenbelt.v1',JSON.stringify({completed:[],answers:{'1-2':{choice:0,date:Date.now()}},attempts:[],notes:{},bookmarks:[],activity:{},target:'',lastChapter:1}))});await page.reload();await page.getByRole('button',{name:/오답 노트/}).click();await page.getByRole('button',{name:'전체 재도전'}).click();await page.locator('.options button').nth(1).click();await page.getByRole('button',{name:'제출하고 해설 보기'}).click();await expect(page.locator('.result-heading')).toContainText('1 / 1 정답');await page.getByRole('button',{name:'결과 닫기'}).click();await expect(page.getByRole('heading',{name:'아직 쌓인 오답이 없어요'})).toBeVisible()});
test('mobile navigation and layout have no horizontal overflow',async({page})=>{await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.getByRole('heading',{name:'한 걸음씩, Green Belt에 가까이.'})).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.getByRole('button',{name:'메뉴 열기'}).click();await page.getByRole('button',{name:'실전 연습',exact:true}).click();await expect(page.getByRole('heading',{name:'혼합 모의 연습'})).toBeVisible();await page.getByRole('button',{name:'모의 연습 시작'}).click();await expect(page.getByText('1 / 25 문항')).toBeVisible();await expect(page.getByText(/29:|30:/)).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()});
test('backup export and restore, bookmark, source PDF',async({page})=>{await page.goto('/');const source=await page.request.get('/manual.pdf');expect(source.headers()['content-type']).toContain('pdf');await page.getByRole('button',{name:'첫 학습 시작하기'}).click();await page.getByRole('button',{name:'북마크',exact:true}).click();await expect(page.getByRole('button',{name:'북마크',exact:true})).toHaveAttribute('aria-pressed','true');await page.getByRole('button',{name:'챕터 닫기'}).click();await page.getByRole('button',{name:'학습 리포트',exact:true}).click();const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'내보내기'}).click();const download=await downloadPromise;await download.saveAs('/tmp/greenbelt-test-backup.json');await page.locator('input[type=file]').setInputFiles('/tmp/greenbelt-test-backup.json');await expect(page.getByRole('status')).toContainText('학습 기록을 가져왔습니다.');await page.getByRole('button',{name:'나의 노트'}).click();await expect(page.getByRole('heading',{name:/01 · 식스시그마란/})).toBeVisible()});
test('timed practice submits unanswered questions when the clock expires',async({page})=>{await page.clock.install();await page.goto('/');await page.getByRole('button',{name:'실전 연습',exact:true}).click();await page.getByRole('button',{name:'모의 연습 시작'}).click();await page.clock.runFor(30*60*1000);await expect(page.locator('.result-heading')).toContainText('시간이 종료되었습니다');await expect(page.locator('.result-heading')).toContainText('0 / 25 정답');await page.getByRole('button',{name:'결과 닫기'}).click();await page.getByRole('button',{name:/오답 노트/}).click();await expect(page.locator('.review-item')).toHaveCount(25)});

test('guided lesson saves worked example and applied exercise, then shows mastery', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '첫 학습 시작하기' }).click();
  await page.getByText('결함과 불량 단위', { exact: true }).click();
  await expect(page.getByText(/한 주문에서 주소와 제품이/)).toBeVisible();
  await page.getByRole('button', { name: '다음 단계 보기' }).click();
  await expect(page.getByText(/검사 기회는 200/)).toBeVisible();
  const sliders = page.getByRole('slider');
  await expect(sliders).toHaveCount(3);
  await expect(page.locator('.lab-results')).toContainText('5,000');
  await sliders.nth(2).press('ArrowRight');
  await expect(page.locator('.lab-results')).toContainText('5,625');
  const calculation = page.getByRole('textbox', { name: '계산 결과' });
  await calculation.fill('900');
  await page.getByRole('button', { name: '풀이 확인' }).click();
  await expect(page.getByText(/다시 생각해 보세요/)).toBeVisible();
  await calculation.fill('9,000');
  await page.getByRole('button', { name: '풀이 확인' }).click();
  await expect(page.getByText('실습 완료')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '첫 학습 시작하기' }).click();
  await expect(page.getByText('실습 완료')).toBeVisible();
  await expect(page.getByText(/검사 기회는 200/)).toBeVisible();
  await page.getByRole('button', { name: '연습문제 풀기', exact: true }).click();
  const correctAnswers = /공정 변동 감소와 고객 만족 향상|^B5,000$|평균의 장기 1.5σ 이동/;
  for (let i = 0; i < 3; i++) {
    await page.locator('.options button').filter({ hasText: correctAnswers }).click();
    if (i < 2) await page.getByRole('button', { name: '다음', exact: true }).click();
  }
  await page.getByRole('button', { name: '제출하고 해설 보기' }).click();
  await page.getByRole('button', { name: '결과 닫기' }).click();
  await page.getByRole('button', { name: '학습 리포트', exact: true }).click();
  await expect(page.getByRole('heading', { name: /시험 대비 점검.*1 \/ 25/ })).toBeVisible();
});
