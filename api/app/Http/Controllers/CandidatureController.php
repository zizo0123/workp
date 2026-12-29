<?php
namespace App\Http\Controllers;
use App\Models\{AppNotification, Conversation, Offre, Candidature};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CandidatureController extends Controller {
    public function index(Request $r) {
        $u = $r->user();
        $q = Candidature::with('offre:id,titre,user_id', 'etudiant:id,name,email')->latest();
        abort_unless(in_array($u->role, ['etudiant', 'entreprise']), 403);
        return $u->role === 'etudiant'
            ? $q->where('user_id', $u->id)->get()
            : $q->whereHas('offre', fn ($o) => $o->where('user_id', $u->id))->get();
    }
    public function store(Request $r, Offre $offre) {
        abort_unless($r->user()->role === 'etudiant', 403, 'Réservé aux étudiants.');
        $requestId = $r->input('client_request_id');
        if ($requestId) {
            $existing = Candidature::where('client_request_id', $requestId)->first();
            if ($existing) {
                abort_unless($existing->user_id === $r->user()->id && $existing->offre_id === $offre->id, 409, 'Identifiant de synchronisation déjà utilisé.');
                return $existing;
            }
        }
        abort_unless($offre->statut === 'active' && (!$offre->date_limite || $offre->date_limite->gte(today())), 422, 'Cette offre n’accepte plus de candidatures.');
        $r->validate(['message' => 'required|max:2000', 'cv' => 'required|file|mimes:pdf|max:2048', 'client_request_id' => 'nullable|uuid']);
        abort_if(Candidature::where('offre_id', $offre->id)->where('user_id', $r->user()->id)->exists(),
            422, 'Vous avez déjà postulé à cette offre.');
        $candidature = Candidature::create([
            'offre_id' => $offre->id, 'user_id' => $r->user()->id,
            'message' => $r->message, 'cv' => $r->file('cv')->store('cv'), 'statut' => 'En attente', 'client_request_id' => $requestId,
        ]);
        Conversation::firstOrCreate(['student_id' => $r->user()->id, 'company_id' => $offre->user_id, 'offre_id' => $offre->id]);
        AppNotification::create(['user_id' => $offre->user_id, 'type' => 'application', 'title' => 'Nouvelle candidature', 'body' => $r->user()->name . ' a postulé à « ' . $offre->titre . ' ».', 'data' => ['candidature_id' => $candidature->id]]);
        return $candidature;
    }
    public function update(Request $r, Candidature $candidature) {
        abort_unless($candidature->offre->user_id === $r->user()->id && $r->user()->role === 'entreprise', 403);
        $candidature->update($r->validate(['statut' => 'required|in:En examen,Présélectionnée,Acceptée,Refusée']));
        AppNotification::create(['user_id' => $candidature->user_id, 'type' => 'application_status', 'title' => 'Mise à jour de candidature', 'body' => 'Votre candidature pour « ' . $candidature->offre->titre . ' » est maintenant : ' . $candidature->statut . '.', 'data' => ['candidature_id' => $candidature->id]]);
        return $candidature;
    }
    public function cv(Request $r, Candidature $candidature) {
        abort_unless(in_array($r->user()->id, [$candidature->user_id, $candidature->offre->user_id]), 403);
        return Storage::download($candidature->cv, 'cv.pdf');
    }
}
