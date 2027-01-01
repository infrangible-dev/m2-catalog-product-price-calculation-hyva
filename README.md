# Infrangible Catalog Product Price Calculation Hyvä

Shows the personal prices of
[Catalog Product Price Calculation](https://www.infrangible.dev/modules/catalog-product-price-calculation) in stores with
a Hyvä theme. That module is the base of modules like
[Catalog Product Customer Price](https://www.infrangible.dev/modules/catalog-product-customer-price), which work in Hyvä
together with this one.

## Features

- **Product page**: the calculated price with its tier prices, also for the variants of configurable products and for the
  price range of bundles.
- **Product lists of categories**: the calculated price, also after selecting a variant with the swatches.
- **Avoid Price Jump**: the setting of the base module hides the prices until the ones of the visitor are loaded.

## How it works

The pages contain the prices of all calculations and stay in the full page cache. Hyvä loads the calculations that are
active for the visitor with its private content, and the script shows their prices. Hyvä keeps the private content in the
browser until the customer logs in or out, changes the cart or its lifetime ends, so a price that was just added in the
admin can appear later for customers who are already logged in. The cart always uses the current price.

The module replaces no template of Hyvä and works with the CSP version of the theme, too.

## Configuration

Stores > Configuration > Infrangible Solutions > Catalog Product Price Calculation, see the base module.

## Requirements

- Magento Open Source or Adobe Commerce 2.4.6 or newer
- PHP 8.1 or newer
- Hyvä Theme 1.3.11 or newer
- `infrangible/m2-catalog-product-price-calculation` 4.0

## Installation

```bash
composer require infrangible/m2-catalog-product-price-calculation-hyva
bin/magento module:enable Infrangible_CatalogProductPriceCalculationHyva
bin/magento setup:upgrade
```

In production mode, also run `bin/magento setup:di:compile` and `bin/magento setup:static-content:deploy`.

Generate the styles of the Hyvä theme again afterwards (`bin/magento hyva:config:generate`, then `npm run build` in the
folder `web/tailwind` of the theme).

## License

Infrangible Catalog Product Price Calculation Hyvä is licensed under the MIT License - see the LICENSE file for details.
