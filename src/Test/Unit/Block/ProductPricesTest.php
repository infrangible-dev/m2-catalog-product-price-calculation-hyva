<?php

declare(strict_types=1);

/**
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */

namespace Infrangible\CatalogProductPriceCalculationHyva\Test\Unit\Block;

use FeWeDev\Base\Variables;
use Hyva\Theme\ViewModel\CurrentProduct;
use Infrangible\CatalogProductPriceCalculation\Block\Product\Renderer\Listing\Bundle;
use Infrangible\CatalogProductPriceCalculation\Block\Product\Renderer\Listing\Simple;
use Infrangible\CatalogProductPriceCalculationHyva\Block\ProductPrices;
use Magento\Catalog\Model\Product;
use Magento\Framework\View\Element\Template\Context;
use Magento\Framework\View\LayoutInterface;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Tests the calculated prices of the product page.
 */
class ProductPricesTest extends TestCase
{
    /**
     * Returns the type of the product, null without a product, with the expected prices.
     *
     * @return array
     * @phpstan-return array<string, array{string|null, string}>
     */
    public static function getCases(): array
    {
        return [
            'simple'       => ['simple', 'SIMPLE'],
            'virtual'      => ['virtual', 'SIMPLE'],
            'bundle'       => ['bundle', 'BUNDLE'],
            'configurable' => ['configurable', ''],
            'grouped'      => ['grouped', ''],
            'no product'   => [null, '']
        ];
    }

    /**
     * The prices come from the renderer of the type of the product.
     *
     * @param string|null $typeId
     * @param string $expected
     *
     * @return void
     *
     * @dataProvider getCases
     */
    #[DataProvider('getCases')]
    public function testReturnsPrices(?string $typeId, string $expected): void
    {
        $product = $this->createStub(Product::class);
        $product->method('getTypeId')->willReturn($typeId);

        $currentProduct = $this->createStub(CurrentProduct::class);
        $currentProduct->method('exists')->willReturn($typeId !== null);
        $currentProduct->method('get')->willReturn($product);

        $simple = $this->createStub(Simple::class);
        $simple->method('getPriceConfigJson')->willReturn('SIMPLE');

        $bundle = $this->createStub(Bundle::class);
        $bundle->method('getPriceConfigJson')->willReturn('BUNDLE');

        $layout = $this->createStub(LayoutInterface::class);
        $layout->method('createBlock')->willReturnCallback(
            static fn (string $class): Simple|Bundle => $class === Bundle::class ? $bundle : $simple
        );

        $context = $this->createStub(Context::class);
        $context->method('getLayout')->willReturn($layout);

        $this->assertSame(
            $expected,
            (new ProductPrices($context, $currentProduct, $this->createStub(Variables::class)))->getPricesJson()
        );
    }
}
