<?php

namespace App\Services;

use App\Models\JwtToken;
use App\Models\User;
use DomainException;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Support\Str;
use LogicException;
use UnexpectedValueException;

class JwtTokenService
{
    public function issue(User $user): string
    {
        $issuedAt = now();
        $expiresAt = $issuedAt->copy()->addMinutes($this->ttl());
        $jti = (string) Str::uuid();

        JwtToken::query()->where('expires_at', '<=', $issuedAt)->delete();
        JwtToken::create([
            'jti' => $jti,
            'user_id' => $user->getKey(),
            'expires_at' => $expiresAt,
        ]);

        return JWT::encode([
            'iss' => config('app.url'),
            'iat' => $issuedAt->getTimestamp(),
            'nbf' => $issuedAt->getTimestamp(),
            'exp' => $expiresAt->getTimestamp(),
            'sub' => $user->getAuthIdentifier(),
            'jti' => $jti,
        ], $this->secret(), 'HS256');
    }

    public function authenticate(string $token): ?JwtToken
    {
        try {
            $claims = JWT::decode($token, new Key($this->secret(), 'HS256'));
        } catch (DomainException|UnexpectedValueException) {
            return null;
        }

        $subject = $claims->sub ?? null;
        $jti = $claims->jti ?? null;

        if ((! is_int($subject) && (! is_string($subject) || ! ctype_digit($subject)))
            || ! is_string($jti)
            || $jti === '') {
            return null;
        }

        return JwtToken::query()
            ->with('user')
            ->where('jti', $jti)
            ->where('user_id', (int) $subject)
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->first();
    }

    public function revoke(JwtToken $token): void
    {
        $token->forceFill(['revoked_at' => now()])->save();
    }

    private function secret(): string
    {
        $secret = config('jwt.secret');

        if (! is_string($secret) || strlen($secret) < 32) {
            throw new LogicException('Configure a JWT_SECRET of at least 32 characters.');
        }

        return $secret;
    }

    private function ttl(): int
    {
        $ttl = (int) config('jwt.ttl');

        if ($ttl < 1) {
            throw new LogicException('JWT_TTL must be a positive number of minutes.');
        }

        return $ttl;
    }
}
