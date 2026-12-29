<?php

namespace Database\Seeders;

use App\Models\{AppNotification, Category, CompanyProfile, Conversation, Candidature, Message, Offre, Report, StudentProfile, User};
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['Informatique et développement', 'informatique'], ['Réseaux et cybersécurité', 'cybersecurite'],
            ['Intelligence artificielle et Data', 'data-ia'], ['Marketing digital', 'marketing'],
            ['Finance et comptabilité', 'finance'], ['Commerce', 'commerce'], ['Gestion', 'gestion'],
            ['Design et UX/UI', 'design'], ['Ressources humaines', 'rh'], ['Industrie', 'industrie'],
        ];
        foreach ($categories as [$name, $slug]) Category::updateOrCreate(['slug' => $slug], ['name' => $name, 'is_active' => true]);
        $categoryIds = Category::pluck('id', 'slug');
        $offerImageUrls = [
            'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=900&q=82',
            'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=900&q=82',
        ];

        $students = [];
        foreach ([
            ['Sara Benali', 'sara.demo@example.com', 'Rabat', 'Université Mohammed V', 'Génie logiciel', 'React, JavaScript, TypeScript'],
            ['Yassine Amrani', 'yassine.demo@example.com', 'Casablanca', 'INPT', 'Développement informatique', 'PHP, Laravel, SQL'],
            ['Salma Demo', 'salma.demo@example.com', 'Marrakech', 'Université Cadi Ayyad', 'Data Science', 'Python, SQL, Power BI'],
            ['Imane El Fassi', 'imane.demo@example.com', 'Fès', 'Université Sidi Mohamed Ben Abdellah', 'UX/UI Design', 'Figma, recherche UX, prototypage'],
            ['Hamza Alaoui', 'hamza.demo@example.com', 'Tanger', 'ENSA Tanger', 'Réseaux et systèmes', 'Linux, réseaux, cybersécurité'],
        ] as [$name, $email, $city, $school, $field, $skills]) {
            $user = User::firstOrCreate(['email' => $email], ['name' => $name, 'password' => $this->demoPassword('DEMO_ACCOUNT_PASSWORD'), 'role' => 'etudiant', 'status' => 'active']);
            $cvPath = 'profiles/cv/demo-' . $user->id . '.pdf';
            if (!Storage::disk('local')->exists($cvPath)) Storage::disk('local')->put($cvPath, $this->demoPdf($name));
            $user->studentProfile()->updateOrCreate([], ['city' => $city, 'school' => $school, 'degree' => 'Licence / Master', 'field' => $field, 'level' => 'Bac+3 à Bac+5', 'skills' => $skills, 'bio' => 'Profil étudiant de démonstration. Ces informations sont fictives.', 'cv_path' => $cvPath]);
            $user->settings()->firstOrCreate([]);
            $students[$email] = $user;
        }

        $companies = [];
        foreach ([
            ['TechNova Maroc', 'recruteur.technova@example.com', 'Technologies', 'Casablanca'],
            ['Digital Solutions', 'recruteur.digital@example.com', 'Conseil numérique', 'Rabat'],
            ['Atlas Software', 'recruteur.atlas@example.com', 'Logiciels', 'Marrakech'],
            ['FutureTech', 'recruteur.futuretech@example.com', 'IA et Data', 'Agadir'],
            ['SmartWeb', 'recruteur.smartweb@example.com', 'Développement web', 'Tanger'],
        ] as [$name, $email, $sector, $city]) {
            $user = User::firstOrCreate(['email' => $email], ['name' => $name, 'password' => $this->demoPassword('DEMO_ACCOUNT_PASSWORD'), 'role' => 'entreprise', 'status' => 'active']);
            CompanyProfile::updateOrCreate(['user_id' => $user->id], ['company_name' => $name, 'sector' => $sector, 'city' => $city, 'description' => 'Entreprise fictive créée pour la démonstration de WorkUp.', 'logo_path' => $this->demoLogo($name)]);
            $user->settings()->firstOrCreate([]);
            $companies[$name] = $user;
        }

        $admin = User::firstOrCreate(['email' => 'admin@example.com'], ['name' => 'Administrateur Démo', 'password' => $this->demoPassword('DEMO_ADMIN_PASSWORD'), 'role' => 'admin', 'status' => 'active']);
        $admin->settings()->firstOrCreate([]);
        AppNotification::firstOrCreate([
            'user_id' => $admin->id, 'type' => 'demo', 'title' => 'Bienvenue dans WorkUp',
            'body' => 'Votre espace administrateur est pret. Les activites recentes de demonstration sont disponibles.',
        ], ['data' => ['demo' => true]]);

        $offers = [
            ['Stage Développeur React.js', 'stage', 'Casablanca', 'TechNova Maroc', 'informatique', '3 à 6 mois', 'Hybride', 'Développez des interfaces accessibles avec React et TypeScript, en collaboration avec une équipe produit.'],
            ['Stage Développeur Laravel', 'stage', 'Rabat', 'Digital Solutions', 'informatique', '4 mois', 'Sur site', 'Participez à la conception d’API Laravel, aux migrations et à la qualité du code.'],
            ['Stage Full Stack', 'stage', 'Marrakech', 'Atlas Software', 'informatique', '6 mois', 'Hybride', 'Contribuez à une application métier complète avec React, PHP et une base relationnelle.'],
            ['Stage Développeur Flutter', 'stage', 'Agadir', 'FutureTech', 'informatique', '3 mois', 'Sur site', 'Réalisez des interfaces mobiles Flutter et participez aux tests utilisateurs.'],
            ['Stage Data Analyst', 'stage', 'Casablanca', 'TechNova Maroc', 'data-ia', '4 mois', 'Hybride', 'Préparez les données, créez des tableaux de bord et présentez vos analyses à l’équipe.'],
            ['Stage Intelligence Artificielle', 'stage', 'Rabat', 'Digital Solutions', 'data-ia', '6 mois', 'Hybride', 'Explorez des jeux de données et prototypez des outils d’aide à la décision sous supervision.'],
            ['Stage UI/UX Designer', 'stage', 'Fès', 'Atlas Software', 'design', '3 mois', 'À distance', 'Menez des recherches UX, créez des wireframes et des prototypes Figma.'],
            ['Stage Cybersécurité', 'stage', 'Tanger', 'SmartWeb', 'cybersecurite', '4 mois', 'Sur site', 'Aidez à documenter les contrôles de sécurité et à analyser des alertes en environnement encadré.'],
            ['Développeur Backend PHP Junior', 'emploi', 'Casablanca', 'TechNova Maroc', 'informatique', 'CDI', 'Hybride', 'Participez au développement de services PHP maintenables et à leur documentation.'],
            ['Développeur Frontend Junior', 'emploi', 'Rabat', 'Digital Solutions', 'informatique', 'CDI', 'Hybride', 'Créez des expériences web réactives avec JavaScript et une bibliothèque de composants.'],
            ['Technicien Réseaux', 'emploi', 'Oujda', 'SmartWeb', 'cybersecurite', 'CDI', 'Sur site', 'Assurez le support réseau de premier niveau, le suivi du parc et la documentation technique.'],
            ['Community Manager', 'emploi', 'Marrakech', 'Atlas Software', 'marketing', 'CDD', 'Hybride', 'Préparez le calendrier éditorial, animez les communautés et mesurez les performances.'],
            ['Assistant Marketing Digital', 'stage', 'Agadir', 'FutureTech', 'marketing', '3 mois', 'Sur site', 'Contribuez aux campagnes numériques, à la veille et à la création de contenu.'],
            ['Comptable Junior', 'emploi', 'Casablanca', 'TechNova Maroc', 'finance', 'CDI', 'Sur site', 'Aidez à la préparation des rapprochements et au classement des pièces comptables.'],
            ['Stage Assistant Ressources Humaines', 'stage', 'Fès', 'Digital Solutions', 'rh', '4 mois', 'Sur site', 'Accompagnez l’équipe dans le recrutement, l’intégration et le suivi des formations.'],
            ['Stage Ingénieur Industriel', 'stage', 'Tanger', 'SmartWeb', 'industrie', '6 mois', 'Sur site', 'Participez à la cartographie des processus et à l’amélioration continue.'],
            ['Assistant Commercial', 'emploi', 'Rabat', 'Atlas Software', 'commerce', 'CDD', 'Hybride', 'Suivez les demandes clients, préparez les propositions et mettez à jour le CRM.'],
            ['Stage Contrôle de Gestion', 'stage', 'Oujda', 'FutureTech', 'finance', '4 mois', 'Hybride', 'Consolidez les indicateurs et aidez à préparer les synthèses mensuelles.'],
            ['Stage Chef de Projet Digital', 'stage', 'Tétouan', 'SmartWeb', 'gestion', '5 mois', 'Hybride', 'Aidez au suivi du planning, des risques et de la communication d’un projet numérique.'],
            ['Designer Produit Junior', 'emploi', 'Casablanca', 'TechNova Maroc', 'design', 'CDI', 'À distance', 'Transformez les besoins utilisateurs en parcours et composants cohérents avec l’équipe produit.'],
        ];
        foreach ($offers as $index => [$title, $type, $city, $companyName, $category, $duration, $workMode, $description]) {
            Offre::updateOrCreate(['user_id' => $companies[$companyName]->id, 'titre' => $title], [
                'category_id' => $categoryIds[$category], 'type' => $type, 'ville' => $city,
                'description' => $description . "\n\nProfil : étudiant(e) ou jeune diplômé(e), motivé(e), avec envie d’apprendre. Données de démonstration fictives.",
                'duree' => $duration, 'date_limite' => now()->addDays(20 + ($index % 35))->toDateString(),
                'statut' => 'active', 'mode_travail' => $workMode,
                'competences' => $categoryIds[$category] ? Category::find($categoryIds[$category])?->name : null,
                'image_path' => $offerImageUrls[$index % count($offerImageUrls)],
            ]);
        }
        Offre::whereNull('image_path')->update([
            'category_id' => $categoryIds['informatique'],
            'image_path' => $offerImageUrls[0],
        ]);

        $findOffer = fn ($company, $needle) => Offre::where('user_id', $companies[$company]->id)->where('titre', 'like', '%' . $needle . '%')->first();
        $applicationRows = [
            ['sara.demo@example.com', 'TechNova Maroc', 'React', 'En examen'],
            ['yassine.demo@example.com', 'Digital Solutions', 'Laravel', 'Acceptée'],
            ['salma.demo@example.com', 'FutureTech', 'Data Analyst', 'En attente'],
            ['salma.demo@example.com', 'Atlas Software', 'Full Stack', 'En attente'],
            ['imane.demo@example.com', 'Atlas Software', 'UI/UX', 'Présélectionnée'],
            ['hamza.demo@example.com', 'SmartWeb', 'Cybersécurité', 'Refusée'],
        ];
        foreach ($applicationRows as [$studentEmail, $companyName, $needle, $status]) {
            $offer = $findOffer($companyName, $needle);
            if (!$offer) continue;
            $student = $students[$studentEmail];
            $cvPath = 'cv/demo-' . $student->id . '.pdf';
            if (!Storage::disk('local')->exists($cvPath)) Storage::disk('local')->put($cvPath, $this->demoPdf($student->name));
            $application = Candidature::firstOrCreate(['offre_id' => $offer->id, 'user_id' => $student->id], ['message' => 'Bonjour, cette opportunité correspond à ma formation et à mes compétences. Je serais heureux(se) de vous présenter mon parcours.', 'cv' => $cvPath, 'statut' => $status]);
            $conversation = Conversation::firstOrCreate(['student_id' => $student->id, 'company_id' => $companies[$companyName]->id, 'offre_id' => $offer->id]);
            $this->seedMessages($conversation, $student, $companies[$companyName], $application->statut);
            AppNotification::firstOrCreate(['user_id' => $student->id, 'type' => 'application_status', 'title' => 'Suivi de candidature', 'body' => 'Votre candidature pour « ' . $offer->titre . ' » est ' . mb_strtolower($status) . '.'], ['data' => ['candidature_id' => $application->id]]);
        }

        $this->seedAdamSoftAgency($categoryIds, $offerImageUrls);

        AppNotification::firstOrCreate(['user_id' => $companies['TechNova Maroc']->id, 'type' => 'application', 'title' => 'Nouvelle candidature', 'body' => 'Sara Benali a postulé au Stage Développeur React.js.'], ['data' => ['demo' => true]]);
        AppNotification::firstOrCreate(['user_id' => $students['sara.demo@example.com']->id, 'type' => 'message', 'title' => 'Nouveau message', 'body' => 'TechNova Maroc vous a écrit au sujet de votre candidature.'], ['data' => ['demo' => true]]);
        $reportOffer = Offre::where('titre', 'Stage Développeur Flutter')->first();
        if ($reportOffer) Report::firstOrCreate(['user_id' => $students['hamza.demo@example.com']->id, 'offre_id' => $reportOffer->id], ['reason' => 'Informations à vérifier', 'details' => 'Signalement fictif prérempli pour la démonstration.', 'status' => 'open']);
    }

    private function seedMessages(Conversation $conversation, User $student, User $company, string $status): void
    {
        $companyText = 'Bonjour ' . explode(' ', $student->name)[0] . ', nous avons bien reçu votre candidature. Votre profil a retenu notre attention.';
        $studentText = 'Bonjour, merci beaucoup pour votre retour. Je reste disponible pour échanger et répondre à vos questions.';
        foreach ([[$company, $companyText], [$student, $studentText]] as [$sender, $body]) {
            Message::firstOrCreate(['conversation_id' => $conversation->id, 'sender_id' => $sender->id, 'body' => $body]);
        }
    }

    private function demoPassword(string $key): string
    {
        $password = env($key);
        if (!is_string($password) || $password === '') {
            throw new \RuntimeException("La variable d'environnement {$key} est obligatoire pour les comptes de d" . chr(233) . "monstration.");
        }
        return $password;
    }

    private function seedAdamSoftAgency($categoryIds, array $offerImageUrls): void
    {
        $adam = User::firstOrCreate(['email' => 'adambenali33@gmail.com'], [
            'name' => 'Adam Benali', 'password' => $this->demoPassword('DEMO_ADAM_PASSWORD'), 'role' => 'etudiant', 'status' => 'active',
        ]);
        $softAgency = User::firstOrCreate(['email' => 'softAgency33@gmail.com'], [
            'name' => 'SoftAgency33', 'password' => $this->demoPassword('DEMO_SOFTAGENCY_PASSWORD'), 'role' => 'entreprise', 'status' => 'active',
        ]);

        $cvPath = 'profiles/cv/demo-' . $adam->id . '.pdf';
        if (!Storage::disk('local')->exists($cvPath)) Storage::disk('local')->put($cvPath, $this->demoPdf($adam->name));
        $studentProfile = $adam->studentProfile()->firstOrCreate([], [
            'city' => 'Agadir', 'school' => 'École de démonstration', 'field' => 'Développement logiciel',
            'skills' => 'React, Laravel, MySQL', 'bio' => 'Profil de démonstration lié au parcours candidat InJob.',
            'cv_path' => $cvPath,
        ]);
        if (!$studentProfile->cv_path) $studentProfile->update(['cv_path' => $cvPath]);
        $adam->settings()->firstOrCreate([]);

        $companyProfile = $softAgency->companyProfile()->firstOrCreate([], [
            'company_name' => 'SoftAgency33', 'sector' => 'Développement logiciel', 'city' => 'Agadir',
            'description' => 'Compte recruteur de démonstration pour tester la publication et le suivi des candidatures.',
        ]);
        if (!$companyProfile->logo_path) $companyProfile->update(['logo_path' => $this->demoLogo('SoftAgency33')]);
        $softAgency->settings()->firstOrCreate([]);

        $flowOffers = [
            ['Stage développeur web junior', 'stage', 'En attente', 'Nous avons bien reçu votre candidature. Nous reviendrons vers vous après examen de votre profil.'],
            ['Développeur Laravel junior', 'emploi', 'Acceptée', 'Votre entretien est confirmé. Nous vous enverrons les informations pratiques par message.'],
            ['Stage assurance qualité web', 'stage', 'Refusée', 'Merci pour votre candidature. Nous avons retenu un autre profil pour cette offre.'],
        ];

        foreach ($flowOffers as $index => [$title, $type, $status, $companyMessage]) {
            $offer = Offre::updateOrCreate(['user_id' => $softAgency->id, 'titre' => $title], [
                'category_id' => $categoryIds['informatique'], 'type' => $type, 'ville' => 'Agadir',
                'description' => 'Opportunité de démonstration SoftAgency33 pour suivre une candidature de bout en bout dans InJob.',
                'duree' => $type === 'stage' ? '4 mois' : 'CDI', 'date_limite' => now()->addDays(30 + $index)->toDateString(),
                'statut' => 'active', 'mode_travail' => 'Hybride', 'competences' => 'React, Laravel, MySQL',
                'image_path' => $offerImageUrls[($index + 5) % count($offerImageUrls)],
            ]);
            $application = Candidature::firstOrCreate(
                ['offre_id' => $offer->id, 'user_id' => $adam->id],
                ['message' => 'Bonjour, cette offre correspond à mon parcours en développement web. Je serais heureux d’échanger avec votre équipe.', 'cv' => $cvPath, 'statut' => $status]
            );
            $conversation = Conversation::firstOrCreate([
                'student_id' => $adam->id, 'company_id' => $softAgency->id, 'offre_id' => $offer->id,
            ]);
            Message::firstOrCreate(
                ['conversation_id' => $conversation->id, 'sender_id' => $softAgency->id, 'body' => $companyMessage]
            );
            Message::firstOrCreate(
                ['conversation_id' => $conversation->id, 'sender_id' => $adam->id, 'body' => 'Bonjour, merci pour votre retour. Je reste disponible pour la suite du processus.']
            );

            AppNotification::firstOrCreate([
                'user_id' => $adam->id, 'type' => 'application_status', 'title' => 'Suivi de candidature',
                'body' => 'Votre candidature pour « ' . $offer->titre . ' » est ' . mb_strtolower($status) . '.',
            ], ['data' => ['candidature_id' => $application->id]]);
            AppNotification::firstOrCreate([
                'user_id' => $softAgency->id, 'type' => 'application', 'title' => 'Nouvelle candidature',
                'body' => 'Adam Benali a postulé à « ' . $offer->titre . ' ».',
            ], ['data' => ['candidature_id' => $application->id]]);
        }

        AppNotification::firstOrCreate([
            'user_id' => $adam->id, 'type' => 'message', 'title' => 'Message de SoftAgency33',
            'body' => 'SoftAgency33 vous a répondu au sujet de vos candidatures.',
        ], ['data' => ['demo' => true]]);
        AppNotification::firstOrCreate([
            'user_id' => $softAgency->id, 'type' => 'message', 'title' => 'Message d’Adam Benali',
            'body' => 'Adam Benali a répondu dans une conversation de candidature.',
        ], ['data' => ['demo' => true]]);
    }

    private function demoLogo(string $name): string
    {
        $colors = ['#5426C9', '#8B5CF6', '#2563EB', '#0F766E', '#C2410C', '#0F766E'];
        $index = array_search($name, ['TechNova Maroc', 'Digital Solutions', 'Atlas Software', 'FutureTech', 'SmartWeb', 'SoftAgency33'], true);
        $initials = collect(preg_split('/\\s+/', $name))->take(2)->map(fn ($part) => mb_substr($part, 0, 1))->implode('');
        $color = $colors[$index === false ? 0 : $index];
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="24" fill="' . $color . '"/><circle cx="75" cy="18" r="19" fill="#ffffff" fill-opacity=".14"/><text x="48" y="59" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="30" fill="#ffffff">' . e($initials) . '</text></svg>';
        return 'data:image/svg+xml;base64,' . base64_encode($svg);
    }

    private function demoPdf(string $name): string
    {
        $safeName = preg_replace('/[^A-Za-z0-9 ]/', '', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $name) ?: $name);
        $stream = "BT /F1 18 Tf 72 740 Td (CV de demonstration - {$safeName}) Tj 0 -32 Td /F1 11 Tf (Document fictif pour tester le telechargement de candidature.) Tj ET";
        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
            '<< /Length ' . strlen($stream) . " >>\nstream\n" . $stream . "\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        ];
        $pdf = "%PDF-1.4\n"; $offsets = [0];
        foreach ($objects as $i => $object) { $offsets[] = strlen($pdf); $pdf .= ($i + 1) . " 0 obj\n" . $object . "\nendobj\n"; }
        $xref = strlen($pdf); $pdf .= "xref\n0 6\n0000000000 65535 f \n";
        foreach (array_slice($offsets, 1) as $offset) $pdf .= sprintf('%010d 00000 n ', $offset) . "\n";
        return $pdf . "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{$xref}\n%%EOF";
    }
}
