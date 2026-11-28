(() => {
  'use strict';

  const rubles = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0
  });

  window.kadukovInvoiceDraft = ({ name, priceRub, sku, variant }) => {
    const product = typeof name === 'string' ? name.trim() : '';
    if (!product || !Number.isSafeInteger(priceRub) || priceRub < 1) return null;

    return [
      'Здравствуйте! Хочу получить счёт на оплату товара.',
      product,
      variant ? 'Вариант — ' + variant : '',
      sku ? 'Артикул — ' + sku : '',
      'Цена товара в каталоге — ' + rubles.format(priceRub),
      'Подтвердите наличие и итоговую сумму с доставкой, если она нужна. Пришлите, пожалуйста, разовую ссылку на оплату.'
    ].filter(Boolean).join('\n');
  };
})();
