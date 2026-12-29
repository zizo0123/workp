<?php
namespace App\Http\Controllers;
use App\Models\{Offre, Candidature};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CandidatureController extends Controller {
    public function index(Request $r) {
        $u = $r->user();
        $q = Candidature::with('offre:id,titre,user_id', 'etudiant:id,name,email')->latest();
        return $u->role === 'etudiant'
            ? $q->where('user_id', $u->id)->get()
            : $q->whereHas('offre', fn ($o) => $o->where('user_id', $u->id))->get();
    }
    public function store(Request $r, Offre $offre) {
        abort_unless($r->user()->role === 'etudiant', 403, 'Réservé aux étudiants.');
        $r->validate(['message' => 'required|max:2000', 'cv' => 'required|file|mimes:pdf|max:2048']);
        abort_if(Candidature::where('offre_id', $offre->id)->where('user_id', $r->user()->id)->exists(),
            422, 'Vous avez déjà postulé à cette offre.');
        return Candidature::create([
            'offre_id' => $offre->id, 'user_id' => $r->user()->id,
            'message' => $r->message, 'cv' => $r->file('cv')->store('cv'),
        ]);
    }
    public function update(Request $r, Candidature $candidature) {
        abort_unless($candidature->offre->user_id === $r->user()->id, 403);
        $candidature->update($r->validate(['statut' => 'required|in:acceptée,refusée']));
        return $candidature;
    }
    public function cv(Request $r, Candidature $candidature) {
        abort_unless(in_array($r->user()->id, [$candidature->user_id, $candidature->offre->user_id]), 403);
        return Storage::download($candidature->cv, 'cv.pdf');
    }
}
