<?php

declare(strict_types=1);

/**
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */

namespace Infrangible\CatalogProductPriceCalculationHyva\Block;

use FeWeDev\Base\Variables;
use Hyva\Theme\ViewModel\CurrentProduct;
use Infrangible\CatalogProductPriceCalculation\Block\Product\Renderer\Listing\AbstractRenderer;
use Infrangible\CatalogProductPriceCalculation\Block\Product\Renderer\Listing\Bundle;
use Infrangible\CatalogProductPriceCalculation\Block\Product\Renderer\Listing\Simple;
use Magento\Framework\Exception\LocalizedException;
use Magento\Framework\View\Element\Template;
use Magento\Framework\View\Element\Template\Context;

/**
 * Gives the script the calculated prices of the product page.
 */
class ProductPrices extends Template
{
    /** The prices of configurable products are in the configuration of their options, grouped products have none. */
    private const TYPES_WITHOUT_PRICES = ['configurable', 'grouped'];

    /**
     * @param Context $context
     * @param CurrentProduct $currentProduct
     * @param Variables $variables
     * @param array $data
     *
     * @phpstan-param array<string, mixed> $data
     */
    public function __construct(
        Context $context,
        protected CurrentProduct $currentProduct,
        protected Variables $variables,
        array $data = []
    ) {
        parent::__construct($context, $data);
    }

    /**
     * Returns the ID of the product.
     *
     * @return int
     */
    public function getProductId(): int
    {
        return $this->variables->intValue($this->currentProduct->get()->getId());
    }

    /**
     * Returns the prices of the product by calculation as JSON, or nothing if the page needs none.
     *
     * @return string
     */
    public function getPricesJson(): string
    {
        if (! $this->currentProduct->exists()) {
            return '';
        }

        $product = $this->currentProduct->get();

        if (in_array($product->getTypeId(), self::TYPES_WITHOUT_PRICES, true)) {
            return '';
        }

        try {
            /** @var AbstractRenderer $renderer */
            $renderer = $this->getLayout()->createBlock(
                $product->getTypeId() === 'bundle' ? Bundle::class : Simple::class,
                '',
                ['data' => ['product' => $product]]
            );
        } catch (LocalizedException $exception) {
            $this->_logger->error($exception);

            return '';
        }

        return $renderer->getPriceConfigJson();
    }
}
