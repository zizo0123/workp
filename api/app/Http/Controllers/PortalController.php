<?php
namespace App\Http\Controllers;

use App\Models\{AppNotification, Category, CompanyProfile, Conversation, Message, Offre, Report, StudentProfile, User, UserSetting};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class PortalController extends Controller
{
    public function home()
    {
        return [
            'stats' => [
                'etudiants' => User::where('role', 'etudiant')->where('status', 'active')->count(),
                'entreprises' => User::where('role', 'entreprise')->where('status', 'active')->count(),
                'offres' => Offre::where('statut', 'active')->count(),
                'candidatures' => \App\Models\Candidature::count(),
            ],
            'categories' => Category::where('is_active', true)->orderBy('name')->get(),
            'entreprises' => User::where('role', 'entreprise')->where('status', 'active')->with('companyProfile')->latest()->take(6)->get(['id', 'name']),
        ];
    }

    public function publicCompanies(Request $request)
    {
        $term = trim((string) $request->query('q', ''));
        return User::query()
            ->where('role', 'entreprise')->where('status', 'active')
            ->with('companyProfile')
            ->withCount(['offres' => fn ($query) => $query->where('statut', 'active')])
            ->when($term !== '', fn ($query) => $query->where(function ($search) use ($term) {
                $search->where('name', 'like', '%' . $term . '%')
                    ->orWhereHas('companyProfile', fn ($profile) => $profile->where('sector', 'like', '%' . $term . '%')->orWhere('city', 'like', '%' . $term . '%'));
            }))
            ->orderBy('name')->get(['id', 'name']);
    }

    public function publicCompany(User $entreprise)
    {
        abort_unless($entreprise->role === 'entreprise' && $entreprise->status === 'active', 404);
        return [
            'id' => $entreprise->id,
            'name' => $entreprise->name,
            'company_profile' => $entreprise->companyProfile,
            'offres' => $entreprise->offres()->where('statut', 'active')->with('entreprise:id,name,role', 'entreprise.companyProfile', 'category:id,name')->latest()->get(),
        ];
    }

    public function profile(Request $request)
    {
        $user = $request->user();
        $relation = $user->role === 'entreprise' ? 'companyProfile' : 'studentProfile';
        $profile = $user->{$relation}()->firstOrCreate([], $user->role === 'entreprise'
            ? ['company_name' => $user->name]
            : []);
        return ['user' => $user, 'profile' => $profile, 'has_cv' => $user->role === 'etudiant' && (bool) $user->studentProfile?->cv_path, 'has_logo' => $user->role === 'entreprise' && (bool) $user->companyProfile?->logo_path, 'has_cover' => $user->role === 'entreprise' && (bool) $user->companyProfile?->cover_path];
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();
        if ($user->role === 'admin') {
            $data = $request->validate([
                'name' => 'sometimes|required|string|max:100',
                'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            ]);
            if ($data) $user->update($data);
            return ['user' => $user->fresh(), 'profile' => $user->studentProfile];
        }
        if ($user->role === 'etudiant') {
            $data = $request->validate([
                'name' => 'sometimes|required|string|max:100',
                'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
                'phone' => 'nullable|string|max:40', 'city' => 'nullable|string|max:100',
                'school' => 'nullable|string|max:150', 'degree' => 'nullable|string|max:150',
                'field' => 'nullable|string|max:150', 'level' => 'nullable|string|max:100',
                'bio' => 'nullable|string|max:3000', 'skills' => 'nullable|string|max:2000',
                'linkedin_url' => 'nullable|url|max:255', 'github_url' => 'nullable|url|max:255',
            ]);
            $userChanges = array_intersect_key($data, array_flip(['name', 'email']));
            if ($userChanges) $user->update($userChanges);
            unset($data['name'], $data['email']);
            $profile = $user->studentProfile()->firstOrCreate([]);
        } else {
            abort_unless($user->role === 'entreprise', 403);
            $data = $request->validate([
                'name' => 'sometimes|required|string|max:100',
                'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
                'company_name' => 'sometimes|required|string|max:150', 'sector' => 'nullable|string|max:150',
                'description' => 'nullable|string|max:3000', 'city' => 'nullable|string|max:100',
                'website' => 'nullable|url|max:255', 'phone' => 'nullable|string|max:40',
            ]);
            $userChanges = array_intersect_key($data, array_flip(['name', 'email']));
            if ($userChanges) $user->update($userChanges);
            unset($data['name'], $data['email']);
            $profile = $user->companyProfile()->firstOrCreate([], ['company_name' => $user->name]);
        }
        $profile->update($data);
        return ['user' => $user->fresh(), 'profile' => $profile->fresh()];
    }

    public function uploadCv(Request $request)
    {
        abort_unless($request->user()->role === 'etudiant', 403);
        $request->validate(['cv' => 'required|file|mimes:pdf|max:5120']);
        $profile = $request->user()->studentProfile()->firstOrCreate([]);
        if ($profile->cv_path) Storage::disk('local')->delete($profile->cv_path);
        $profile->update(['cv_path' => $request->file('cv')->store('profiles/cv', 'local')]);
        return ['message' => 'CV enregistré.', 'profile' => $profile->fresh(), 'has_cv' => true];
    }

    public function uploadAvatar(Request $request)
    {
        abort_unless(in_array($request->user()->role, ['etudiant', 'admin'], true), 403);
        $request->validate(['avatar' => 'required|image|mimes:jpg,jpeg,png,webp|max:4096']);
        $profile = $request->user()->studentProfile()->firstOrCreate([]);
        if ($profile->avatar_path) Storage::disk('public')->delete($profile->avatar_path);
        $profile->update(['avatar_path' => $request->file('avatar')->store('profiles/avatars', 'public')]);
        return ['user' => $request->user()->fresh(), 'profile' => $profile->fresh(), 'has_avatar' => true];
    }

    public function downloadCv(Request $request)
    {
        abort_unless($request->user()->role === 'etudiant', 403);
        $profile = $request->user()->studentProfile;
        abort_unless($profile?->cv_path && Storage::disk('local')->exists($profile->cv_path), 404, 'Aucun CV enregistré.');
        return Storage::disk('local')->download($profile->cv_path, 'cv.pdf');
    }

    public function uploadCompanyLogo(Request $request)
    {
        abort_unless($request->user()->role === 'entreprise', 403);
        $request->validate(['logo' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048']);
        $profile = $request->user()->companyProfile()->firstOrCreate([], ['company_name' => $request->user()->name]);
        if ($profile->logo_path && !str_starts_with($profile->logo_path, 'http')) Storage::disk('public')->delete($profile->logo_path);
        $profile->update(['logo_path' => $request->file('logo')->store('companies', 'public')]);
        return ['message' => 'Logo enregistré.', 'profile' => $profile->fresh(), 'has_logo' => true];
    }

    public function uploadCompanyCover(Request $request)
    {
        abort_unless($request->user()->role === 'entreprise', 403);
        $request->validate(['cover' => 'required|image|mimes:jpg,jpeg,png,webp|max:5120']);
        $profile = $request->user()->companyProfile()->firstOrCreate([], ['company_name' => $request->user()->name]);
        if ($profile->cover_path) Storage::disk('public')->delete($profile->cover_path);
        $profile->update(['cover_path' => $request->file('cover')->store('companies/covers', 'public')]);
        return ['message' => 'Photo de couverture enregistrée.', 'profile' => $profile->fresh(), 'has_cover' => true];
    }

    public function settings(Request $request)
    {
        return $request->user()->settings()->firstOrCreate([]);
    }

    public function updateSettings(Request $request)
    {
        $data = $request->validate(['theme' => 'sometimes|in:light,dark,system', 'locale' => 'sometimes|in:fr,en,ar', 'notifications_enabled' => 'sometimes|boolean']);
        return $request->user()->settings()->updateOrCreate([], $data);
    }

    public function notifications(Request $request)
    {
        return AppNotification::where('user_id', $request->user()->id)->latest()->take(50)->get();
    }

    public function readNotification(Request $request, AppNotification $notification)
    {
        abort_unless($notification->user_id === $request->user()->id, 403);
        $notification->update(['read_at' => now()]);
        return $notification;
    }

    public function deleteNotification(Request $request, AppNotification $notification)
    {
        abort_unless($notification->user_id === $request->user()->id, 403);
        $notification->delete();
        return response()->noContent();
    }

    public function clearNotifications(Request $request)
    {
        AppNotification::where('user_id', $request->user()->id)->delete();
        return response()->noContent();
    }

    public function conversations(Request $request)
    {
        $u = $request->user();
        if ($u->role === 'admin') {
            return Conversation::whereNull('admin_cleared_at')->with('etudiant:id,name', 'entreprise:id,name', 'offre:id,titre')
                ->withCount(['messages as non_lus' => fn ($q) => $q->whereNull('read_at')])
                ->withMax('messages', 'created_at')->latest('messages_max_created_at')->get();
        }
        abort_unless(in_array($u->role, ['etudiant', 'entreprise']), 403);
        $key = $u->role === 'etudiant' ? 'student_id' : 'company_id';
        $other = $u->role === 'etudiant' ? 'entreprise' : 'etudiant';
        $clearedColumn = $u->role === 'etudiant' ? 'student_cleared_at' : 'company_cleared_at';
        return Conversation::where($key, $u->id)->whereNull($clearedColumn)->with($other . ':id,name', 'offre:id,titre')
            ->withCount(['messages as non_lus' => fn ($q) => $q->whereNull('read_at')->where('sender_id', '<>', $u->id)])
            ->withMax('messages', 'created_at')->latest('messages_max_created_at')->get();
    }

    public function messages(Request $request, Conversation $conversation)
    {
        $this->authorizeConversation($request, $conversation);
        $conversation->messages()->where('sender_id', '<>', $request->user()->id)->whereNull('read_at')->update(['read_at' => now()]);
        return $conversation->messages()->with('sender:id,name')->oldest()->get();
    }

    public function sendMessage(Request $request, Conversation $conversation)
    {
        abort_unless(in_array($request->user()->role, ['etudiant', 'entreprise']), 403);
        $this->authorizeConversation($request, $conversation);
        $data = $request->validate(['body' => 'required|string|max:3000']);
        $message = $conversation->messages()->create(['sender_id' => $request->user()->id, 'body' => $data['body']]);
        $recipient = $request->user()->id === $conversation->student_id ? $conversation->company_id : $conversation->student_id;
        $recipientColumn = $request->user()->role === 'etudiant' ? 'company_cleared_at' : 'student_cleared_at';
        $conversation->update([$recipientColumn => null, 'admin_cleared_at' => null]);
        AppNotification::create(['user_id' => $recipient, 'type' => 'message', 'title' => 'Nouveau message', 'body' => $request->user()->name . ' vous a envoyé un message.', 'data' => ['conversation_id' => $conversation->id]]);
        return $message->load('sender:id,name');
    }

    public function clearConversations(Request $request)
    {
        $user = $request->user();
        if ($user->role === 'admin') {
            Conversation::query()->update(['admin_cleared_at' => now()]);
            return response()->noContent();
        }
        abort_unless(in_array($user->role, ['etudiant', 'entreprise']), 403);
        $column = $user->role === 'etudiant' ? 'student_cleared_at' : 'company_cleared_at';
        $foreignKey = $user->role === 'etudiant' ? 'student_id' : 'company_id';
        Conversation::where($foreignKey, $user->id)->update([$column => now()]);
        return response()->noContent();
    }

    public function clearConversation(Request $request, Conversation $conversation)
    {
        $this->authorizeConversation($request, $conversation);
        $column = match ($request->user()->role) {
            'admin' => 'admin_cleared_at',
            'etudiant' => 'student_cleared_at',
            default => 'company_cleared_at',
        };
        $conversation->update([$column => now()]);
        return response()->noContent();
    }

    public function updateMessage(Request $request, Conversation $conversation, Message $message)
    {
        $this->authorizeConversation($request, $conversation);
        abort_unless($message->conversation_id === $conversation->id && ($request->user()->role === 'admin' || $message->sender_id === $request->user()->id), 403);
        $data = $request->validate(['body' => 'required|string|max:3000']);
        $message->update(['body' => $data['body']]);
        return $message->load('sender:id,name');
    }

    public function deleteMessage(Request $request, Conversation $conversation, Message $message)
    {
        $this->authorizeConversation($request, $conversation);
        abort_unless($message->conversation_id === $conversation->id && ($request->user()->role === 'admin' || $message->sender_id === $request->user()->id), 403);
        $message->delete();
        return response()->noContent();
    }

    private function authorizeConversation(Request $request, Conversation $conversation): void
    {
        if ($request->user()->role === 'admin') return;
        abort_unless(in_array($request->user()->id, [$conversation->student_id, $conversation->company_id]), 403);
    }

    public function adminDashboard(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403);
        $applications = \App\Models\Candidature::query();
        $start = now()->startOfMonth()->subMonths(11);
        $monthKeys = collect(range(0, 11))->map(fn ($offset) => $start->copy()->addMonths($offset)->format('Y-m'));
        $usersByMonth = User::query()
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, role, COUNT(*) as total")
            ->where('created_at', '>=', $start)
            ->groupByRaw("DATE_FORMAT(created_at, '%Y-%m'), role")
            ->get()->groupBy('month');
        $offersByMonth = Offre::query()
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as total")
            ->where('created_at', '>=', $start)
            ->groupByRaw("DATE_FORMAT(created_at, '%Y-%m')")
            ->get()->keyBy('month');
        $applicationsByMonth = $applications->clone()
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, COUNT(*) as total")
            ->where('created_at', '>=', $start)
            ->groupByRaw("DATE_FORMAT(created_at, '%Y-%m')")
            ->get()->keyBy('month');
        $monthly = $monthKeys->map(function ($key) use ($usersByMonth, $offersByMonth, $applicationsByMonth) {
            $monthUsers = $usersByMonth->get($key, collect());
            return [
                'key' => $key,
                'label' => \Illuminate\Support\Carbon::createFromFormat('Y-m', $key)->locale('fr')->translatedFormat('M y'),
                'candidatures' => (int) ($applicationsByMonth->get($key)->total ?? 0),
                'offres' => (int) ($offersByMonth->get($key)->total ?? 0),
                'candidats' => (int) ($monthUsers->firstWhere('role', 'etudiant')->total ?? 0),
                'recruteurs' => (int) ($monthUsers->firstWhere('role', 'entreprise')->total ?? 0),
            ];
        })->values();
        $categories = Category::query()->withCount('offres')->orderByDesc('offres_count')->get();
        return [
            'stats' => [
                'utilisateurs' => User::count(),
                'etudiants' => User::where('role', 'etudiant')->count(),
                'entreprises' => User::where('role', 'entreprise')->count(),
                'offres' => Offre::count(),
                'offres_actives' => Offre::where('statut', 'active')->count(),
                'candidatures' => $applications->count(),
                'candidatures_en_attente' => \App\Models\Candidature::whereIn('statut', ['En attente', 'Envoyée'])->count(),
                'signalements' => Report::where('status', '<>', 'resolved')->count(),
            ],
            'charts' => [
                'monthly' => $monthly,
                'categories' => $categories->map(fn ($category) => ['name' => $category->name, 'total' => (int) $category->offres_count])->values(),
            ],
            'users' => User::latest()->take(100)->get(['id', 'name', 'email', 'role', 'status', 'created_at']),
            'offres' => Offre::with('entreprise:id,name')->latest()->take(100)->get(),
            'recent_offres' => Offre::with('entreprise:id,name')->latest()->take(5)->get(),
            'recent_candidatures' => \App\Models\Candidature::with('offre:id,titre,user_id', 'etudiant:id,name')->latest()->take(5)->get(),
        ];
    }

    public function adminApplications(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403);
        return \App\Models\Candidature::with('offre:id,titre,user_id', 'offre.entreprise:id,name', 'etudiant:id,name,email')
            ->latest()->get();
    }

    public function adminUpdateOffer(Request $request, Offre $offre)
    {
        abort_unless($request->user()->role === 'admin', 403);
        $data = $request->validate([
            'titre' => 'sometimes|required|string|max:150',
            'type' => 'sometimes|required|in:stage,emploi',
            'ville' => 'sometimes|required|string|max:80',
            'description' => 'sometimes|required|string|max:5000',
            'statut' => 'sometimes|required|in:active,pause,cloturee',
        ]);
        $offre->update($data);
        return $offre->fresh()->load('entreprise:id,name', 'category:id,name');
    }

    public function adminCategories(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403);
        return Category::withCount('offres')->orderBy('name')->get();
    }

    public function saveCategory(Request $request, ?Category $category = null)
    {
        abort_unless($request->user()->role === 'admin', 403);
        $id = $category?->id;
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'slug' => ['required', 'alpha_dash', 'max:120', Rule::unique('categories', 'slug')->ignore($id)],
            'description' => 'nullable|string|max:500',
            'is_active' => 'sometimes|boolean',
        ]);
        $category ? $category->update($data) : $category = Category::create($data);
        \App\Models\ActivityLog::create(['user_id' => $request->user()->id, 'action' => 'category.saved', 'target_type' => 'category', 'target_id' => $category->id]);
        return $category->loadCount('offres');
    }

    public function deleteCategory(Request $request, Category $category)
    {
        abort_unless($request->user()->role === 'admin', 403);
        $category->delete();
        \App\Models\ActivityLog::create(['user_id' => $request->user()->id, 'action' => 'category.deleted', 'target_type' => 'category', 'target_id' => $category->id]);
        return response()->noContent();
    }

    public function createReport(Request $request, Offre $offre)
    {
        abort_unless(in_array($request->user()->role, ['etudiant', 'entreprise']), 403);
        abort_if($offre->user_id === $request->user()->id, 422, 'Vous ne pouvez pas signaler votre propre offre.');
        $data = $request->validate(['reason' => 'required|string|max:100', 'details' => 'nullable|string|max:1500']);
        $report = Report::create($data + ['user_id' => $request->user()->id, 'offre_id' => $offre->id]);
        User::where('role', 'admin')->where('status', 'active')->get()->each(fn ($admin) => AppNotification::create(['user_id' => $admin->id, 'type' => 'report', 'title' => 'Nouveau signalement', 'body' => 'Un utilisateur a signalé l’offre « ' . $offre->titre . ' ».', 'data' => ['report_id' => $report->id]]));
        return $report;
    }

    public function adminReports(Request $request)
    {
        abort_unless($request->user()->role === 'admin', 403);
        return Report::with('reporter:id,name,email', 'offre:id,titre')->latest()->get();
    }

    public function updateReport(Request $request, Report $report)
    {
        abort_unless($request->user()->role === 'admin', 403);
        $data = $request->validate(['status' => 'required|in:open,in_review,resolved', 'admin_note' => 'nullable|string|max:1000']);
        $report->update(['status' => $data['status'], 'handled_by' => $request->user()->id]);
        \App\Models\ActivityLog::create(['user_id' => $request->user()->id, 'action' => 'report.updated', 'target_type' => 'report', 'target_id' => $report->id, 'details' => $data['status'] . (isset($data['admin_note']) ? ': ' . $data['admin_note'] : '')]);
        return $report->fresh()->load('reporter:id,name,email', 'offre:id,titre');
    }

    public function updateUserStatus(Request $request, User $user)
    {
        abort_unless($request->user()->role === 'admin', 403);
        abort_if($user->role === 'admin', 422, 'Le statut d’un administrateur ne peut pas être modifié ici.');
        $data = $request->validate(['status' => 'required|in:active,suspended']);
        $user->update($data);
        \App\Models\ActivityLog::create(['user_id' => $request->user()->id, 'action' => 'user.status.updated', 'target_type' => 'user', 'target_id' => $user->id, 'details' => $data['status']]);
        return $user->only(['id', 'name', 'email', 'role', 'status']);
    }

    public function deleteOffer(Request $request, Offre $offre)
    {
        abort_unless($request->user()->role === 'admin', 403);
        if ($offre->image_path && !str_starts_with($offre->image_path, 'http')) Storage::disk('public')->delete($offre->image_path);
        $offre->delete();
        \App\Models\ActivityLog::create(['user_id' => $request->user()->id, 'action' => 'offer.deleted', 'target_type' => 'offer', 'target_id' => $offre->id]);
        return response()->noContent();
    }
}
