<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Daftar Media FlipPlay</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-gray-100 p-8">
    <main class="mx-auto max-w-6xl rounded-lg bg-white p-6 shadow-md">
        <h1 class="mb-6 text-2xl font-bold text-gray-800">Daftar Media FlipPlay</h1>

        <div class="overflow-x-auto">
            <table class="min-w-full border border-gray-200 bg-white">
                <thead>
                    <tr class="border-b bg-gray-50 text-left text-sm font-semibold uppercase text-gray-700">
                        <th class="border-r px-4 py-3">ID</th>
                        <th class="border-r px-4 py-3">Gambar</th>
                        <th class="border-r px-4 py-3">Judul</th>
                        <th class="border-r px-4 py-3">Jenis</th>
                        <th class="border-r px-4 py-3">Genre</th>
                        <th class="border-r px-4 py-3">Tahun Rilis</th>
                        <th class="px-4 py-3">Deskripsi</th>
                    </tr>
                </thead>
                <tbody class="text-sm text-gray-600">
                    @forelse ($media as $item)
                        <tr class="border-b hover:bg-gray-50">
                            <td class="border-r px-4 py-3">{{ $item->id }}</td>
                            <td class="border-r px-4 py-3">
                                @if ($item->image_path)
                                    <img
                                        src="{{ \Illuminate\Support\Facades\Storage::disk('public')->url($item->image_path) }}"
                                        alt="Sampul {{ $item->title }}"
                                        class="h-20 w-16 rounded object-cover"
                                    >
                                @else
                                    <span class="italic text-gray-400">Tidak ada gambar</span>
                                @endif
                            </td>
                            <td class="border-r px-4 py-3 font-medium text-gray-900">{{ $item->title }}</td>
                            <td class="border-r px-4 py-3">{{ $item->type }}</td>
                            <td class="border-r px-4 py-3">{{ $item->genre }}</td>
                            <td class="border-r px-4 py-3">{{ $item->release_year ?? '-' }}</td>
                            <td class="px-4 py-3">{{ $item->description ?? '-' }}</td>
                        </tr>
                    @empty
                        <tr>
                            <td colspan="7" class="px-4 py-6 text-center text-gray-500">
                                Belum ada media.
                            </td>
                        </tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        @if ($media->hasPages())
            <div class="mt-6">
                {{ $media->links() }}
            </div>
        @endif
    </main>
</body>
</html>
