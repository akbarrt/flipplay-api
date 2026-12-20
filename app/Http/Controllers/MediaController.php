<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class MediaController extends Controller
{
    // GET /api/media?search=&type=&genre=&page=
    public function index(Request $request): AnonymousResourceCollection
    {
        $media = Media::withCount('users')
            ->search($request->query('search'))
            ->when($request->filled('type'), fn ($q) => $q->where('type', $request->query('type')))
            ->when($request->filled('genre'), fn ($q) => $q->where('genre', $request->query('genre')))
            ->latest()
            ->paginate(10);

        return MediaResource::collection($media);
    }

    // GET /api/media/{media}  (Route Model Binding -> otomatis 404 jika tidak ada)
    public function show(Media $media): MediaResource
    {
        $media->load('users')->loadCount('users');

        return new MediaResource($media);
    }

    // POST /api/creator/studio/media  -> 201 Created
    public function store(StoreMediaRequest $request): JsonResponse
    {
        $data = $request->safe()->except(['image']);
        $image = $request->file('image');

        if ($image instanceof UploadedFile) {
            $data['image_path'] = $this->storeImage($image);
        }

        $media = Media::create($data);

        return (new MediaResource($media))->response()->setStatusCode(201);
    }

    // PATCH /api/creator/studio/media/{media}
    public function update(StoreMediaRequest $request, Media $media): MediaResource
    {
        $data = $request->safe()->except(['image']);
        $previousImagePath = $media->image_path;
        $image = $request->file('image');

        if ($image instanceof UploadedFile) {
            $data['image_path'] = $this->storeImage($image);
        }

        $media->update($data);

        if ($previousImagePath !== null && isset($data['image_path'])) {
            $this->deleteImage($previousImagePath);
        }

        return new MediaResource($media);
    }

    // DELETE /api/creator/studio/media/{media}
    public function destroy(Media $media): JsonResponse
    {
        $imagePath = $media->image_path;
        $media->delete();

        if ($imagePath !== null) {
            $this->deleteImage($imagePath);
        }

        return response()->json(['message' => 'Media berhasil dihapus']);
    }

    private function storeImage(UploadedFile $image): string
    {
        $path = $image->storePublicly('media', 'public');

        if (! is_string($path)) {
            throw new RuntimeException('Unable to store the uploaded media image.');
        }

        return $path;
    }

    private function deleteImage(string $path): void
    {
        $disk = Storage::disk('public');

        if ($disk->exists($path) && ! $disk->delete($path)) {
            throw new RuntimeException('Unable to delete the stored media image.');
        }
    }
}
