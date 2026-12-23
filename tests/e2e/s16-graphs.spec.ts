import {expect,test} from '@playwright/test';
import {openBoard,saved,exported} from './helpers.ts';
test('Vẽ, lưu và sửa nhiều hàm trên một hệ trục',async ({page})=>{
const button=(name:string)=>page.getByRole('button',{name,exact:true});
const field=(name:string)=>page.getByLabel(name,{exact:true});
await openBoard(page);
await button('Công cụ toán').click();await button('Đồ thị hàm số').click();
await field('Biểu thức hàm số').fill('ax^2 + c');await button('Thêm hàm số').click();
await field('Biểu thức hàm số 2').fill('bad(x)');await expect(button('Chèn đồ thị')).toBeDisabled();
await field('Biểu thức hàm số 2').fill('a + bx + m + k');
await field('Giá trị a').fill('2,25');await field('Bước k').selectOption('0.5');await field('Hệ số k').press('ArrowRight');
await expect(field('Giá trị k')).toHaveValue('1.5');
const dlg=page.locator('dialog.math-dialog');
await expect(dlg.locator('[data-math-curve]')).toHaveCount(2);
await expect(dlg.locator('[data-math-legend]')).toHaveCount(2);
expect(new Set(await dlg.locator('[data-math-curve]').evaluateAll(paths=>paths.map(path=>path.getAttribute('stroke')))).size).toBe(2);
for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:850});expect(await dlg.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)}
await button('Chèn đồ thị').click();await saved(page);
const shape=Object.values((await exported(page)).document.store).find(x=>x.typeName==='shape'&&x.type==='math-figure');
expect(shape).toMatchObject({props:{figure:{parameterSteps:{a:0.01,k:0.5},parameters:{values:{a:2.25,c:0}},additionalCurves:[{parameters:{values:{a:2.25,b:0,m:0,k:1.5}}}]}}});
await button('Sửa hình toán học').click();await expect(field('Biểu thức hàm số 2')).toHaveValue('a + bx + m + k');await button('Xóa hàm số 1').click();await button('Lưu đồ thị').click();await saved(page);await expect(page.getByTestId('math-figure').locator('[data-math-curve]')).toHaveCount(1);
});
