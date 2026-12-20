<?php

namespace App\Http\Controllers;

use App\Models\Media;
use Illuminate\Contracts\View\View;

class MediaPageController extends Controller
{
    public function index(): View
    {
        return view('cors-demo', [
            'media' => Media::query()->latest()->paginate(10),
        ]);
    }
}
