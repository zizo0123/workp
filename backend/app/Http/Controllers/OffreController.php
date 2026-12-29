<?php
namespace App\Http\Controllers;
use App\Models\{Offre, Candidature};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class OffreController extends Controller {
    public function index() {
        return Offre::with('entreprise:id,name')->latest()->get();
    }
    public function store(Request $r) {
        abort_unless($r->user()->role === 'entreprise', 403, 'Réservé aux entreprises.');
        $data = $r->validate([
            'titre' => 'required|max:150',
            'type' => 'required|in:stage,emploi',
            'ville' => 'required|max:80',
            'description' => 'required|max:3000',
        ]);
        return Offre::create($data + ['user_id' => $r->user()->id]);
    }
    public function destroy(Request $r, Offre $offre) {
        abort_unless($offre->user_id === $r->user()->id, 403);
        Storage::delete(Candidature::where('offre_id', $offre->id)->pluck('cv')->all());
        $offre->delete();
        return response()->noContent();
    }
}
