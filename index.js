/* The calculations behind https://ledger-lantern.github.io/uae-finance-tools/ for use in other code.
   Amounts you pass in are text such as '1250.50' (vat.splitVat takes fils). Results are whole fils: 100 fils = AED 1. */
module.exports = {
  money: require('./money'),
  vat: require('./vat'),
  gratuity: require('./gratuity'),
  corporateTax: require('./corporate-tax'),
  reconcile: require('./reconcile'),
  ageing: require('./ageing'),
  prepayment: require('./prepayment'),
  words: require('./words')
};
