<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Candidature extends Model {
    protected $fillable = ['offre_id', 'user_id', 'message', 'cv', 'statut', 'client_request_id'];
    protected $hidden = ['cv'];
    public function offre() { return $this->belongsTo(Offre::class); }
    public function etudiant() { return $this->belongsTo(User::class, 'user_id'); }
}
