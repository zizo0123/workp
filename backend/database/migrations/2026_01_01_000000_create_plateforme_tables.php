<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('users', fn (Blueprint $t) => $t->string('role')->default('etudiant'));
        Schema::create('offres', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('titre');
            $t->string('type');
            $t->string('ville');
            $t->text('description');
            $t->timestamps();
        });
        Schema::create('candidatures', function (Blueprint $t) {
            $t->id();
            $t->foreignId('offre_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->text('message');
            $t->string('cv');
            $t->string('statut')->default('en attente');
            $t->timestamps();
            $t->unique(['offre_id', 'user_id']);
        });
    }
    public function down(): void {
        Schema::dropIfExists('candidatures');
        Schema::dropIfExists('offres');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('role'));
    }
};
