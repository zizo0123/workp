<?php

namespace Tests\Feature;

use App\Models\{AppNotification, Conversation, Message, Offre, User};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PlatformFlowsTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_catalog_returns_published_offers_and_real_statistics(): void
    {
        $company = User::factory()->create(['role' => 'entreprise']);
        Offre::create(['user_id' => $company->id, 'titre' => 'Stage React', 'type' => 'stage', 'ville' => 'Rabat', 'description' => 'Créer des interfaces.']);

        $this->getJson('/api/offres')->assertOk()->assertJsonFragment(['titre' => 'Stage React']);
        $this->getJson('/api/accueil')->assertOk()->assertJsonPath('stats.offres', 1)->assertJsonPath('stats.entreprises', 1);
    }

    public function test_public_company_catalog_and_profile_show_only_active_company_offers(): void
    {
        $company = User::factory()->create(['role' => 'entreprise', 'status' => 'active']);
        $company->companyProfile()->create(['company_name' => 'Atelier WorkUp Demo', 'sector' => 'Logiciels', 'city' => 'Agadir']);
        $active = Offre::create(['user_id' => $company->id, 'titre' => 'Stage public', 'type' => 'stage', 'ville' => 'Agadir', 'description' => 'Offre publique.']);
        Offre::create(['user_id' => $company->id, 'titre' => 'Offre en pause', 'type' => 'emploi', 'ville' => 'Agadir', 'description' => 'Offre non visible.', 'statut' => 'pause']);

        $this->getJson('/api/entreprises?q=Logiciels')->assertOk()->assertJsonCount(1)->assertJsonFragment(['company_name' => 'Atelier WorkUp Demo']);
        $this->getJson('/api/entreprises/' . $company->id)->assertOk()->assertJsonPath('company_profile.company_name', 'Atelier WorkUp Demo')->assertJsonCount(1, 'offres')->assertJsonPath('offres.0.id', $active->id)->assertJsonMissingPath('email');
    }

    public function test_student_can_apply_and_request_retry_does_not_duplicate_the_application(): void
    {
        Storage::fake('local');
        $student = User::factory()->create(['role' => 'etudiant', 'status' => 'active']);
        $company = User::factory()->create(['role' => 'entreprise', 'status' => 'active']);
        $offer = Offre::create(['user_id' => $company->id, 'titre' => 'Stage React', 'type' => 'stage', 'ville' => 'Rabat', 'description' => 'Créer des interfaces.']);
        Sanctum::actingAs($student);
        $requestId = '6eb7f5ea-91e5-4ee1-a238-28aa7af86d19';
        $payload = ['message' => 'Je souhaite rejoindre votre équipe.', 'client_request_id' => $requestId, 'cv' => UploadedFile::fake()->create('cv.pdf', 30, 'application/pdf')];

        $first = $this->post('/api/offres/' . $offer->id . '/candidatures', $payload)->assertCreated();
        $payload['cv'] = UploadedFile::fake()->create('cv-retry.pdf', 30, 'application/pdf');
        $second = $this->post('/api/offres/' . $offer->id . '/candidatures', $payload)->assertOk();
        $this->assertSame($first->json('id'), $second->json('id'));
        $this->assertDatabaseCount('candidatures', 1);
        $this->assertDatabaseHas('conversations', ['student_id' => $student->id, 'company_id' => $company->id]);
        $this->assertDatabaseHas('app_notifications', ['user_id' => $company->id, 'type' => 'application']);
    }

    public function test_roles_cannot_use_other_roles_actions_and_admin_routes_are_protected(): void
    {
        $student = User::factory()->create(['role' => 'etudiant', 'status' => 'active']);
        $company = User::factory()->create(['role' => 'entreprise', 'status' => 'active']);
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
        Sanctum::actingAs($student);
        $this->postJson('/api/offres', ['titre' => 'Unauthorized', 'type' => 'stage', 'ville' => 'Rabat', 'description' => 'No'])->assertForbidden();
        $this->getJson('/api/admin/dashboard')->assertForbidden();

        Sanctum::actingAs($admin);
        $this->getJson('/api/admin/dashboard')->assertOk();
        $this->patchJson('/api/admin/users/' . $company->id . '/status', ['status' => 'suspended'])->assertOk();
        $this->assertDatabaseHas('users', ['id' => $company->id, 'status' => 'suspended']);
    }

    public function test_public_registration_cannot_assign_the_admin_role(): void
    {
        $this->postJson('/api/register', ['name' => 'Demo Admin', 'email' => 'bad-admin@example.com', 'password' => 'Demo@12345', 'role' => 'admin'])
            ->assertUnprocessable();
        $this->assertDatabaseMissing('users', ['email' => 'bad-admin@example.com']);
    }

    public function test_authenticated_user_can_change_password_only_with_current_password(): void
    {
        $user = User::factory()->create(['role' => 'etudiant', 'status' => 'active', 'password' => 'OldPass@123']);
        Sanctum::actingAs($user);

        $this->patchJson('/api/mot-de-passe', [
            'current_password' => 'wrong-password',
            'password' => 'NewPass@123',
            'password_confirmation' => 'NewPass@123',
        ])->assertUnprocessable();

        $this->patchJson('/api/mot-de-passe', [
            'current_password' => 'OldPass@123',
            'password' => 'NewPass@123',
            'password_confirmation' => 'NewPass@123',
        ])->assertNoContent();

        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('NewPass@123', $user->fresh()->password));
    }

    public function test_company_can_upload_a_public_profile_cover(): void
    {
        Storage::fake('public');
        $company = User::factory()->create(['role' => 'entreprise', 'status' => 'active']);
        $company->companyProfile()->create(['company_name' => 'Atelier Demo']);
        Sanctum::actingAs($company);

        $response = $this->post('/api/profil/couverture', [
            'cover' => UploadedFile::fake()->createWithContent('cover.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII=')),
        ])->assertOk()->assertJsonPath('has_cover', true);

        $path = $company->companyProfile()->value('cover_path');
        $this->assertNotEmpty($path);
        Storage::disk('public')->assertExists($path);
        $this->assertStringContainsString($path, $response->json('profile.cover_url'));
    }

    public function test_messages_and_notifications_can_be_managed_without_exposing_other_users_data(): void
    {
        $student = User::factory()->create(['role' => 'etudiant', 'status' => 'active']);
        $company = User::factory()->create(['role' => 'entreprise', 'status' => 'active']);
        $conversation = Conversation::create(['student_id' => $student->id, 'company_id' => $company->id]);
        $ownMessage = Message::create(['conversation_id' => $conversation->id, 'sender_id' => $student->id, 'body' => 'Message initial']);
        $otherMessage = Message::create(['conversation_id' => $conversation->id, 'sender_id' => $company->id, 'body' => 'Réponse recruteur']);
        $notification = AppNotification::create(['user_id' => $student->id, 'type' => 'message', 'title' => 'Nouveau message', 'body' => 'Réponse reçue']);

        Sanctum::actingAs($student);
        $this->patchJson('/api/conversations/' . $conversation->id . '/messages/' . $ownMessage->id, ['body' => 'Message modifié'])
            ->assertOk()->assertJsonPath('body', 'Message modifié');
        $this->deleteJson('/api/conversations/' . $conversation->id . '/messages/' . $otherMessage->id)->assertForbidden();
        $this->deleteJson('/api/conversations/' . $conversation->id . '/messages/' . $ownMessage->id)->assertNoContent();
        $this->deleteJson('/api/notifications/' . $notification->id)->assertNoContent();

        $this->deleteJson('/api/conversations')->assertNoContent();
        $this->getJson('/api/conversations')->assertOk()->assertJsonCount(0);

        Sanctum::actingAs($company);
        $this->getJson('/api/conversations')->assertOk()->assertJsonCount(1);
        $this->postJson('/api/conversations/' . $conversation->id . '/messages', ['body' => 'Nouvelle réponse'])
            ->assertCreated()->assertJsonPath('body', 'Nouvelle réponse');

        Sanctum::actingAs($student);
        $this->getJson('/api/conversations')->assertOk()->assertJsonCount(1);
    }

    public function test_a_user_can_clear_only_their_own_notifications(): void
    {
        $student = User::factory()->create(['role' => 'etudiant', 'status' => 'active']);
        $company = User::factory()->create(['role' => 'entreprise', 'status' => 'active']);
        AppNotification::create(['user_id' => $student->id, 'type' => 'message', 'title' => 'Pour étudiant', 'body' => 'Texte']);
        AppNotification::create(['user_id' => $company->id, 'type' => 'message', 'title' => 'Pour recruteur', 'body' => 'Texte']);

        Sanctum::actingAs($student);
        $this->deleteJson('/api/notifications')->assertNoContent();
        $this->assertDatabaseMissing('app_notifications', ['user_id' => $student->id]);
        $this->assertDatabaseHas('app_notifications', ['user_id' => $company->id]);
    }

    public function test_admin_can_moderate_messages_and_clear_only_the_admin_inbox(): void
    {
        $student = User::factory()->create(['role' => 'etudiant', 'status' => 'active']);
        $company = User::factory()->create(['role' => 'entreprise', 'status' => 'active']);
        $admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
        $conversation = Conversation::create(['student_id' => $student->id, 'company_id' => $company->id]);
        $message = Message::create(['conversation_id' => $conversation->id, 'sender_id' => $student->id, 'body' => 'À examiner']);

        Sanctum::actingAs($admin);
        $this->getJson('/api/conversations')->assertOk()->assertJsonCount(1);
        $this->patchJson('/api/conversations/' . $conversation->id . '/messages/' . $message->id, ['body' => 'Message modéré'])
            ->assertOk()->assertJsonPath('body', 'Message modéré');
        $this->deleteJson('/api/conversations')->assertNoContent();
        $this->getJson('/api/conversations')->assertOk()->assertJsonCount(0);

        Sanctum::actingAs($student);
        $this->getJson('/api/conversations')->assertOk()->assertJsonCount(1);
    }
}
