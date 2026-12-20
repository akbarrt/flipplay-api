<?php

use App\Http\Controllers\MediaPageController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/demo/cors', [MediaPageController::class, 'index'])->name('cors-demo');
