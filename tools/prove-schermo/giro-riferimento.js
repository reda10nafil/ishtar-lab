async (page) => {
  const DIR = 'C:/Users/reda_/Desktop/redx/outputs/riferimento-accertamenti/riferimento/';
  const LARG = [[1280, 800], [1440, 900], [1920, 1080], [820, 1180], [390, 844]];
  const PAGINE = [['dashboard', '#/dashboard'], ['ordini', '#/orders/all'], ['ordini-packing', '#/orders/packing'], ['resi', '#/orders/returns'],
    ['clienti-people', '#/customers/people'], ['clienti-segments', '#/customers/segments'], ['clienti-reviews', '#/customers/reviews'],
    ['finances', '#/finances/overview'], ['invoices', '#/invoices']];
  const out = {};
  for (const [w, h] of LARG) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('about:blank');
    await page.goto('https://demo.codeandchill.store/cirrel/#/dashboard');
    await page.waitForTimeout(3000);
    for (const [nome, hash] of PAGINE) {
      if (w !== 1440 && !['ordini', 'ordini-packing', 'clienti-people', 'finances', 'invoices', 'dashboard'].includes(nome)) continue;
      await page.evaluate(x => { location.hash = x; scrollTo(0, 0); }, hash);
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${DIR}${nome}-${w}.png`, fullPage: false });
      out[nome + '-' + w] = await page.evaluate(() => ({ h: document.scrollingElement.scrollHeight, x: document.scrollingElement.scrollWidth > innerWidth + 1 }));
    }
  }
  return out;
}
