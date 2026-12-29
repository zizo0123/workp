<?php
namespace Database\Factories;

use App\Models\{Category, User};
use Illuminate\Database\Eloquent\Factories\Factory;

class OffreFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id' => User::factory()->state(['role' => 'entreprise']),
            'category_id' => Category::query()->inRandomOrder()->value('id'),
            'titre' => fake()->jobTitle(),
            'type' => fake()->randomElement(['stage', 'emploi']),
            'ville' => fake()->randomElement(['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Agadir']),
            'description' => fake()->paragraphs(3, true),
            'duree' => fake()->randomElement(['3 mois', '6 mois', 'CDI']),
            'date_limite' => fake()->dateTimeBetween('+1 week', '+2 months'),
            'statut' => 'active',
            'mode_travail' => fake()->randomElement(['Sur site', 'Hybride', 'À distance']),
            'competences' => fake()->words(4, true),
        ];
    }
}
