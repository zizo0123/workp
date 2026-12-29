<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Conversation extends Model {
    protected $fillable = ['student_id', 'company_id', 'offre_id', 'student_cleared_at', 'company_cleared_at', 'admin_cleared_at'];
    public function etudiant() { return $this->belongsTo(User::class, 'student_id'); }
    public function entreprise() { return $this->belongsTo(User::class, 'company_id'); }
    public function offre() { return $this->belongsTo(Offre::class); }
    public function messages() { return $this->hasMany(Message::class); }
}
