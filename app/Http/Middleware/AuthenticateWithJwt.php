<?php

namespace App\Http\Middleware;

use App\Models\User;
use App\Services\JwtTokenService;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateWithJwt
{
    public function __construct(private JwtTokenService $tokens) {}

    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();

        if (! is_string($token) || $token === '') {
            return new JsonResponse(['message' => 'Unauthenticated.'], 401);
        }

        $jwtToken = $this->tokens->authenticate($token);
        $user = $jwtToken?->user;

        if (! $user instanceof User) {
            return new JsonResponse(['message' => 'Unauthenticated.'], 401);
        }

        $request->setUserResolver(fn (): User => $user);
        $request->attributes->set('jwt_token', $jwtToken);

        return $next($request);
    }
}
