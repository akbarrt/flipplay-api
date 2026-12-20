<?php

namespace Tests\Feature;

use App\Models\JwtToken;
use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AuthAndCreatorStudioTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['jwt.secret' => 'test-secret-with-more-than-32-characters']);
    }

    public function test_registration_login_me_and_logout_use_revocable_bearer_tokens(): void
    {
        $registration = $this->postJson('/api/register', [
            'name' => 'New Member',
            'email' => 'member@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => User::ROLE_CREATOR,
        ]);
        $registration->assertCreated()
            ->assertJsonPath('user.role', User::ROLE_USER)
            ->assertJsonPath('token_type', 'Bearer');

        $this->assertDatabaseHas('users', [
            'email' => 'member@example.test',
            'role' => User::ROLE_USER,
        ]);

        $login = $this->postJson('/api/login', [
            'email' => 'member@example.test',
            'password' => 'password123',
        ]);
        $login->assertOk();

        $token = $login->json('access_token');
        $this->assertIsString($token);

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'member@example.test');

        $this->withToken($token)
            ->postJson('/api/logout')
            ->assertOk();

        $userId = User::query()->where('email', 'member@example.test')->value('id');
        $this->assertSame(1, JwtToken::query()
            ->where('user_id', $userId)
            ->whereNotNull('revoked_at')
            ->count());

        $this->withToken($token)
            ->getJson('/api/me')
            ->assertUnauthorized();
    }

    public function test_login_rejects_invalid_password(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'incorrect-password',
        ])->assertUnauthorized();
    }

    public function test_api_cors_allows_configured_cross_origin_requests(): void
    {
        $this->options('/api/login', [], [
            'Origin' => 'https://client.example',
            'Access-Control-Request-Method' => 'POST',
            'Access-Control-Request-Headers' => 'content-type, authorization',
        ])->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', '*');
    }

    public function test_creator_studio_requires_authentication_and_creator_role(): void
    {
        $this->getJson('/api/creator/studio/media')->assertUnauthorized();

        $token = $this->tokenFor(User::ROLE_USER);

        $this->withToken($token)
            ->getJson('/api/creator/studio/media')
            ->assertForbidden();
    }

    public function test_users_cannot_change_another_users_collection(): void
    {
        $token = $this->tokenFor(User::ROLE_USER);
        $otherUser = User::factory()->create();
        $media = Media::factory()->create();

        $this->withToken($token)
            ->postJson('/api/users/'.$otherUser->id.'/collection', ['media_id' => $media->id])
            ->assertForbidden();

        $this->assertDatabaseMissing('media_user', [
            'user_id' => $otherUser->id,
            'media_id' => $media->id,
        ]);
    }

    public function test_creator_can_manage_media_and_public_images(): void
    {
        Storage::fake('public');
        $token = $this->tokenFor(User::ROLE_CREATOR);

        $create = $this->withToken($token)->postJson('/api/creator/studio/media', [
            'title' => 'Demo Film',
            'type' => 'film',
            'genre' => 'Drama',
            'image' => UploadedFile::fake()->image('cover.png'),
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.title', 'Demo Film');

        $media = Media::query()->where('title', 'Demo Film')->firstOrFail();
        $oldImagePath = $media->image_path;
        $this->assertIsString($oldImagePath);
        $this->assertModelExists($media);
        Storage::disk('public')->assertExists($oldImagePath);

        $this->withToken($token)
            ->getJson('/api/creator/studio/media/'.$media->id)
            ->assertOk()
            ->assertJsonPath('data.image_url', Storage::disk('public')->url($oldImagePath));

        $this->withToken($token)
            ->patchJson('/api/creator/studio/media/'.$media->id, ['title' => 'Updated Film'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated Film');

        $this->withToken($token)
            ->putJson('/api/creator/studio/media/'.$media->id, [
                'title' => 'Replaced Film',
                'type' => 'film',
                'genre' => 'Drama',
                'image' => UploadedFile::fake()->image('new-cover.png'),
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Replaced Film');

        $media->refresh();
        $this->assertNotSame($oldImagePath, $media->image_path);
        Storage::disk('public')->assertMissing($oldImagePath);
        Storage::disk('public')->assertExists($media->image_path);

        $this->withToken($token)
            ->getJson('/api/creator/studio/media')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Replaced Film');

        $this->withToken($token)
            ->deleteJson('/api/creator/studio/media/'.$media->id)
            ->assertOk();

        $this->assertDatabaseMissing('media', ['id' => $media->id]);
        Storage::disk('public')->assertMissing($media->image_path);
    }

    public function test_creator_studio_rejects_non_image_uploads(): void
    {
        $token = $this->tokenFor(User::ROLE_CREATOR);

        $this->withToken($token)
            ->postJson('/api/creator/studio/media', [
                'title' => 'Invalid Upload',
                'type' => 'film',
                'genre' => 'Drama',
                'image' => UploadedFile::fake()->create('document.txt', 1, 'text/plain'),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('image');

        $this->assertDatabaseMissing('media', ['title' => 'Invalid Upload']);
    }

    public function test_creator_studio_rejects_images_over_two_megabytes(): void
    {
        $token = $this->tokenFor(User::ROLE_CREATOR);

        $this->withToken($token)
            ->postJson('/api/creator/studio/media', [
                'title' => 'Oversized Upload',
                'type' => 'film',
                'genre' => 'Drama',
                'image' => UploadedFile::fake()->image('large.png')->size(2049),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('image');

        $this->assertDatabaseMissing('media', ['title' => 'Oversized Upload']);
    }

    private function tokenFor(string $role): string
    {
        $user = User::factory()->create();
        $user->forceFill(['role' => $role])->save();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);
        $response->assertOk();

        $token = $response->json('access_token');
        $this->assertIsString($token);

        return $token;
    }
}
