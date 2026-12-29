<?php
namespace App\Http\Controllers;
use App\Models\{Offre, Candidature};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class OffreController extends Controller {
    public function index(Request $request) {
        return Offre::where('statut', 'active')->where(fn ($q) => $q->whereNull('date_limite')->orWhereDate('date_limite', '>=', now()->toDateString()))
            ->with('entreprise:id,name,role', 'entreprise.companyProfile', 'category:id,name')
            ->when($request->filled('q'), function ($query) use ($request) {
                $term = trim((string) $request->query('q'));
                $query->where(function ($matches) use ($term) {
                    $matches->where('titre', 'like', '%' . $term . '%')
                        ->orWhere('description', 'like', '%' . $term . '%')
                        ->orWhere('competences', 'like', '%' . $term . '%')
                        ->orWhere('ville', 'like', '%' . $term . '%')
                        ->orWhereHas('entreprise', fn ($company) => $company->where('name', 'like', '%' . $term . '%'))
                        ->orWhereHas('category', fn ($category) => $category->where('name', 'like', '%' . $term . '%'));
                });
            })
            ->when($request->filled('ville'), fn ($query) => $query->where('ville', 'like', '%' . trim((string) $request->query('ville')) . '%'))
            ->when($request->filled('type') && in_array($request->query('type'), ['stage', 'emploi'], true), fn ($query) => $query->where('type', $request->query('type')))
            ->latest()->get();
    }
    public function show(Offre $offre) {
        abort_unless($offre->statut === 'active', 404);
        return $offre->load('entreprise:id,name', 'entreprise.companyProfile', 'category:id,name');
    }
    public function mine(Request $r) {
        abort_unless($r->user()->role === 'entreprise', 403);
        return Offre::where('user_id', $r->user()->id)->with('entreprise:id,name', 'entreprise.companyProfile', 'category:id,name')->latest()->get();
    }
    public function store(Request $r) {
        abort_unless($r->user()->role === 'entreprise', 403, 'Réservé aux entreprises.');
        $data = $r->validate([
            'titre' => 'required|max:150',
            'type' => 'required|in:stage,emploi',
            'ville' => 'required|max:80',
            'description' => 'required|max:5000',
            'category_id' => 'nullable|exists:categories,id',
            'duree' => 'nullable|string|max:100',
            'date_limite' => 'nullable|date|after_or_equal:today',
            'mode_travail' => 'nullable|in:Sur site,Hybride,À distance',
            'competences' => 'nullable|string|max:2000',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);
        if ($r->hasFile('image')) $data['image_path'] = $r->file('image')->store('offers', 'public');
        unset($data['image']);
        return Offre::create($data + ['user_id' => $r->user()->id, 'statut' => 'active']);
    }
    public function update(Request $r, Offre $offre) {
        abort_unless($offre->user_id === $r->user()->id && $r->user()->role === 'entreprise', 403);
        $data = $r->validate([
            'titre' => 'sometimes|required|max:150', 'type' => 'sometimes|required|in:stage,emploi',
            'ville' => 'sometimes|required|max:80', 'description' => 'sometimes|required|max:5000',
            'category_id' => 'nullable|exists:categories,id', 'duree' => 'nullable|string|max:100',
            'date_limite' => 'nullable|date', 'mode_travail' => 'nullable|in:Sur site,Hybride,À distance',
            'competences' => 'nullable|string|max:2000', 'statut' => 'sometimes|in:active,pause,cloturee',
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ]);
        if ($r->hasFile('image')) {
            if ($offre->image_path && !str_starts_with($offre->image_path, 'http')) Storage::disk('public')->delete($offre->image_path);
            $data['image_path'] = $r->file('image')->store('offers', 'public');
        }
        unset($data['image']);
        $offre->update($data);
        return $offre->fresh()->load('entreprise:id,name', 'category:id,name');
    }
    public function destroy(Request $r, Offre $offre) {
        abort_unless($offre->user_id === $r->user()->id && $r->user()->role === 'entreprise', 403);
        Storage::delete(Candidature::where('offre_id', $offre->id)->pluck('cv')->all());
        if ($offre->image_path && !str_starts_with($offre->image_path, 'http')) Storage::disk('public')->delete($offre->image_path);
        $offre->delete();
        return response()->noContent();
    }
}
