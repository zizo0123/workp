<?php
namespace App\Http\Controllers;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller {
    public function register(Request $r) {
        $data = $r->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users',
            'password' => 'required|min:8',
            'role' => 'required|in:etudiant,entreprise',
        ]);
        return $this->session(User::create($data));
    }
    public function login(Request $r) {
        $r->validate(['email' => 'required|email', 'password' => 'required']);
        $user = User::where('email', $r->email)->first();
        abort_unless($user && Hash::check($r->password, $user->password), 422, 'Email ou mot de passe incorrect.');
        return $this->session($user);
    }
    public function logout(Request $r) {
        $r->user()->currentAccessToken()->delete();
        return response()->noContent();
    }
    private function session(User $u) {
        return ['user' => $u, 'token' => $u->createToken('web')->plainTextToken];
    }
}
