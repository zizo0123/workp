<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class StudentProfile extends Model {
    protected $appends = ['avatar_url'];
    protected $fillable = ['user_id', 'avatar_path', 'phone', 'city', 'school', 'degree', 'field', 'level', 'bio', 'skills', 'linkedin_url', 'github_url', 'cv_path'];
    protected $hidden = ['cv_path'];
    public function getAvatarUrlAttribute(): ?string { return $this->avatar_path ? Storage::disk('public')->url($this->avatar_path) : null; }
    public function user() { return $this->belongsTo(User::class); }
}
