<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Offre extends Model {
    protected $fillable = ['user_id', 'titre', 'type', 'ville', 'description'];
    public function entreprise() { return $this->belongsTo(User::class, 'user_id'); }
}
