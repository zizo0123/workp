<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Offre extends Model {
    protected $casts = ['date_limite' => 'date'];
    protected $appends = ['image_url'];
    protected $fillable = ['user_id', 'category_id', 'titre', 'type', 'ville', 'description', 'duree', 'date_limite', 'statut', 'mode_travail', 'competences', 'image_path'];
    public function entreprise() { return $this->belongsTo(User::class, 'user_id'); }
    public function category() { return $this->belongsTo(Category::class); }
    public function candidatures() { return $this->hasMany(Candidature::class); }
    public function favoris() { return $this->belongsToMany(User::class, 'favorites', 'offre_id', 'user_id')->withTimestamps(); }
    public function getImageUrlAttribute(): ?string {
        if (!$this->image_path) return null;
        return str_starts_with($this->image_path, 'http') ? $this->image_path : Storage::disk('public')->url($this->image_path);
    }
}
