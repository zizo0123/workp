<?php
namespace App\Http\Controllers;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller {
    public function updatePassword(Request $r) {
        $data = $r->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed',
        ]);
        abort_if(! Hash::check($data['current_password'], $r->user()->password), 422, 'Le mot de passe actuel est incorrect.');
        $r->user()->update(['password' => $data['password']]);
        return response()->noContent();
    }

    public function register(Request $r) {
        $data = $r->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|unique:users',
            'password' => 'required|min:8',
            'role' => 'required|in:etudiant,entreprise',
        ]);
        $user = User::create($data);
        $user->settings()->create();
        if ($user->role === 'entreprise') $user->companyProfile()->create(['company_name' => $user->name]);
        else $user->studentProfile()->create();
        return $this->session($user);
    }
    public function login(Request $r) {
        $r->validate(['email' => 'required|email', 'password' => 'required']);
        $user = User::where('email', $r->email)->first();
        abort_unless($user && Hash::check($r->password, $user->password), 422, 'Email ou mot de passe incorrect.');
        abort_unless($user->status === 'active', 403, 'Ce compte est suspendu. Contactez l’administration.');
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
