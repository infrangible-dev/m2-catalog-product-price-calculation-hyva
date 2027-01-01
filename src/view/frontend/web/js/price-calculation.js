/**
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */
/**
 * Shows the calculated prices of the visitor on the product page and in product lists.
 *
 * The page contains the prices of all calculations of its products, because it can come from the full page cache. The
 * private content of the visitor contains the calculations that are active.
 */
(function () {
    'use strict';

    /**
     * A price of a product.
     *
     * @typedef {Object} Price
     * @property {Number} amount
     */

    /**
     * The prices of a product, by the types of Magento.
     *
     * @typedef {Object<String, Price>} Prices
     */

    /**
     * The prices of a product by calculation. The calculation "default" stands for the prices of Magento.
     *
     * @typedef {Object} ProductPrices
     * @property {Object<String, Prices>} calculatedPrices
     * @property {Object<String, Array<Object>>} calculatedTierPrices
     */

    /**
     * The configuration of the options of a configurable product.
     *
     * @typedef {Object} OptionConfig
     * @property {Prices} prices
     * @property {Object<String, Prices>} optionPrices
     * @property {Object<String, Prices>|undefined} calculatedPrices
     * @property {Object<String, Object<String, Prices>>|undefined} calculatedOptionPrices
     */

    /**
     * The component of Hyvä for the options of a configurable product.
     *
     * @typedef {Object} OptionsComponent
     * @property {OptionConfig} optionConfig
     * @property {Function} findSimpleIndex
     * @property {Function} updatePrices
     */

    const defaultCode = 'default',
        sectionName = 'catalog-product-price-calculation',
        priorities = JSON.parse(document.currentScript.dataset.priceCalculations),
        optionConfigs = [],
        normalBundlePrices = new WeakMap();

    let activeCodes = [defaultCode],
        lastBundlePrices = null;

    /**
     * Returns the active calculation with the highest priority that has prices.
     *
     * @param {Object|undefined} prices the prices by calculation
     * @returns {String}
     */
    function getCode(prices) {
        return activeCodes.find((code) => prices && prices[code] !== undefined) || defaultCode;
    }

    /**
     * Returns the prices of a calculation. Prices that it does not change stay the ones of Magento.
     *
     * @param {Object<String, Prices>} prices
     * @returns {Prices}
     */
    function selectPrices(prices) {
        return Object.assign({}, prices[defaultCode], prices[getCode(prices)]);
    }

    /**
     * Uses the active calculation in the configuration of a configurable product.
     *
     * @param {OptionConfig} optionConfig
     */
    function updateOptionConfig(optionConfig) {
        const calculatedPrices = optionConfig.calculatedPrices,
            optionPrices = optionConfig.calculatedOptionPrices;

        if (calculatedPrices) {
            optionConfig.prices = selectPrices(calculatedPrices);
        }

        if (optionPrices) {
            const defaultPrices = optionPrices[defaultCode];

            optionConfig.optionPrices = {};
            Object.keys(defaultPrices).forEach(function (productId) {
                // a calculation can belong to a single variant
                const code = activeCodes.find((activeCode) => optionPrices[activeCode] &&
                        optionPrices[activeCode][productId]) || defaultCode;

                optionConfig.optionPrices[productId] =
                    Object.assign({}, defaultPrices[productId], optionPrices[code][productId]);
            });
        }
    }

    /**
     * Shows the prices of configurable products. Hyvä starts some of its components when they become visible, they find
     * the prices in their configuration then.
     */
    function updateConfigurableProducts() {
        optionConfigs.forEach(updateOptionConfig);

        document.querySelectorAll('[x-data]').forEach(function (element) {
            // eslint-disable-next-line infrangible/known-window-properties -- Hyvä writes it into its pages
            const component = /** @type {OptionsComponent} */ window.Alpine.$data(element);

            if (component.optionConfig && component.optionConfig.calculatedPrices &&
                typeof component.findSimpleIndex === 'function') {
                component.findSimpleIndex();
                component.updatePrices();
            }
        });
    }

    /**
     * Shows prices in the price boxes of Magento, which Hyvä uses in product lists and for the price range of bundles.
     *
     * @param {Element} element
     * @param {Prices} prices
     */
    function updatePriceBoxes(element, prices) {
        element.querySelectorAll('[data-price-type]').forEach(function (wrapper) {
            const price = prices[wrapper.dataset.priceType],
                text = wrapper.querySelector('.price');

            if (price && text) {
                // eslint-disable-next-line infrangible/known-window-properties -- Hyvä writes it into its pages
                text.textContent = window.hyva.formatPrice(price.amount);
            }
        });
    }

    /**
     * Shows the prices of a product without variants.
     *
     * @param {HTMLElement} element the element with the prices
     */
    function updateProduct(element) {
        const productId = element.dataset.priceCalculationProduct,
            config = /** @type {ProductPrices} */ JSON.parse(element.dataset.priceCalculationPrices),
            code = getCode(config.calculatedPrices),
            listItem = element.closest('.product-item'),
            prices = selectPrices(config.calculatedPrices);

        // nothing to do as long as the page shows the prices that it was loaded with
        if (code === (element.dataset.priceCalculationCode || defaultCode)) {
            return;
        }

        element.dataset.priceCalculationCode = code;

        document.querySelectorAll('[data-role="priceBox"][data-product-id="' + productId + '"]').forEach(
            function (priceBox) {
                if (!listItem || listItem.contains(priceBox)) {
                    updatePriceBoxes(priceBox, prices);
                }
            }
        );

        if (!listItem) {
            window.dispatchEvent(new CustomEvent('update-prices-' + productId, {
                detail: Object.assign({}, prices, {
                    tierPrices: config.calculatedTierPrices[code] || [],
                    isMinimalPrice: false
                })
            }));
        }
    }

    /**
     * Returns the calculated price of a bundle product for the normal price of the selected products.
     *
     * The price range shows how the calculation changes the price: a discount reduces both ends in proportion, a fixed
     * price makes them equal.
     *
     * @param {Number} price
     * @param {Prices} normal
     * @param {Prices} calculated
     * @param {String} minCode
     * @param {String} maxCode
     * @returns {Number}
     */
    function getBundlePrice(price, normal, calculated, minCode, maxCode) {
        const normalMin = normal[minCode].amount,
            normalMax = normal[maxCode].amount,
            calculatedMin = calculated[minCode].amount;

        if (normalMax > normalMin) {
            return calculatedMin +
                (price - normalMin) * (calculated[maxCode].amount - calculatedMin) / (normalMax - normalMin);
        }

        return normalMin > 0 ? price * calculatedMin / normalMin : calculatedMin;
    }

    /**
     * Replaces the normal prices of the selected products of a bundle product with the calculated ones.
     *
     * @param {HTMLElement} element the element with the prices of the bundle product
     * @param {Object} detail the prices of the selected products
     */
    function calculateBundlePrices(element, detail) {
        const config = /** @type {ProductPrices} */ JSON.parse(element.dataset.priceCalculationPrices),
            prices = config.calculatedPrices,
            calculated = selectPrices(prices),
            productId = element.dataset.priceCalculationProduct,
            priceElement = document.querySelector('[x-data^="initPrice' + productId + '"]'),
            // eslint-disable-next-line infrangible/known-window-properties -- Hyvä writes it into its pages
            component = priceElement ? window.Alpine.$data(priceElement) : {};

        // Hyvä can send the same object again
        if (!normalBundlePrices.has(detail)) {
            normalBundlePrices.set(detail, Object.assign({}, detail));
        }

        [
            ['finalPrice', 'minPrice', 'maxPrice', component.initialFinalPrice],
            ['basePrice', 'baseMinPrice', 'baseMaxPrice', component.initialBasePrice]
        ].forEach(function ([code, minCode, maxCode, initialPrice]) {
            const normalPrice = normalBundlePrices.get(detail)[code],
                // the component adds the base price of bundle products with fixed price
                fixedPrice = initialPrice || 0;

            if (normalPrice !== undefined) {
                detail[code] = getBundlePrice(
                    normalPrice + fixedPrice,
                    prices[defaultCode],
                    calculated,
                    minCode,
                    maxCode
                ) - fixedPrice;
            }
        });
    }

    /**
     * Calculates the price of the selected products of a bundle product before the price component of Hyvä shows it.
     *
     * @param {CustomEvent} event
     */
    function updateBundlePrices(event) {
        const element = /** @type {HTMLElement} */ Array.from(
            document.querySelectorAll('[data-price-calculation-prices]')
        ).find((candidate) => !candidate.closest('.product-item'));

        lastBundlePrices = event.detail;

        if (element && lastBundlePrices) {
            calculateBundlePrices(element, lastBundlePrices);
        }
    }

    /**
     * Shows the prices of the active calculations.
     *
     * @param {Array<String>} codes
     */
    function activate(codes) {
        const newCodes = codes
            .filter((code) => Object.prototype.hasOwnProperty.call(priorities, code))
            .sort((code1, code2) => priorities[code2] - priorities[code1])
            .concat(defaultCode);

        // the private content is loaded again after each change of the cart
        if (newCodes.join() !== activeCodes.join()) {
            activeCodes = newCodes;
            updateConfigurableProducts();
            document.querySelectorAll('[data-price-calculation-prices]').forEach(updateProduct);

            if (lastBundlePrices) {
                window.dispatchEvent(new CustomEvent('update-bundle-option-prices', { detail: lastBundlePrices }));
            }
        }

        document.body.classList.add('price-calculation-loaded');
    }

    // all scripts of the page are loaded when Alpine.js starts, and no component exists yet
    window.addEventListener('alpine:init', function () {
        const createOptions = window.initConfigurableOptions;

        if (typeof createOptions !== 'function') {
            return;
        }

        window.initConfigurableOptions = function (productId, optionConfig, ...args) {
            updateOptionConfig(optionConfig);
            optionConfigs.push(optionConfig);

            return createOptions.call(this, productId, optionConfig, ...args);
        };
    }, { once: true });

    window.addEventListener('update-bundle-option-prices', updateBundlePrices);

    window.addEventListener('private-content-loaded', function (event) {
        const section = event.detail.data[sectionName];

        activate(section && section.activeCalculationCodes || []);
    });
}());
