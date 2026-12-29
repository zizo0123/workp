<?php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class AssistantController extends Controller
{
    public function respond(Request $request)
    {
        $user = $request->user();
        abort_unless(in_array($user->role, ['etudiant', 'entreprise', 'admin']), 403);
        $data = $request->validate([
            'task' => 'required|in:career,cover_letter,interview,offer,summary',
            'prompt' => 'required|string|min:10|max:4000',
        ]);
        $key = config('services.ai.api_key');
        if (!config('services.ai.enabled') || !$key) {
            return response()->json(['message' => 'Assistant IA indisponible : configurez AI_ENABLED=true et AI_API_KEY dans api/.env. Les autres fonctions de WorkUp restent disponibles.'], 503);
        }
        $scope = match ($data['task']) {
            'cover_letter' => 'Aide à rédiger un brouillon de lettre de motivation personnalisable. Ne fabrique pas de faits sur le candidat.',
            'interview' => 'Aide à préparer un entretien avec des questions et conseils concrets.',
            'offer' => 'Aide un recruteur à améliorer une offre et clarifier les compétences attendues.',
            'summary' => 'Résume des informations fournies par le recruteur de manière neutre; ne recommande jamais une décision de recrutement.',
            default => 'Aide un étudiant à clarifier son parcours, ses compétences et ses prochaines étapes.',
        };
        try {
            $response = Http::withToken($key)->acceptJson()->timeout(35)->post(config('services.ai.url'), [
                'model' => config('services.ai.model'),
                'instructions' => 'Tu es un assistant de carrière pour WorkUp. ' . $scope . ' Réponds en français et rappelle que le contenu doit être vérifié par une personne.',
                'input' => $data['prompt'],
                'max_output_tokens' => 700,
            ]);
            if (!$response->successful()) return response()->json(['message' => 'Le fournisseur IA ne répond pas pour le moment. Réessayez plus tard.'], 503);
            $payload = $response->json();
            $text = $payload['output_text'] ?? collect($payload['output'] ?? [])->flatMap(fn ($item) => $item['content'] ?? [])->where('type', 'output_text')->pluck('text')->implode("\n");
            if (!$text) return response()->json(['message' => 'Le fournisseur IA a retourné une réponse vide.'], 503);
            return ['content' => $text, 'generated_by_ai' => true];
        } catch (\Throwable) {
            return response()->json(['message' => 'Connexion au fournisseur IA impossible. Vérifiez AI_API_KEY et votre connexion.'], 503);
        }
    }
}
