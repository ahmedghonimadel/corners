<?php

declare(strict_types=1);

return [
    'currency' => 'AED',
    'free_shipping_threshold' => (int) env('SHOP_FREE_SHIPPING_THRESHOLD', 50000),
    'shipping_fee' => (int) env('SHOP_SHIPPING_FEE', 3000),
    'order_number_prefix' => env('SHOP_ORDER_NUMBER_PREFIX', 'SH-'),
    'order_number_start' => (int) env('SHOP_ORDER_NUMBER_START', 100001),
    'abandoned_cart_minutes' => (int) env('SHOP_ABANDONED_CART_MINUTES', 60),
];
