<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\JwtToken;
use App\Models\User;
use App\Services\JwtTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(RegisterRequest $request, JwtTokenService $tokens): JsonResponse
    {
        $user = User::create($request->safe()->only(['name', 'email', 'password']));
        $user->refresh();
        $token = $tokens->issue($user);

        return response()->json([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_in' => (int) config('jwt.ttl') * 60,
            'user' => (new UserResource($user))->resolve(),
        ], 201);
    }

    public function login(LoginRequest $request, JwtTokenService $tokens): JsonResponse
    {
        $credentials = $request->validated();
        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json(['message' => 'Invalid credentials.'], 401);
        }

        return response()->json([
            'access_token' => $tokens->issue($user),
            'token_type' => 'Bearer',
            'expires_in' => (int) config('jwt.ttl') * 60,
            'user' => (new UserResource($user))->resolve(),
        ]);
    }

    public function logout(Request $request, JwtTokenService $tokens): JsonResponse
    {
        $jwtToken = $request->attributes->get('jwt_token');

        if (! $jwtToken instanceof JwtToken) {
            abort(401);
        }

        $tokens->revoke($jwtToken);

        return response()->json(['message' => 'Logged out successfully.']);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }
}
