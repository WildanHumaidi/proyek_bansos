<?php

use App\Providers\AppServiceProvider;
use App\Providers\ProductionSafetyProvider;

return [
    AppServiceProvider::class,
    ProductionSafetyProvider::class,
];
