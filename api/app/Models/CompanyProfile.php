<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class CompanyProfile extends Model {
    protected $appends = ['logo_url', 'cover_url'];
    protected $fillable = ['user_id', 'company_name', 'sector', 'description', 'city', 'website', 'phone', 'logo_path', 'cover_path', 'verification_status'];
    protected $hidden = ['logo_path', 'cover_path'];
    public function user() { return $this->belongsTo(User::class); }
    public function getLogoUrlAttribute(): ?string {
        if ($this->logo_path && str_starts_with($this->logo_path, 'data:image/')) return $this->logo_path;
        return $this->logo_path ? (str_starts_with($this->logo_path, 'http') ? $this->logo_path : Storage::disk('public')->url($this->logo_path)) : null;
    }
    public function getCoverUrlAttribute(): ?string {
        return $this->cover_path ? Storage::disk('public')->url($this->cover_path) : null;
    }
}
