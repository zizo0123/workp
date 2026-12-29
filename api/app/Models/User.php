<?php
namespace App\Models;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable {
    use HasApiTokens, HasFactory;
    protected $fillable = ['name', 'email', 'password', 'role', 'status'];
    protected $hidden = ['password', 'remember_token'];
    protected $casts = ['password' => 'hashed'];
    public function offres() { return $this->hasMany(Offre::class); }
    public function candidatures() { return $this->hasMany(Candidature::class); }
    public function studentProfile() { return $this->hasOne(StudentProfile::class); }
    public function companyProfile() { return $this->hasOne(CompanyProfile::class); }
    public function settings() { return $this->hasOne(UserSetting::class); }
    public function favoris() { return $this->belongsToMany(Offre::class, 'favorites', 'user_id', 'offre_id')->withTimestamps(); }
}
